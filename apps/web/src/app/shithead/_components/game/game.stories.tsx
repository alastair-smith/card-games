import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { type ComponentProps, useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Button } from '~/components/ui/button';
import { buildClientPlayer, buildTableCards } from '~/test-utils/shithead';
import {
  Rank,
  type StandardPlayingCard,
  Suit,
  standardDeck,
} from '~/types/cards';
import {
  type EmojiReactionId,
  MAX_NAME_LENGTH,
  type PlayerName,
  type UserId,
} from '~/types/entities';
import {
  GameStage,
  MAX_PLAYERS,
  type TableEvent,
  TurnStep,
} from '~/types/games/shithead';
import type { PlayerColor } from '~/utils/player-color';
import { Hand } from '../hand';
import Game from '.';

type GameProps = ComponentProps<typeof Game>;
type Player = GameProps['players'][number];

const LONGEST_NAME = Array.from({ length: MAX_NAME_LENGTH }, () => 'W').join(
  '',
) as PlayerName;

const PLAYER_DETAILS = [
  { name: 'Alice', color: 'red' },
  { name: 'Kevin', color: 'cyan' },
  { name: 'Paul', color: 'purple' },
  { name: 'Viola', color: 'green' },
  { name: LONGEST_NAME, color: 'fuchsia' },
] as const satisfies { name: string; color: PlayerColor }[];

const buildPlayers = ({
  turnIndex = 0,
  playerCount = MAX_PLAYERS,
}: {
  turnIndex?: number | null;
  playerCount?: number;
} = {}): Player[] =>
  PLAYER_DETAILS.slice(0, playerCount).map(({ name, color }, index) => ({
    ...buildClientPlayer({
      id: String(index + 1) as UserId,
      name: name as PlayerName,
      color,
      isUser: index === 0,
    }),
    isPlayersTurn: index === turnIndex,
  }));

const longestNamePlayers = buildPlayers().map((player) => ({
  ...player,
  name: LONGEST_NAME,
}));

// A Jack, a 5, a Jack, a 5, a Jack, a 5 and a 5, played in that order
const longestVisiblePile: StandardPlayingCard[] = [
  { suit: Suit.CLUBS, rank: Rank.FIVE },
  { suit: Suit.SPADES, rank: Rank.FIVE },
  { suit: Suit.HEARTS, rank: Rank.JACK },
  { suit: Suit.DIAMONDS, rank: Rank.FIVE },
  { suit: Suit.SPADES, rank: Rank.JACK },
  { suit: Suit.HEARTS, rank: Rank.FIVE },
  { suit: Suit.CLUBS, rank: Rank.JACK },
];

const handProps = {
  className: 'flex-1',
  color: 'red',
  gameStage: GameStage.IN_PROGRESS,
  cards: [
    { suit: Suit.CLUBS, rank: Rank.FOUR },
    { suit: Suit.HEARTS, rank: Rank.NINE },
    { suit: Suit.SPADES, rank: Rank.QUEEN },
  ],
  tableCards: buildTableCards(),
  isSwapConfirmed: true,
  isPlayersTurn: true,
  onConfirmSwap: fn(async () => {}),
  onPlayCards: fn(),
} satisfies ComponentProps<typeof Hand>;

const meta = {
  title: 'Games / Shithead / Game',
  component: Game,
  parameters: { containerSize: 'fullScreen' },
  args: {
    gameStage: GameStage.IN_PROGRESS,
    turnStep: TurnStep.PLAY,
    lastEvent: null,
    players: buildPlayers(),
    deckSize: 3,
    discardSize: 4,
    visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.EIGHT }],
    drawLocation: null,
    hand: <Hand {...handProps} />,
    onEmojiClick: fn(),
    onDeckClick: fn(async () => {}),
    onDiscardPileClick: fn(async () => {}),
  },
} satisfies Meta<typeof Game>;

export default meta;

type Story = StoryObj<typeof meta>;

export const YourTurn: Story = {};

export const OtherPlayersTurn: Story = {
  args: {
    players: buildPlayers({ turnIndex: 2 }),
    hand: <Hand {...handProps} isPlayersTurn={false} />,
  },
};

/** After playing, the deck is highlighted to draw back up to 3 cards. */
export const Drawing: Story = {
  args: {
    turnStep: TurnStep.DRAW,
    drawLocation: 'deck',
    hand: (
      <Hand
        {...handProps}
        cards={handProps.cards.slice(1)}
        isPlayersTurn={false}
      />
    ),
  },
};

/** With nothing in hand to play, the pile is highlighted to pick up. */
export const PickingUp: Story = {
  args: {
    visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.ACE }],
    drawLocation: 'discardPile',
    hand: <Hand {...handProps} isPlayersTurn={false} />,
  },
};

/** Most of the deck in hand, after picking up a long pile. */
export const BiggestHand: Story = {
  args: {
    deckSize: 0,
    hand: <Hand {...handProps} cards={standardDeck.slice(2)} />,
  },
};

export const TwoPlayers: Story = {
  args: { players: buildPlayers({ playerCount: 2 }), deckSize: 30 },
};

export const ThreePlayers: Story = {
  args: { players: buildPlayers({ playerCount: 3 }), deckSize: 21 },
};

export const Swapping: Story = {
  args: {
    gameStage: GameStage.SWAPPING,
    turnStep: null,
    players: buildPlayers({ turnIndex: null }).map((player) => ({
      ...player,
      isSwapConfirmed: false,
    })),
    hand: (
      <Hand
        {...handProps}
        gameStage={GameStage.SWAPPING}
        isSwapConfirmed={false}
        isPlayersTurn={false}
      />
    ),
  },
};

export const EmptyDiscardPile: Story = {
  args: { discardSize: 0, visibleDiscardCards: [] },
};

/** The worst case for overlaps: 5 long names, every card on the table and the most cards the pile can show. */
export const LongestNamesAndPile: Story = {
  args: {
    players: longestNamePlayers,
    deckSize: 0,
    discardSize: 7,
    visibleDiscardCards: longestVisiblePile,
  },
};

export const SomePlayersFinished: Story = {
  args: {
    deckSize: 0,
    players: buildPlayers({ turnIndex: 3 }).map((player, index) =>
      index === 1 || index === 2
        ? {
            ...player,
            cardCount: 0,
            tableCards: buildTableCards().map(() => ({
              faceUpCard: null,
              hasFaceDownCard: false,
            })),
            finishingPosition: index === 1 ? 1 : 2,
          }
        : player,
    ),
  },
};

export const EmojiReaction: Story = {
  render: ({ players: initialPlayers, onEmojiClick, ...args }) => {
    const [reactingPlayers, setReactingPlayers] = useState(initialPlayers);

    return (
      <Game
        {...args}
        players={reactingPlayers}
        onEmojiClick={(emoji) => {
          setReactingPlayers((previousPlayers) =>
            previousPlayers.map((player) =>
              player.isUser
                ? {
                    ...player,
                    emojiReaction: {
                      emoji,
                      id: crypto.randomUUID() as EmojiReactionId,
                    },
                  }
                : player,
            ),
          );
          onEmojiClick(emoji);
        }}
      />
    );
  },
};

/** Each click is a new event, as only events after the page loads are announced. */
function GameWithEventButton({
  label,
  buildEvent,
  ...args
}: GameProps & {
  label: string;
  buildEvent: (number: number) => TableEvent;
}) {
  const [lastEvent, setLastEvent] = useState<TableEvent | null>(null);

  return (
    <>
      <Game {...args} lastEvent={lastEvent} />
      {/* Fixed over the header, so it takes no space in the layout */}
      <div className='fixed top-1 left-1/2 z-50 -translate-x-1/2'>
        <Button
          size='sm'
          variant='secondary'
          onClick={() =>
            setLastEvent((previous) => buildEvent((previous?.number ?? 0) + 1))
          }
        >
          {label}
        </Button>
      </div>
    </>
  );
}

const clickEventButton =
  (label: string, message: string): NonNullable<Story['play']> =>
  async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: label }),
    );
    // Toasts render outside the story's own area
    await expect(
      await within(document.body).findByText(message),
    ).toBeInTheDocument();
  };

/** Kevin burns the pile: 🔥 rains and everyone is told. */
export const Burning: Story = {
  render: (args) => (
    <GameWithEventButton
      {...args}
      label='Burn the pile'
      buildEvent={(number) => ({
        type: 'burn',
        number,
        playerId: '2' as UserId,
        rank: Rank.JACK,
        cardCount: 4,
      })}
    />
  ),
  play: clickEventButton(
    'Burn the pile',
    'Kevin burns the discard pile with four Jacks',
  ),
};

/** Kevin turns over a face-down card that can't be played: everyone is told what it was. */
export const FaceDownPickedUp: Story = {
  render: (args) => (
    <GameWithEventButton
      {...args}
      label='Turn over a face-down card'
      buildEvent={(number) => ({
        type: 'faceDownPickUp',
        number,
        playerId: '2' as UserId,
        card: { suit: Suit.CLUBS, rank: Rank.FOUR },
      })}
    />
  ),
  play: clickEventButton(
    'Turn over a face-down card',
    'Kevin turned over the Four of Clubs and picked up the discard pile',
  ),
};

/** Draw the last cards to see the 🫥 rain. */
export const DeckEmptying: Story = {
  args: { deckSize: 2 },
  render: function Render({ deckSize: initialDeckSize, ...args }) {
    const [deckSize, setDeckSize] = useState(initialDeckSize);

    return (
      <>
        <Game {...args} deckSize={deckSize} />
        {/* Fixed over the header, so it takes no space in the layout */}
        <div className='fixed top-1 left-1/2 z-50 -translate-x-1/2'>
          <Button
            size='sm'
            variant='secondary'
            disabled={deckSize === 0}
            onClick={() => setDeckSize((size) => Math.max(size - 1, 0))}
          >
            Draw a card
          </Button>
        </div>
      </>
    );
  },
};
