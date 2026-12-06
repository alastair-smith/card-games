import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import {
  buildInProgressState,
  buildPlayer,
  buildSwappingState,
} from '~/test-utils/shithead';
import { Rank, Suit } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';

vi.mock('~/server/data/shithead', () => ({
  getShitheadState: vi.fn(),
  setShitheadState: vi.fn(),
}));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadState: vi.fn(),
}));

const { swapCards } = await import('./swap-cards');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const USER_2 = 'user-2' as UserId;

const HAND_CARD = buildCard(Rank.THREE);
const FACE_UP_CARD = buildCard(Rank.ACE, Suit.SPADES);
const FACE_DOWN_CARD = buildCard(Rank.SIX, Suit.CLUBS);

const buildSwappingPlayer = (overrides: Parameters<typeof buildPlayer>[0]) =>
  buildPlayer({
    hand: [HAND_CARD, buildCard(Rank.NINE)],
    tableCards: [
      { faceUpCard: buildCard(Rank.FOUR), faceDownCard: FACE_DOWN_CARD },
      { faceUpCard: FACE_UP_CARD, faceDownCard: FACE_DOWN_CARD },
    ],
    ...overrides,
  });

const SWAP = { handCard: HAND_CARD, faceUpCard: FACE_UP_CARD };

describe('swapCards', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [
          buildSwappingPlayer({ id: USER_1 }),
          buildSwappingPlayer({ id: USER_2 }),
        ],
      }),
    );
  });

  test('swaps a hand card with a face-up card', async () => {
    await swapCards(CODE, USER_1, SWAP);

    const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
    expect(state).toEqual(
      buildSwappingState({
        players: [
          buildSwappingPlayer({
            id: USER_1,
            hand: [FACE_UP_CARD, buildCard(Rank.NINE)],
            tableCards: [
              {
                faceUpCard: buildCard(Rank.FOUR),
                faceDownCard: FACE_DOWN_CARD,
              },
              { faceUpCard: HAND_CARD, faceDownCard: FACE_DOWN_CARD },
            ],
          }),
          buildSwappingPlayer({ id: USER_2 }),
        ],
      }),
    );
    expect(publishShitheadState).toHaveBeenCalledWith(CODE, state);
  });

  test('rejects a swap once the player has confirmed', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [buildSwappingPlayer({ id: USER_1, isSwapConfirmed: true })],
      }),
    );

    await expect(swapCards(CODE, USER_1, SWAP)).rejects.toThrow(
      'Your cards are already locked in',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects a swap after the first turn', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [buildSwappingPlayer({ id: USER_1 })],
      }),
    );

    await expect(swapCards(CODE, USER_1, SWAP)).rejects.toThrow(
      'Cards can only be swapped before the first turn',
    );
  });

  test('rejects a card that is not in the hand', async () => {
    await expect(
      swapCards(CODE, USER_1, { ...SWAP, handCard: buildCard(Rank.KING) }),
    ).rejects.toThrow("That card isn't in your hand");
  });

  test('rejects a card that is not face up', async () => {
    await expect(
      swapCards(CODE, USER_1, { ...SWAP, faceUpCard: FACE_DOWN_CARD }),
    ).rejects.toThrow("That card isn't face up");
  });
});
