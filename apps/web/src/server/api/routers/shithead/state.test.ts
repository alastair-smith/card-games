import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ShitheadStateMessage } from '~/server/events/shithead';
import {
  buildFinishedState,
  buildInProgressState,
  buildPlayer,
  buildShitheadLobby,
  buildSwappingState,
} from '~/test-utils/shithead';
import { fakeShitheadStores } from '~/test-utils/shithead-stores';
import { readNextUpdate } from '~/test-utils/subscription';
import { buildLobbyPlayer } from '~/test-utils/yaniv';
import { Rank, Suit } from '~/types/cards';
import type { EmojiReactionId, UserId } from '~/types/entities';
import { type GameCode, GameUpdate } from '~/types/game';
import { GameStage } from '~/types/games/shithead';

const mockGetSession = vi.fn();
const mockGetShitheadState = vi.fn();
const mockJoinGame = vi.fn();

vi.mock('~/server/auth', () => ({ getSession: mockGetSession }));

vi.mock('~/server/data/redis', () => ({ dataLayer: () => ({}) }));

vi.mock('~/server/data/deck', () => ({
  shitheadDeck: fakeShitheadStores.deck,
}));

vi.mock('~/server/data/discard', () => ({
  shitheadDiscard: fakeShitheadStores.discard,
}));

vi.mock('~/server/data/shithead', () => ({
  getShitheadState: mockGetShitheadState,
}));

vi.mock('~/server/state/game/shithead/join-game', () => ({
  joinGame: mockJoinGame,
}));

vi.mock('~/utils/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}));

const { createCallerFactory, createTRPCRouter } = await import(
  '~/server/api/trpc'
);
const { default: emitter } = await import('~/server/events/emitter');
const { getEmojiChannel } = await import('~/server/events/emoji');
const { getLobbyChannel } = await import('~/server/events/lobby');
const { getShitheadChannel } = await import('~/server/events/shithead');
const { toClientGameState } = await import(
  '~/server/state/game/shithead/lib/to-client-game-state'
);
const { shitheadStateSubscription } = await import('./state');

const createCaller = createCallerFactory(
  createTRPCRouter({ state: shitheadStateSubscription }),
);

const CODE = 'ABCDEF' as GameCode;
const USER_ID = '00000000-0000-4000-8000-000000000001' as UserId;
const OPPONENT_ID = '00000000-0000-4000-8000-000000000002' as UserId;
const OTHER_PLAYER_ID = '00000000-0000-4000-8000-000000000003' as UserId;

const OPPONENT_HAND_CARD = { suit: Suit.SPADES, rank: Rank.ACE };
const USER_FACE_DOWN_CARD = { suit: Suit.CLUBS, rank: Rank.QUEEN };
const OPPONENT_FACE_DOWN_CARD = { suit: Suit.DIAMONDS, rank: Rank.JACK };
const HIDDEN_CARDS = [
  OPPONENT_HAND_CARD,
  USER_FACE_DOWN_CARD,
  OPPONENT_FACE_DOWN_CARD,
];

const DISCARD_PILE = [{ suit: Suit.HEARTS, rank: Rank.FIVE }];
const DECK = [
  { suit: Suit.HEARTS, rank: Rank.SIX },
  { suit: Suit.HEARTS, rank: Rank.EIGHT },
];
const TABLE = { discardCards: DISCARD_PILE, deckSize: DECK.length };

const user = buildPlayer({
  id: USER_ID,
  hand: [{ suit: Suit.CLUBS, rank: Rank.THREE }],
  tableCards: [
    {
      faceUpCard: { suit: Suit.CLUBS, rank: Rank.FOUR },
      faceDownCard: USER_FACE_DOWN_CARD,
    },
  ],
});
const opponent = buildPlayer({
  id: OPPONENT_ID,
  hand: [OPPONENT_HAND_CARD],
  tableCards: [
    {
      faceUpCard: { suit: Suit.DIAMONDS, rank: Rank.FOUR },
      faceDownCard: OPPONENT_FACE_DOWN_CARD,
    },
  ],
});

const swappingState = buildSwappingState({ players: [user, opponent] });
const inProgressState = buildInProgressState({
  players: [user, opponent],
  currentPlayerId: USER_ID,
});
const finishedState = buildFinishedState({
  players: [
    {
      ...user,
      hand: [],
      tableCards: [{ faceUpCard: null, faceDownCard: null }],
      finishingPosition: 1,
    },
    { ...opponent, finishingPosition: 2 },
  ],
});

const stateWithoutUser = buildInProgressState({
  players: [opponent, buildPlayer({ id: OTHER_PLAYER_ID })],
  currentPlayerId: OPPONENT_ID,
});

const lobbyUpdate = { update: GameUpdate.LOBBY_UPDATE, players: [] };

const emitState = (state: ShitheadStateMessage['state']) =>
  emitter.emit(getShitheadChannel(CODE), { state, ...TABLE });

describe('shitheadStateSubscription', () => {
  let abortController: AbortController;

  const subscribe = async () => {
    const subscription = await createCaller({
      headers: new Headers(),
      authCookie: 'auth-cookie',
      signal: abortController.signal,
    }).state({ code: CODE });
    return subscription[Symbol.asyncIterator]();
  };

  beforeEach(() => {
    vi.resetAllMocks();
    // Skips the dev-mode request delay and the wait between queue checks
    vi.useFakeTimers().setTimerTickMode('nextTimerAsync');
    abortController = new AbortController();
    mockGetSession.mockResolvedValue({ userId: USER_ID });
    fakeShitheadStores.reset({ deck: DECK, discard: DISCARD_PILE });
  });

  afterEach(() => {
    abortController.abort();
    emitter.removeAllListeners();
    vi.useRealTimers();
  });

  describe('first update', () => {
    test('says the game is not found when it does not exist', async () => {
      mockGetShitheadState.mockResolvedValue(null);
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_NOT_FOUND,
      });
      expect((await updates.next()).done).toBe(true);
    });

    test.each([
      ['swapping', buildSwappingState({ players: stateWithoutUser.players })],
      ['in-progress', stateWithoutUser],
      [
        'finished',
        buildFinishedState({
          players: [{ ...opponent, finishingPosition: 1 }],
        }),
      ],
    ])(
      'says a %s game is not found to someone who is not in it',
      async (_stageName, state) => {
        mockGetShitheadState.mockResolvedValue(state);
        const updates = await subscribe();

        expect(await readNextUpdate(updates)).toEqual({
          update: GameUpdate.GAME_NOT_FOUND,
        });
        expect((await updates.next()).done).toBe(true);
      },
    );

    test.each([
      ['swapping', swappingState],
      ['in-progress', inProgressState],
    ])(
      'sends a player their own view of a %s game',
      async (_stageName, state) => {
        mockGetShitheadState.mockResolvedValue(state);

        const update = await readNextUpdate(await subscribe());

        expect(update).toEqual({
          update: GameUpdate.GAME_STATE_UPDATE,
          state: toClientGameState(state, USER_ID, TABLE),
        });
        for (const hiddenCard of HIDDEN_CARDS) {
          expect(JSON.stringify(update)).not.toContain(
            JSON.stringify(hiddenCard),
          );
        }
      },
    );

    test('sends the result of a finished game, then ends', async () => {
      mockGetShitheadState.mockResolvedValue(finishedState);
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.FINISHED,
        state: toClientGameState(finishedState, USER_ID, TABLE),
      });
      expect((await updates.next()).done).toBe(true);
    });
  });

  describe('lobby', () => {
    beforeEach(() => {
      mockGetShitheadState.mockResolvedValue({ gameStage: GameStage.LOBBY });
      mockJoinGame.mockResolvedValue(lobbyUpdate);
    });

    test('joins the user to the lobby and sends its players', async () => {
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual(lobbyUpdate);
      expect(mockJoinGame).toHaveBeenCalledWith({
        code: CODE,
        userId: USER_ID,
      });
    });

    test.each([GameUpdate.LOBBY_FULL, GameUpdate.GAME_NOT_FOUND])(
      'ends after %s when the user cannot join',
      async (update) => {
        mockJoinGame.mockResolvedValue({ update });
        const updates = await subscribe();

        expect(await readNextUpdate(updates)).toEqual({ update });
        expect((await updates.next()).done).toBe(true);
      },
    );

    test('ignores lobby changes from before the user has joined', async () => {
      mockJoinGame.mockImplementation(async () => {
        emitter.emit(
          getLobbyChannel(CODE),
          buildShitheadLobby({
            code: CODE,
            players: [buildLobbyPlayer({ id: OPPONENT_ID })],
          }),
        );
        return lobbyUpdate;
      });
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitter.emit(
        getLobbyChannel(CODE),
        buildShitheadLobby({
          code: CODE,
          players: [
            buildLobbyPlayer({ id: OPPONENT_ID }),
            buildLobbyPlayer({ id: USER_ID }),
          ],
        }),
      );

      expect(await readNextUpdate(updates)).toMatchObject({
        update: GameUpdate.LOBBY_UPDATE,
        players: [{ id: OPPONENT_ID }, { id: USER_ID }],
      });
    });

    test('sends lobby changes, marking the host and user', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitter.emit(
        getLobbyChannel(CODE),
        buildShitheadLobby({
          code: CODE,
          host: OPPONENT_ID,
          players: [
            buildLobbyPlayer({ id: OPPONENT_ID }),
            buildLobbyPlayer({ id: USER_ID }),
          ],
        }),
      );

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.LOBBY_UPDATE,
        players: [
          expect.objectContaining({
            id: OPPONENT_ID,
            isHost: true,
            isUser: false,
          }),
          expect.objectContaining({ id: USER_ID, isHost: false, isUser: true }),
        ],
      });
    });

    test('tells the user when they are removed from the lobby', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitter.emit(
        getLobbyChannel(CODE),
        buildShitheadLobby({
          code: CODE,
          players: [buildLobbyPlayer({ id: OPPONENT_ID })],
        }),
      );

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.KICKED,
      });
    });

    test('sends the game once it starts', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitState(swappingState);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_STATE_UPDATE,
        state: toClientGameState(swappingState, USER_ID, TABLE),
      });
    });
  });

  describe('live game updates', () => {
    beforeEach(() => {
      mockGetShitheadState.mockResolvedValue(inProgressState);
    });

    test("sends each update as the player's own view, in order", async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);
      const nextTurnState = {
        ...inProgressState,
        currentPlayerId: OPPONENT_ID,
      };

      emitState(nextTurnState);
      emitState(inProgressState);

      for (const state of [nextTurnState, inProgressState]) {
        const update = await readNextUpdate(updates);
        expect(update).toEqual({
          update: GameUpdate.GAME_STATE_UPDATE,
          state: toClientGameState(state, USER_ID, TABLE),
        });
        for (const hiddenCard of HIDDEN_CARDS) {
          expect(JSON.stringify(update)).not.toContain(
            JSON.stringify(hiddenCard),
          );
        }
      }
    });

    test('skips an update for a game the user is not in', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitState(stateWithoutUser);
      emitState(inProgressState);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_STATE_UPDATE,
        state: toClientGameState(inProgressState, USER_ID, TABLE),
      });
    });

    test('sends emoji reactions', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);
      const payload = {
        emoji: '🍀',
        targetPlayerId: OPPONENT_ID,
        id: 'reaction-1' as EmojiReactionId,
      } as const;

      emitter.emit(getEmojiChannel(CODE), payload);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.EMOJI_REACTION,
        payload,
      });
    });

    test('ends after the game finishes', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitState(finishedState);
      emitState(inProgressState);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.FINISHED,
        state: toClientGameState(finishedState, USER_ID, TABLE),
      });
      expect((await updates.next()).done).toBe(true);
      expect(emitter.totalListenerCount()).toBe(0);
    });

    test('stops listening when the client disconnects', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);
      expect(emitter.totalListenerCount()).toBeGreaterThan(0);

      abortController.abort();

      expect((await updates.next()).done).toBe(true);
      expect(emitter.totalListenerCount()).toBe(0);
    });
  });
});
