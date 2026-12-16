import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { toast } from '~/components/ui/toast';
import type { ClientGameState } from '~/server/state/game/shithead/lib/to-client-game-state';
import { buildCard } from '~/test-utils/cards';
import {
  buildClientFinishedPlayer,
  buildClientPlayer,
} from '~/test-utils/shithead';
import { procedurePath, type StubMutationOptions } from '~/test-utils/trpc';
import { Rank, Suit } from '~/types/cards';
import type { EmojiReactionId, UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { GameStage, TurnStep } from '~/types/games/shithead';
import type Game from './game';
import ShitheadGameController from './game-controller';
import type { Hand } from './hand';

vi.mock('~/components/ui/toast', () => ({
  toast: { error: vi.fn(), info: vi.fn() },
}));

vi.mock('~/trpc/react', async () => {
  const { createTRPCStub } = await import('~/test-utils/trpc');
  return { useTRPC: () => createTRPCStub() };
});

const mutate = vi.fn();
const mutationOptions = new Map<string, StubMutationOptions>();
const pendingMutations = new Set<string>();
vi.mock('@tanstack/react-query', () => ({
  useMutation: (options: StubMutationOptions) => {
    mutationOptions.set(procedurePath(options), options);
    return {
      isPending: pendingMutations.has(procedurePath(options)),
      mutate: (input: unknown) => mutate(procedurePath(options), input),
      mutateAsync: async (input: unknown) =>
        mutate(procedurePath(options), input),
    };
  },
}));

let capturedGameProps: ComponentProps<typeof Game> | null = null;
vi.mock('./game', () => ({
  default: (props: ComponentProps<typeof Game>) => {
    capturedGameProps = props;
    return (
      <div>
        {props.hand}
        <button type='button' onClick={props.onDiscardPileClick}>
          Discard pile
        </button>
        <button type='button' onClick={props.onDeckClick}>
          Deck
        </button>
        <button type='button' onClick={() => props.onEmojiClick('🪄')}>
          🪄
        </button>
      </div>
    );
  },
}));

let capturedHandProps: ComponentProps<typeof Hand> | null = null;
vi.mock('./hand', () => ({
  Hand: (props: ComponentProps<typeof Hand>) => {
    capturedHandProps = props;
    return (
      <div>
        <button type='button' onClick={() => props.onConfirmSwap(ARRANGEMENT)}>
          Confirm
        </button>
        <button
          type='button'
          onClick={() =>
            props.onPlayCards({ source: 'faceDown', slotIndex: 1 })
          }
        >
          Play
        </button>
        <button
          type='button'
          onClick={() =>
            props.onPlayCards({ source: 'hand', cards: [HAND_CARD] })
          }
        >
          Play from hand
        </button>
      </div>
    );
  },
}));

vi.mock('./game-over', () => ({
  default: () => <div>Game over</div>,
}));

const CODE = 'ABCDEF' as GameCode;
const USER_ID = 'user-1' as UserId;
const OPPONENT_ID = 'user-2' as UserId;
const HAND_CARD = buildCard(Rank.THREE);
const ARRANGEMENT = {
  hand: [buildCard(Rank.ACE, Suit.SPADES)],
  faceUpCards: [HAND_CARD],
};

const players = [
  buildClientPlayer({ id: USER_ID, isUser: true }),
  buildClientPlayer({ id: OPPONENT_ID }),
];

const inProgressState: ClientGameState = {
  gameStage: GameStage.IN_PROGRESS,
  currentPlayerId: OPPONENT_ID,
  turnStep: TurnStep.PLAY,
  lastEvent: null,
  players,
  hand: [HAND_CARD],
  visibleDiscardCards: [],
  discardSize: 0,
  deckSize: 10,
};

const renderController = (
  gameState: ClientGameState = inProgressState,
  reactions: ComponentProps<typeof ShitheadGameController>['reactions'] = {},
) =>
  render(
    <ShitheadGameController
      code={CODE}
      gameState={gameState}
      reactions={reactions}
    />,
  );

describe('ShitheadGameController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mutationOptions.clear();
    pendingMutations.clear();
    capturedGameProps = null;
    capturedHandProps = null;
  });

  test('shows the game over screen once the game has finished', () => {
    renderController({
      gameStage: GameStage.FINISHED,
      players: [
        buildClientFinishedPlayer({ id: USER_ID, isUser: true }),
        buildClientFinishedPlayer({ id: OPPONENT_ID, finishingPosition: 2 }),
      ],
      hand: [],
      visibleDiscardCards: [],
      discardSize: 0,
      deckSize: 0,
    });

    expect(screen.getByText('Game over')).toBeInTheDocument();
    expect(capturedGameProps).toBeNull();
  });

  test('marks whose turn it is and shows each player’s reaction', () => {
    const reaction = {
      emoji: '🪄' as const,
      id: 'reaction-1' as EmojiReactionId,
    };
    renderController(inProgressState, { [OPPONENT_ID]: reaction });

    expect(
      capturedGameProps?.players.map(
        ({ id, isPlayersTurn, emojiReaction }) => ({
          id,
          isPlayersTurn,
          emojiReaction,
        }),
      ),
    ).toEqual([
      { id: USER_ID, isPlayersTurn: false, emojiReaction: undefined },
      { id: OPPONENT_ID, isPlayersTurn: true, emojiReaction: reaction },
    ]);
  });

  test('gives nobody the turn while players are swapping', () => {
    renderController({
      gameStage: GameStage.SWAPPING,
      players,
      hand: [HAND_CARD],
      visibleDiscardCards: [],
      discardSize: 1,
      deckSize: 10,
    });

    expect(
      capturedGameProps?.players.every(({ isPlayersTurn }) => !isPlayersTurn),
    ).toBe(true);
  });

  describe('your move', () => {
    const yourTurn = (overrides: Partial<typeof inProgressState> = {}) => ({
      ...inProgressState,
      currentPlayerId: USER_ID,
      ...overrides,
    });

    test('plays from your hand when a card can go on the pile', () => {
      renderController(
        yourTurn({
          discardSize: 1,
          visibleDiscardCards: [buildCard(Rank.TWO)],
        }),
      );
      expect(capturedGameProps?.drawLocation).toBeNull();
      expect(capturedHandProps?.isPlayersTurn).toBe(true);
    });

    test('picks up the pile when nothing in your hand can go on it', () => {
      renderController(
        yourTurn({
          discardSize: 1,
          visibleDiscardCards: [buildCard(Rank.KING)],
        }),
      );
      expect(capturedGameProps?.drawLocation).toBe('discardPile');
      expect(capturedHandProps?.isPlayersTurn).toBe(false);
    });

    test('draws from the deck once you have played', () => {
      renderController(yourTurn({ turnStep: TurnStep.DRAW }));
      expect(capturedGameProps?.drawLocation).toBe('deck');
      expect(capturedHandProps?.isPlayersTurn).toBe(false);
    });

    test("has no move on another player's turn", () => {
      renderController(inProgressState);
      expect(capturedGameProps?.drawLocation).toBeNull();
    });
  });

  describe('actions', () => {
    test('draws from the deck when the deck is chosen', () => {
      renderController();
      fireEvent.click(screen.getByRole('button', { name: 'Deck' }));
      expect(mutate).toHaveBeenCalledExactlyOnceWith('shithead.drawCards', {
        code: CODE,
      });
    });

    test('confirms where the swaps left the cards', () => {
      renderController();
      fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
      expect(mutate).toHaveBeenCalledExactlyOnceWith('shithead.confirmSwap', {
        code: CODE,
        arrangement: ARRANGEMENT,
      });
    });

    test('plays cards', () => {
      renderController();
      fireEvent.click(screen.getByRole('button', { name: 'Play' }));
      expect(mutate).toHaveBeenCalledExactlyOnceWith('shithead.playCards', {
        code: CODE,
        play: { source: 'faceDown', slotIndex: 1 },
      });
    });

    test('ignores another play while one is on its way to the server', () => {
      pendingMutations.add('shithead.playCards');
      renderController();
      fireEvent.click(screen.getByRole('button', { name: 'Play' }));
      expect(mutate).not.toHaveBeenCalled();
    });

    test('says why a play can’t go on the pile without sending it', () => {
      renderController({
        ...inProgressState,
        discardSize: 1,
        visibleDiscardCards: [buildCard(Rank.KING)],
      });
      fireEvent.click(screen.getByRole('button', { name: 'Play from hand' }));
      expect(toast.info).toHaveBeenCalledExactlyOnceWith('Invalid play!', {
        description: 'Play a King or higher, or a non-7 magic card',
      });
      expect(mutate).not.toHaveBeenCalled();
    });

    test('picks up the pile when the discard pile is chosen', () => {
      renderController();
      fireEvent.click(screen.getByRole('button', { name: 'Discard pile' }));
      expect(mutate).toHaveBeenCalledExactlyOnceWith('shithead.pickUpPile', {
        code: CODE,
      });
    });

    test('sends an emoji reaction', () => {
      renderController();
      fireEvent.click(screen.getByRole('button', { name: '🪄' }));
      expect(mutate).toHaveBeenCalledExactlyOnceWith('lobby.triggerEmoji', {
        code: CODE,
        emoji: '🪄',
      });
    });
  });

  describe.each([
    { move: 'confirming', path: 'shithead.confirmSwap' },
    { move: 'a play', path: 'shithead.playCards' },
    { move: 'a draw', path: 'shithead.drawCards' },
    { move: 'a pick-up', path: 'shithead.pickUpPile' },
  ])('when the server rejects $move', ({ path }) => {
    test('shows the server’s reason', () => {
      renderController();
      const options = mutationOptions.get(path);
      if (typeof options?.onError !== 'function')
        throw new Error(`No error handler for ${path}`);

      options.onError(new Error('You have a card that can go on the pile'));

      expect(toast.error).toHaveBeenCalledExactlyOnceWith(
        'You have a card that can go on the pile',
      );
    });
  });
});
