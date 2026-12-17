import { useMemo, useState } from 'react';
import { PageEmojiRain } from '~/components/emoji-rain/page-emoji-rain';
import { usePageReactions } from '~/components/emoji-rain/use-page-reactions';
import { EmojiReactions } from '~/components/emoji-reactions';
import GameLayout from '~/components/layout/game-layout';
import {
  GameHand,
  GameScores,
  type GameTab,
  GameTable,
  GameTabs,
} from '~/components/templates/game-tabs';
import type { EmojiReactionId, PlayerName, UserId } from '~/types/entities';
import {
  GameType,
  type ReactionEmoji,
  reactionEmojis,
  type SystemEmoji,
} from '~/types/game';
import {
  type DrawSource,
  type GameStep,
  GameViewStage,
  type HandSize,
  type RoundScore,
  type YanivPlayingCard,
} from '~/types/games/yaniv';
import { cn } from '~/utils/cn';
import type { PlayerColor } from '~/utils/player-color';
import { sumYanivHand } from '~/utils/yaniv';
import { Hand } from '../hand';
import { HowToDialog } from '../how-to';
import PlayArea from '../play-area';
import { PlayerStrip } from '../player-strip';
import { RoundSummary } from '../round-summary';
import { getRoundCount } from '../scoreboard';
import { TurnActions } from '../turn-actions';
import { TurnAnnouncement } from '../turn-status';
import { useDrawnCardVisibility } from './use-drawn-card-visibility';
import { useYanivCalledToast } from './use-yaniv-called-toast';

/** The tab your next move happens in, on your turn. */
const ACTION_TAB_BY_STAGE = {
  [GameViewStage.PICKING_CARDS]: 'hand',
  [GameViewStage.DRAWING_CARDS]: 'table',
  [GameViewStage.END_TURN]: 'table',
  [GameViewStage.END_OF_ROUND]: 'scores',
  [GameViewStage.CHOOSING_HAND_SIZE]: 'scores',
  [GameViewStage.WAITING_FOR_NEW_ROUND]: null,
  [GameViewStage.WAITING_FOR_PLAYER]: null,
} as const satisfies Record<GameViewStage, GameTab | null>;

const BETWEEN_ROUNDS_STAGES: GameViewStage[] = [
  GameViewStage.END_OF_ROUND,
  GameViewStage.WAITING_FOR_NEW_ROUND,
  GameViewStage.CHOOSING_HAND_SIZE,
];

type GameProps = {
  cards: YanivPlayingCard[];
  selectedCards?: YanivPlayingCard[];
  onCardToggle?: (card: YanivPlayingCard) => void;
  onPickupFromDeck?: () => void;
  onPickupFromDiscard?: () => void;
  onEmojiClick: (emoji: ReactionEmoji) => void;
  onEndTurnClick: () => void;
  onYanivClick: () => void;
  onPlayCards: (direction?: 'ascending' | 'descending') => void;
  onChooseHandSize: (handSize: HandSize) => void;
  isHandSizeChoicePending?: boolean;
  isDealer: boolean;
  isRunSelected?: boolean;
  drawnCard?: YanivPlayingCard | undefined;
  canAutoPlay?: boolean;
  onAutoPlayDrawnCard?: () => void;
  players: {
    id: UserId;
    color: PlayerColor;
    cardCount: number;
    isFiftyScoreHalved: boolean;
    isHundredScoreHalved: boolean;
    name: PlayerName;
    score: number;
    roundScores: RoundScore[];
    isYanivCalled: boolean;
    emojiReaction?:
      | { emoji: ReactionEmoji | SystemEmoji; id: EmojiReactionId }
      | undefined;
    isPlayersTurn?: boolean;
  }[];
  userId: UserId;
  playedCards: YanivPlayingCard[];
  discardCard: YanivPlayingCard | null;
  stage: GameViewStage;
  /** What the player taking their turn needs to do next. */
  step: GameStep;
  drawnFrom: DrawSource | null;
};

export default function Game({
  onEmojiClick,
  onEndTurnClick,
  onYanivClick,
  onPlayCards,
  onChooseHandSize,
  isHandSizeChoicePending = false,
  isDealer,
  isRunSelected,
  onCardToggle,
  onPickupFromDeck,
  onPickupFromDiscard,
  players,
  stage,
  step,
  drawnFrom,
  cards,
  selectedCards,
  userId,
  playedCards,
  discardCard,
  drawnCard,
  canAutoPlay,
  onAutoPlayDrawnCard,
}: GameProps) {
  useYanivCalledToast(players);
  const pageReactions = usePageReactions(players);

  const { isShownInOverlay, onOverlayDismissed } =
    useDrawnCardVisibility(drawnCard);

  // Only larger screens show the button; smaller screens keep the hand private
  // in its own tab
  const [isHandHidden, setIsHandHidden] = useState(false);

  const userPlayer = players.find((player) => player.id === userId);
  const playerTakingTurn = players.find((player) => player.isPlayersTurn);
  const isUserTakingTurn =
    !!userPlayer && userPlayer.id === playerTakingTurn?.id;

  const isRoundOver = BETWEEN_ROUNDS_STAGES.includes(stage);
  // Before the first deal there are no scores to show, so everyone stays at
  // the table
  const isBeforeFirstDeal = isRoundOver && getRoundCount(players) === 0;
  const isShowingScores = isRoundOver && !isBeforeFirstDeal;

  const actionTab = isUserTakingTurn
    ? isBeforeFirstDeal
      ? 'table'
      : ACTION_TAB_BY_STAGE[stage]
    : null;
  const [activeTab, setActiveTab] = useState<GameTab>(
    isShowingScores ? 'scores' : 'table',
  );

  // Players pick their own tab, except that playing cards moves you to the
  // table, the round ending moves everyone to the scores, and dealing the
  // next round moves everyone back to the table
  const [previousStage, setPreviousStage] = useState(stage);
  if (stage !== previousStage) {
    setPreviousStage(stage);
    const wasRoundOver = BETWEEN_ROUNDS_STAGES.includes(previousStage);
    if (isShowingScores) setActiveTab('scores');
    else if (wasRoundOver || previousStage === GameViewStage.PICKING_CARDS)
      setActiveTab('table');
  }

  const cardsWithSelection = useMemo(
    () =>
      cards.map((card) => ({
        ...card,
        selected:
          selectedCards?.some(
            ({ suit, rank }) => rank === card.rank && suit === card.suit,
          ) ?? false,
        // Face down, the picked-up card stays in the hand rather than showing
        // over the deck
        hidden:
          !isHandHidden &&
          isShownInOverlay &&
          drawnCard?.rank === card.rank &&
          drawnCard?.suit === card.suit,
      })),
    [cards, selectedCards, drawnCard, isShownInOverlay, isHandHidden],
  );

  if (!userPlayer) {
    throw new Error(`Current user ${userId} not found in players`);
  }

  if (!playerTakingTurn) {
    throw new Error('No player taking turn found in players');
  }

  const handTotal = isRoundOver
    ? (userPlayer.roundScores.at(-1)?.original ?? 0)
    : sumYanivHand(cards);

  const getActionColor = (tab: GameTab) =>
    actionTab === tab ? userPlayer.color : undefined;

  const turnActions = (
    <TurnActions
      // Face-down cards can't be played, so Play Cards hides with them
      className={cn(
        isHandHidden && stage === GameViewStage.PICKING_CARDS && 'invisible',
      )}
      stage={stage}
      isRunSelected={isRunSelected}
      handTotal={isHandHidden ? undefined : handTotal}
      isDealer={isDealer}
      isHandSizeChoicePending={isHandSizeChoicePending}
      onChooseHandSize={onChooseHandSize}
      onEndTurnClick={onEndTurnClick}
      onYanivClick={onYanivClick}
      onPlayCards={onPlayCards}
      onStartNewRoundClick={() => onPlayCards()}
    />
  );

  return (
    <GameLayout
      gameType={GameType.YANIV}
      actions={<HowToDialog />}
      isEdgeToEdge
      isWide
      className='not-prose overflow-hidden'
    >
      <TurnAnnouncement
        players={players}
        userId={userId}
        step={step}
        drawnFrom={drawnFrom}
      />

      <PageEmojiRain
        reactions={pageReactions}
        className='flex min-h-0 flex-1 flex-col'
      >
        <GameTabs activeTab={activeTab} onTabChange={setActiveTab}>
          <GameTable title='Table' actionColor={getActionColor('table')}>
            <div className='flex h-full flex-col pb-3 lg:pb-2'>
              <div className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 lg:px-0'>
                <PlayerStrip
                  players={players}
                  userId={userId}
                  step={step}
                  drawnFrom={drawnFrom}
                />
                <div className='grid flex-1 place-items-center'>
                  <PlayArea
                    color={userPlayer.color}
                    playedCards={playedCards}
                    discardCard={discardCard}
                    isActive={
                      stage === GameViewStage.DRAWING_CARDS && isUserTakingTurn
                    }
                    onDeckClick={onPickupFromDeck}
                    onDiscardClick={onPickupFromDiscard}
                    className='sm:text-lg md:text-2xl'
                    drawnCard={
                      !isHandHidden && isShownInOverlay ? drawnCard : undefined
                    }
                    canAutoPlay={canAutoPlay}
                    onAutoPlayDrawnCard={onAutoPlayDrawnCard}
                    onDrawnCardDismissed={onOverlayDismissed}
                  />
                </div>
              </div>
              {/* Keeps the turn buttons' height when they're gone, so the
                  play area doesn't shift */}
              <div className='mt-3 h-10 shrink-0 px-3'>
                {actionTab === 'table' && turnActions}
              </div>
              <EmojiReactions
                emojis={reactionEmojis}
                onEmojiClick={onEmojiClick}
                className='mt-3 shrink-0 self-center'
              />
            </div>
          </GameTable>

          <GameHand title='Your hand' actionColor={getActionColor('hand')}>
            <div className='flex h-full flex-col gap-3 px-3 pb-3 lg:px-0 lg:pb-2'>
              <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
                <Hand
                  className='flex-1'
                  color={userPlayer.color}
                  cards={cardsWithSelection}
                  handTotal={handTotal}
                  isFiftyScoreHalved={userPlayer.isFiftyScoreHalved}
                  totalScore={userPlayer.score}
                  onCardClick={onCardToggle}
                  isActive={
                    stage === GameViewStage.PICKING_CARDS && isUserTakingTurn
                  }
                  isHandHidden={isHandHidden}
                  onVisibilityToggle={() =>
                    setIsHandHidden((previous) => !previous)
                  }
                />
              </div>
              <div className='h-10 shrink-0'>
                {actionTab === 'hand' && turnActions}
              </div>
            </div>
          </GameHand>

          <GameScores title='Scores' actionColor={getActionColor('scores')}>
            <div className='flex h-full flex-col gap-3 px-3 pb-3 lg:px-0 lg:pb-2'>
              <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
                <RoundSummary
                  className='self-center'
                  players={players}
                  userId={userId}
                  isRoundOver={isRoundOver}
                />
              </div>
              {actionTab === 'scores' && turnActions}
            </div>
          </GameScores>
        </GameTabs>
      </PageEmojiRain>
    </GameLayout>
  );
}
