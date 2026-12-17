import { type ReactNode, useMemo, useState } from 'react';
import { PageEmojiRain } from '~/components/emoji-rain/page-emoji-rain';
import { usePageReactions } from '~/components/emoji-rain/use-page-reactions';
import { EmojiReactions } from '~/components/emoji-reactions';
import GameLayout from '~/components/layout/game-layout';
import {
  GameHand,
  type GameTab,
  GameTable,
  GameTabs,
} from '~/components/templates/game-tabs';
import type { ClientPlayer } from '~/server/state/game/shithead/lib/to-client-game-state';
import type { StandardPlayingCard } from '~/types/cards';
import type { EmojiReactionId } from '~/types/entities';
import { GameType, type ReactionEmoji, type SystemEmoji } from '~/types/game';
import {
  GameStage,
  reactionEmojis,
  type TableEvent,
  type TurnStep,
} from '~/types/games/shithead';
import type { DrawLocation } from '~/utils/shithead/draw-location';
import { HowToDialog } from '../how-to';
import { PlayArea } from '../play-area';
import { PlayerArea } from '../player-area';
import { TurnAnnouncement, TurnStatus } from '../turn-status';
import { useDeckEmptyReaction } from './use-deck-empty-reaction';
import { useTableEventReaction } from './use-table-event-reaction';

type GameProps = {
  gameStage: GameStage.SWAPPING | GameStage.IN_PROGRESS;
  turnStep: TurnStep | null;
  lastEvent: TableEvent | null;
  players: (ClientPlayer & {
    isPlayersTurn: boolean;
    emojiReaction?:
      | { emoji: ReactionEmoji | SystemEmoji; id: EmojiReactionId }
      | undefined;
  })[];
  deckSize: number;
  discardSize: number;
  /** Top-first */
  visibleDiscardCards: StandardPlayingCard[];
  drawLocation: DrawLocation | null;
  hand: ReactNode;
  onEmojiClick: (emoji: ReactionEmoji) => void;
  onDeckClick: () => Promise<unknown>;
  /** Settles once the server has picked up the pile, or rejects if it refuses */
  onDiscardPileClick: () => Promise<unknown>;
};

/** The table with every player's cards, beside the player's own hand. */
export default function Game({
  gameStage,
  turnStep,
  lastEvent,
  players,
  deckSize,
  discardSize,
  visibleDiscardCards,
  drawLocation,
  hand,
  onEmojiClick,
  onDeckClick,
  onDiscardPileClick,
}: GameProps) {
  const playerReactions = usePageReactions(players);
  const deckEmptyReaction = useDeckEmptyReaction(deckSize);
  const burnReaction = useTableEventReaction(lastEvent, players);
  const pageReactions = useMemo(
    () => [
      ...playerReactions,
      ...(deckEmptyReaction ? [deckEmptyReaction] : []),
      ...(burnReaction ? [burnReaction] : []),
    ],
    [playerReactions, deckEmptyReaction, burnReaction],
  );

  const userPlayer = players.find((player) => player.isUser);

  const isUserActingInHand =
    gameStage === GameStage.SWAPPING
      ? userPlayer?.isSwapConfirmed === false
      : userPlayer?.isPlayersTurn === true && drawLocation === null;
  const userMoveTab: GameTab | null = isUserActingInHand
    ? 'hand'
    : drawLocation
      ? 'table'
      : null;

  const [activeTab, setActiveTab] = useState<GameTab>('table');

  // Players pick their own tab, except that taking from the deck or pile, their turn
  // passing, or confirming their swaps moves them to the table
  const [previousUserMoveTab, setPreviousUserMoveTab] = useState(userMoveTab);
  if (userMoveTab !== previousUserMoveTab) {
    setPreviousUserMoveTab(userMoveTab);
    if (userMoveTab !== 'hand') setActiveTab('table');
  }

  if (!userPlayer) {
    throw new Error('Current user not found in players');
  }

  return (
    <GameLayout
      gameType={GameType.SHITHEAD}
      actions={<HowToDialog />}
      isEdgeToEdge
      className='not-prose overflow-hidden'
    >
      <TurnAnnouncement
        gameStage={gameStage}
        turnStep={turnStep}
        drawLocation={drawLocation}
        players={players}
      />

      <PageEmojiRain
        reactions={pageReactions}
        className='flex min-h-0 flex-1 flex-col'
      >
        <GameTabs activeTab={activeTab} onTabChange={setActiveTab}>
          <GameTable
            title='Table'
            actionColor={userMoveTab === 'table' ? userPlayer.color : undefined}
          >
            <div className='flex h-full flex-col pb-3 lg:pb-2'>
              <div className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 lg:px-1.5'>
                <TurnStatus
                  className='shrink-0'
                  gameStage={gameStage}
                  turnStep={turnStep}
                  drawLocation={drawLocation}
                  players={players}
                />
                <ol
                  aria-label='Players'
                  className='m-0 flex list-none flex-wrap items-end justify-evenly gap-x-2 gap-y-4 px-0 py-1.5 sm:gap-x-4'
                >
                  {players.map((player) => (
                    <li
                      key={player.id}
                      aria-current={player.isPlayersTurn ? 'step' : undefined}
                    >
                      <PlayerArea
                        name={player.name}
                        color={player.color}
                        isUser={player.isUser}
                        isPlayersTurn={player.isPlayersTurn}
                        emojiReaction={player.emojiReaction}
                        cardCount={player.cardCount}
                        tableCards={player.tableCards}
                        finishingPosition={player.finishingPosition}
                      />
                    </li>
                  ))}
                </ol>
                <div className='grid flex-1 place-items-center'>
                  <PlayArea
                    className='text-[0.85rem] min-[22.5rem]:text-[1rem] sm:text-lg'
                    color={userPlayer.color}
                    deckSize={deckSize}
                    discardSize={discardSize}
                    visibleDiscardCards={visibleDiscardCards}
                    drawLocation={drawLocation}
                    onDeckClick={onDeckClick}
                    onDiscardPileClick={onDiscardPileClick}
                  />
                </div>
              </div>
              <EmojiReactions
                emojis={reactionEmojis}
                onEmojiClick={onEmojiClick}
                className='mt-3 shrink-0 self-center'
              />
            </div>
          </GameTable>

          <GameHand
            title='Hand'
            actionColor={userMoveTab === 'hand' ? userPlayer.color : undefined}
          >
            <div className='flex h-full flex-col px-3 pb-3 lg:px-0 lg:pb-2'>
              {hand}
            </div>
          </GameHand>
        </GameTabs>
      </PageEmojiRain>
    </GameLayout>
  );
}
