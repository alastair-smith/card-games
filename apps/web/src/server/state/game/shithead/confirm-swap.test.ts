import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getLobby } from '~/server/data/lobby';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import {
  buildInProgressState,
  buildPlayer,
  buildShitheadLobby,
  buildSwappingState,
} from '~/test-utils/shithead';
import { buildLobbyPlayer } from '~/test-utils/yaniv';
import { Rank, Suit } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { type CardArrangement, GameStage } from '~/types/games/shithead';

vi.mock('~/server/data/lobby', () => ({ getLobby: vi.fn() }));
vi.mock('~/server/data/shithead', () => ({
  getShitheadState: vi.fn(),
  setShitheadState: vi.fn(),
}));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadState: vi.fn(),
}));

const { confirmSwap } = await import('./confirm-swap');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const USER_2 = 'user-2' as UserId;

const HAND = [buildCard(Rank.THREE), buildCard(Rank.FOUR), buildCard(Rank.SIX)];
const FACE_UP_CARDS = [
  buildCard(Rank.ACE),
  buildCard(Rank.KING),
  buildCard(Rank.QUEEN),
];
const FACE_DOWN_CARDS = [
  buildCard(Rank.TWO, Suit.CLUBS),
  buildCard(Rank.FIVE, Suit.CLUBS),
  buildCard(Rank.NINE, Suit.CLUBS),
];

const buildDealtPlayer = (id: UserId, isSwapConfirmed = false) =>
  buildPlayer({
    id,
    isSwapConfirmed,
    hand: HAND,
    tableCards: FACE_UP_CARDS.map((faceUpCard, slotIndex) => ({
      faceUpCard,
      faceDownCard: FACE_DOWN_CARDS[slotIndex] ?? null,
    })),
  });

// The 3 swapped for the Ace, and the 6 for the Queen
const ARRANGEMENT: CardArrangement = {
  hand: [buildCard(Rank.ACE), buildCard(Rank.FOUR), buildCard(Rank.QUEEN)],
  faceUpCards: [
    buildCard(Rank.THREE),
    buildCard(Rank.KING),
    buildCard(Rank.SIX),
  ],
};

const savedPlayer = (userId: UserId) => {
  const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
  if (!state || state.gameStage === GameStage.LOBBY)
    throw new Error('No game state saved');
  const player = state.players.find(({ id }) => id === userId);
  if (!player) throw new Error(`No player ${userId}`);
  return player;
};

describe('confirmSwap', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getLobby).mockResolvedValue(
      buildShitheadLobby({
        host: USER_2,
        players: [
          buildLobbyPlayer({ id: USER_1 }),
          buildLobbyPlayer({ id: USER_2 }),
        ],
        isGameStarted: true,
      }),
    );
  });

  test('locks in the player’s swapped cards while others are still swapping', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [buildDealtPlayer(USER_1), buildDealtPlayer(USER_2)],
      }),
    );

    await confirmSwap(CODE, USER_1, ARRANGEMENT);

    const player = savedPlayer(USER_1);
    expect(player.isSwapConfirmed).toBe(true);
    expect(player.hand).toEqual(ARRANGEMENT.hand);
    expect(player.tableCards).toEqual(
      ARRANGEMENT.faceUpCards.map((faceUpCard, slotIndex) => ({
        faceUpCard,
        faceDownCard: FACE_DOWN_CARDS[slotIndex],
      })),
    );
    expect(savedPlayer(USER_2)).toEqual(buildDealtPlayer(USER_2));
    expect(publishShitheadState).toHaveBeenCalledWith(
      CODE,
      vi.mocked(setShitheadState).mock.calls[0]?.[1],
    );
  });

  test('starts the first turn with the host once everyone has confirmed', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [buildDealtPlayer(USER_1), buildDealtPlayer(USER_2, true)],
      }),
    );

    await confirmSwap(CODE, USER_1, ARRANGEMENT);

    expect(setShitheadState).toHaveBeenCalledWith(
      { code: CODE },
      expect.objectContaining({
        gameStage: GameStage.IN_PROGRESS,
        currentPlayerId: USER_2,
      }),
    );
  });

  test('rejects cards the player wasn’t dealt', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({ players: [buildDealtPlayer(USER_1)] }),
    );

    await expect(
      confirmSwap(CODE, USER_1, {
        ...ARRANGEMENT,
        hand: [buildCard(Rank.ACE), buildCard(Rank.FOUR), buildCard(Rank.JACK)],
      }),
    ).rejects.toThrow("Those aren't the cards you were dealt");
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects the same card used twice', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({ players: [buildDealtPlayer(USER_1)] }),
    );

    await expect(
      confirmSwap(CODE, USER_1, {
        ...ARRANGEMENT,
        hand: [buildCard(Rank.ACE), buildCard(Rank.ACE), buildCard(Rank.QUEEN)],
      }),
    ).rejects.toThrow("Those aren't the cards you were dealt");
  });

  test('rejects confirming again once locked in', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [buildDealtPlayer(USER_1, true), buildDealtPlayer(USER_2)],
      }),
    );

    await expect(confirmSwap(CODE, USER_1, ARRANGEMENT)).rejects.toThrow(
      'Your cards are already locked in',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects confirming after the first turn has started', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [buildDealtPlayer(USER_1, true)],
      }),
    );

    await expect(confirmSwap(CODE, USER_1, ARRANGEMENT)).rejects.toThrow(
      'Cards can only be swapped before the first turn',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects a player who is not in the game', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({ players: [buildDealtPlayer(USER_1)] }),
    );

    await expect(confirmSwap(CODE, USER_2, ARRANGEMENT)).rejects.toThrow(
      'Player not found',
    );
  });
});
