import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getLobby, setLobby } from '~/server/data/lobby';
import { setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import { buildShitheadLobby } from '~/test-utils/shithead';
import { fakeShitheadStores } from '~/test-utils/shithead-stores';
import { buildLobbyPlayer } from '~/test-utils/yaniv';
import { Rank, Suit, standardDeck } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  GameStage,
  MAX_PLAYERS,
  type SwappingState,
} from '~/types/games/shithead';

const TRANSACTION = { kind: 'transaction' };

vi.mock('~/server/data/lobby', () => ({
  getLobby: vi.fn(),
  setLobby: vi.fn(),
}));
vi.mock('~/server/data/shithead', () => ({ setShitheadState: vi.fn() }));
const mockRunTransaction = vi.fn();
vi.mock('~/server/data/redis', () => ({ runTransaction: mockRunTransaction }));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadState: vi.fn(),
}));
vi.mock('~/server/data/deck', async () => {
  const { fakeShitheadStores } = await import('~/test-utils/shithead-stores');
  return { shitheadDeck: fakeShitheadStores.deck };
});
vi.mock('~/server/data/discard', async () => {
  const { fakeShitheadStores } = await import('~/test-utils/shithead-stores');
  return { shitheadDiscard: fakeShitheadStores.discard };
});
vi.mock('~/utils/cards', async (importOriginal) => ({
  ...(await importOriginal()),
  shuffle: vi.fn(),
}));

const { startGame } = await import('./start-game');
const { isSameCard, shuffle } = await import('~/utils/cards');

// Two players are dealt 9 cards each before the discard pile
const DISCARD_DEAL_INDEX = 18;

const CODE = 'ABCDEF' as GameCode;
const HOST = 'user-1' as UserId;
const PLAYER_2 = 'user-2' as UserId;

const makeLobby = (players = [HOST, PLAYER_2]) =>
  buildShitheadLobby({
    code: CODE,
    host: HOST,
    players: players.map((id) => buildLobbyPlayer({ id, isReady: true })),
  });

const savedState = (): SwappingState => {
  const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
  if (state?.gameStage !== GameStage.SWAPPING)
    throw new Error('Expected a SWAPPING state to be saved');
  return state;
};

describe('startGame', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    fakeShitheadStores.reset();
    vi.mocked(getLobby).mockResolvedValue(makeLobby());
    mockRunTransaction.mockImplementation(
      (queueWrites: (transaction: unknown) => Promise<void>) =>
        queueWrites(TRANSACTION),
    );
    vi.mocked(shuffle).mockImplementation((deck) => deck);
  });

  test('does not start a game that has already started', async () => {
    vi.mocked(getLobby).mockResolvedValue({
      ...makeLobby(),
      isGameStarted: true,
    });

    await expect(startGame(CODE, HOST)).rejects.toThrow(
      'Game has already started',
    );
    expect(mockRunTransaction).not.toHaveBeenCalled();
  });

  test('only lets the host start the game', async () => {
    await expect(startGame(CODE, PLAYER_2)).rejects.toThrow(
      'Only the host can start the game',
    );
  });

  test('needs at least 2 players', async () => {
    vi.mocked(getLobby).mockResolvedValue(makeLobby([HOST]));

    await expect(startGame(CODE, HOST)).rejects.toThrow(
      'Not enough players to start the game',
    );
  });

  test('allows no more than the maximum number of players', async () => {
    vi.mocked(getLobby).mockResolvedValue(
      makeLobby(
        Array.from(
          { length: MAX_PLAYERS + 1 },
          (_, index) => `user-${index + 1}` as UserId,
        ),
      ),
    );

    await expect(startGame(CODE, HOST)).rejects.toThrow(
      'Too many players to start the game',
    );
  });

  test('waits for every player to be ready', async () => {
    const lobby = makeLobby();
    vi.mocked(getLobby).mockResolvedValue({
      ...lobby,
      players: lobby.players.map((player) =>
        player.id === PLAYER_2 ? { ...player, isReady: false } : player,
      ),
    });

    await expect(startGame(CODE, HOST)).rejects.toThrow(
      'Not every player is ready',
    );
  });

  test('deals each player 3 face-down, 3 face-up and 3 hand cards', async () => {
    await startGame(CODE, HOST);

    for (const player of savedState().players) {
      expect(player.hand).toHaveLength(3);
      expect(player.tableCards).toHaveLength(3);
      for (const slot of player.tableCards) {
        expect(slot.faceUpCard).not.toBeNull();
        expect(slot.faceDownCard).not.toBeNull();
      }
    }
  });

  test('starts with nobody confirmed and nobody finished', async () => {
    await startGame(CODE, HOST);

    for (const player of savedState().players) {
      expect(player.isSwapConfirmed).toBe(false);
      expect(player.finishingPosition).toBeNull();
    }
  });

  test('deals one card onto the discard pile and leaves the rest as the deck', async () => {
    await startGame(CODE, HOST);

    expect(fakeShitheadStores.getDiscard()).toHaveLength(1);
    expect(fakeShitheadStores.getDeck()).toHaveLength(52 - 2 * 9 - 1);
  });

  test('burns the pile when the card dealt onto it is a 10', async () => {
    const ten = buildCard(Rank.TEN, Suit.CLUBS);
    const otherCards = standardDeck.filter((card) => !isSameCard(card, ten));
    vi.mocked(shuffle).mockReturnValue([
      ...otherCards.slice(0, DISCARD_DEAL_INDEX),
      ten,
      ...otherCards.slice(DISCARD_DEAL_INDEX),
    ]);

    await startGame(CODE, HOST);

    expect(fakeShitheadStores.getDiscard()).toEqual([]);
    expect(fakeShitheadStores.getDeck()).toHaveLength(52 - 2 * 9 - 1);
  });

  test('saves the started lobby and the game in one transaction', async () => {
    await startGame(CODE, HOST);

    expect(setLobby).toHaveBeenCalledWith(
      { code: CODE },
      expect.objectContaining({ isGameStarted: true }),
      TRANSACTION,
    );
    expect(setShitheadState).toHaveBeenCalledWith(
      { code: CODE },
      expect.objectContaining({ gameStage: GameStage.SWAPPING }),
      TRANSACTION,
    );
  });

  test('publishes the state', async () => {
    await startGame(CODE, HOST);

    expect(publishShitheadState).toHaveBeenCalledWith(CODE, savedState());
  });
});
