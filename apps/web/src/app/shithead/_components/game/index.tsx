import { type ReactNode, useMemo, useState } from 'react';
import { PageEmojiRain } from '~/components/emoji-rain/page-emoji-rain';
import { usePageReactions } from '~/components/emoji-rain/use-page-reactions';
import { EmojiReactions } from '~/components/emoji-reactions';
import GameLayout from '~/components/layout/game-layout';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TabsViewport,
} from '~/components/ui/tabs';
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
import type { TableMove } from '~/utils/shithead/table-move';
import { HowToDialog } from '../how-to';
import { PlayArea } from '../play-area';
import { PlayerArea } from '../player-area';
import { TurnAnnouncement, TurnStatus } from '../turn-status';
import { useDeckEmptyReaction } from './use-deck-empty-reaction';
import { useTableEventReaction } from './use-table-event-reaction';

type GameTab = 'table' | 'hand';

const GAME_TABS = [
  { value: 'table', label: 'Table' },
  { value: 'hand', label: 'Hand' },
] as const satisfies { value: GameTab; label: string }[];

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
  /** The user's move when it's on the deck or pile rather than their hand */
  tableMove: TableMove | null;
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
  tableMove,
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
      : userPlayer?.isPlayersTurn === true && tableMove === null;
  const userMoveTab: GameTab | null = isUserActingInHand
    ? 'hand'
    : tableMove
      ? 'table'
      : null;

  const [activeTab, setActiveTab] = useState<string>('table');

  // Players pick their own tab, except that a move on the table, their turn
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
      className='not-prose w-full overflow-hidden px-2 pb-2'
    >
      <TurnAnnouncement
        gameStage={gameStage}
        turnStep={turnStep}
        tableMove={tableMove}
        players={players}
      />

      <PageEmojiRain
        reactions={pageReactions}
        className='flex min-h-0 flex-1 flex-col'
      >
        {/* Larger screens show the table and hand side by side, with no tabs */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          // Matches the lg: classes, where the table and hand show together
          staticQuery='(min-width: 1024px)'
          className='min-h-0 flex-1 gap-3 lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-6'
        >
          <TabsViewport
            // Leave a gap between tabs
            className='-mx-5 lg:contents'
            trackClassName='lg:contents'
          >
            <TabsContent
              value='table'
              // Smaller screens reach over the game's gutter, to the page's
              // own, so two players fit a row
              className='flex flex-col px-3 sm:px-5 lg:h-auto lg:min-h-0 lg:px-0'
            >
              <div className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto'>
                <TurnStatus
                  gameStage={gameStage}
                  turnStep={turnStep}
                  tableMove={tableMove}
                  players={players}
                />
                <ol
                  aria-label='Players'
                  // Lines players up by their cards, as a long name's tag
                  // wraps taller
                  className='m-0 flex list-none flex-wrap items-end justify-evenly gap-x-2 gap-y-4 p-1.5 sm:gap-x-4'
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
                    className='sm:text-lg'
                    color={userPlayer.color}
                    deckSize={deckSize}
                    discardSize={discardSize}
                    visibleDiscardCards={visibleDiscardCards}
                    tableMove={tableMove}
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
            </TabsContent>

            <TabsContent
              value='hand'
              // Unlike the table, stays inside the game's gutter, so the
              // boxes' borders aren't cut off at the screen's edge
              className='flex flex-col px-5 lg:h-auto lg:min-h-0 lg:px-0'
            >
              {/* The padding leaves room for the buttons' focus rings */}
              <div className='-mb-1.5 flex min-h-0 flex-1 flex-col overflow-y-auto pb-1.5'>
                {hand}
              </div>
            </TabsContent>
          </TabsViewport>

          <TabsList className='mb-[env(safe-area-inset-bottom)] h-11 w-full shrink-0 lg:hidden'>
            {GAME_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                // Marks where your next move is when you're on another tab
                actionColor={
                  tab.value === userMoveTab && activeTab !== tab.value
                    ? userPlayer.color
                    : undefined
                }
                className='h-full'
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </PageEmojiRain>
    </GameLayout>
  );
}
