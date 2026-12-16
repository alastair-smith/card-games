import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { buildPlayer as buildClientLobbyPlayer } from '~/test-utils/lobby';
import { readNextUpdate } from '~/test-utils/subscription';
import {
  buildFinishedState,
  buildInProgressState,
  buildLobbyPlayer,
  buildPlayer,
  buildYanivLobby,
} from '~/test-utils/yaniv';
import { Rank, Suit } from '~/types/cards';
import type { EmojiReactionId, UserId } from '~/types/entities';
import { type GameCode, GameUpdate } from '~/types/game';
import {
  DEFAULT_SETTINGS,
  GameStage,
  type GameState,
  GameStep,
} from '~/types/games/yaniv';

const mockGetSession = vi.fn();
const mockGetGameState = vi.fn();
const mockJoinGame = vi.fn();
const mockPeekDiscard = vi.fn();

vi.mock('~/server/auth', () => ({ getSession: mockGetSession }));

vi.mock('~/server/data/redis', () => ({ dataLayer: () => ({}) }));

vi.mock('~/server/data/discard', () => ({
  yanivDiscard: { peekDiscard: mockPeekDiscard },
}));

vi.mock('~/server/state/game/yaniv/get-game-state', () => ({
  getGameState: mockGetGameState,
}));

vi.mock('~/server/state/game/yaniv/join-game', () => ({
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
const { getYanivChannel } = await import('~/server/events/yaniv');
const { toClientGameState } = await import(
  '~/server/state/game/yaniv/lib/to-client-game-state'
);
const { yanivStateSubscription } = await import('./state');

const createCaller = createCallerFactory(
  createTRPCRouter({ state: yanivStateSubscription }),
);

const CODE = 'ABCDEF' as GameCode;
const USER_ID = '00000000-0000-4000-8000-000000000001' as UserId;
const OPPONENT_ID = '00000000-0000-4000-8000-000000000002' as UserId;
const OTHER_PLAYER_ID = '00000000-0000-4000-8000-000000000003' as UserId;

const OPPONENT_HAND_CARD = { suit: Suit.SPADES, rank: Rank.ACE };
const OPPONENT_DRAWN_CARD = { suit: Suit.DIAMONDS, rank: Rank.JACK };
const TOP_DISCARD_CARD = { suit: Suit.HEARTS, rank: Rank.FIVE };

const user = buildPlayer({
  id: USER_ID,
  hand: [{ suit: Suit.CLUBS, rank: Rank.THREE }],
});
const opponent = buildPlayer({ id: OPPONENT_ID, hand: [OPPONENT_HAND_CARD] });

const inProgressState = buildInProgressState({
  players: [user, opponent],
  currentPlayerId: USER_ID,
  topDiscardCard: TOP_DISCARD_CARD,
});
const opponentDrawnState = buildInProgressState({
  players: [
    user,
    buildPlayer({
      id: OPPONENT_ID,
      hand: [OPPONENT_HAND_CARD, OPPONENT_DRAWN_CARD],
    }),
  ],
  currentPlayerId: OPPONENT_ID,
  gameStep: GameStep.PROCEED,
  playedCards: [{ suit: Suit.SPADES, rank: Rank.KING }],
  drawnCard: OPPONENT_DRAWN_CARD,
  drawnFrom: 'deck',
  topDiscardCard: TOP_DISCARD_CARD,
});
const finishedState = buildFinishedState({
  players: [user, opponent],
  winners: [USER_ID],
});

const playersWithoutUser = [opponent, buildPlayer({ id: OTHER_PLAYER_ID })];

const lobbyUpdate = {
  update: GameUpdate.LOBBY_UPDATE,
  players: [
    buildClientLobbyPlayer({ id: OPPONENT_ID, isHost: true }),
    buildClientLobbyPlayer({ id: USER_ID, isUser: true }),
  ],
  settings: DEFAULT_SETTINGS,
};

const emitState = (state: GameState) =>
  emitter.emit(getYanivChannel(CODE), state);

describe('yanivStateSubscription', () => {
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
    mockPeekDiscard.mockResolvedValue(TOP_DISCARD_CARD);
  });

  afterEach(() => {
    abortController.abort();
    emitter.removeAllListeners();
    vi.useRealTimers();
  });

  describe('first update', () => {
    test('says the game is not found when it does not exist', async () => {
      mockGetGameState.mockResolvedValue(null);
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_NOT_FOUND,
      });
      expect((await updates.next()).done).toBe(true);
    });

    test('says a finished game is not found to someone who was not in it', async () => {
      mockGetGameState.mockResolvedValue(
        buildFinishedState({
          players: playersWithoutUser,
          winners: [OPPONENT_ID],
        }),
      );
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_NOT_FOUND,
      });
      expect((await updates.next()).done).toBe(true);
    });

    test('sends a player their own view of a game in progress, with the top discard card', async () => {
      const { topDiscardCard: _topDiscardCard, ...storedState } =
        opponentDrawnState;
      mockGetGameState.mockResolvedValue(storedState);

      const update = await readNextUpdate(await subscribe());

      expect(update).toEqual({
        update: GameUpdate.GAME_STATE_UPDATE,
        state: toClientGameState(opponentDrawnState, USER_ID),
      });
      for (const hiddenCard of [OPPONENT_HAND_CARD, OPPONENT_DRAWN_CARD]) {
        expect(JSON.stringify(update)).not.toContain(
          JSON.stringify(hiddenCard),
        );
      }
    });

    test('sends the result of a finished game, then ends', async () => {
      mockGetGameState.mockResolvedValue(finishedState);
      const updates = await subscribe();

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.FINISHED,
        state: toClientGameState(finishedState, USER_ID),
      });
      expect((await updates.next()).done).toBe(true);
    });
  });

  describe('lobby', () => {
    beforeEach(() => {
      mockGetGameState.mockResolvedValue({ gameStage: GameStage.LOBBY });
      mockJoinGame.mockResolvedValue(lobbyUpdate);
    });

    test('joins the user to the lobby and sends its players and settings', async () => {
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
          buildYanivLobby({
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
        buildYanivLobby({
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

    test('sends lobby changes with the settings, marking the host and user', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);
      const settings = { ...DEFAULT_SETTINGS, handSize: 7 } as const;

      emitter.emit(
        getLobbyChannel(CODE),
        buildYanivLobby({
          code: CODE,
          host: OPPONENT_ID,
          settings,
          players: [
            buildLobbyPlayer({ id: OPPONENT_ID }),
            buildLobbyPlayer({ id: USER_ID }),
          ],
        }),
      );

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.LOBBY_UPDATE,
        settings,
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
        buildYanivLobby({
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

      emitState(inProgressState);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_STATE_UPDATE,
        state: toClientGameState(inProgressState, USER_ID),
      });
    });
  });

  describe('live game updates', () => {
    beforeEach(() => {
      mockGetGameState.mockResolvedValue(inProgressState);
    });

    test("sends each update as the player's own view, in order", async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitState(opponentDrawnState);
      emitState(inProgressState);

      for (const state of [opponentDrawnState, inProgressState]) {
        const update = await readNextUpdate(updates);
        expect(update).toEqual({
          update: GameUpdate.GAME_STATE_UPDATE,
          state: toClientGameState(state, USER_ID),
        });
        for (const hiddenCard of [OPPONENT_HAND_CARD, OPPONENT_DRAWN_CARD]) {
          expect(JSON.stringify(update)).not.toContain(
            JSON.stringify(hiddenCard),
          );
        }
      }
    });

    test('sends an update made while the first one loads', async () => {
      mockGetGameState.mockImplementation(async () => {
        emitState(opponentDrawnState);
        return inProgressState;
      });
      const updates = await subscribe();

      for (const state of [inProgressState, opponentDrawnState]) {
        expect(await readNextUpdate(updates)).toEqual({
          update: GameUpdate.GAME_STATE_UPDATE,
          state: toClientGameState(state, USER_ID),
        });
      }
    });

    test('skips an update for a game the user is not in', async () => {
      const updates = await subscribe();
      await readNextUpdate(updates);

      emitState(
        buildInProgressState({
          players: playersWithoutUser,
          currentPlayerId: OPPONENT_ID,
        }),
      );
      emitState(inProgressState);

      expect(await readNextUpdate(updates)).toEqual({
        update: GameUpdate.GAME_STATE_UPDATE,
        state: toClientGameState(inProgressState, USER_ID),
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
        state: toClientGameState(finishedState, USER_ID),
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
