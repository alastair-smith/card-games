import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import { buildInProgressState, buildPlayer } from '~/test-utils/shithead';
import { fakeShitheadStores } from '~/test-utils/shithead-stores';
import { Rank, Suit } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { GameStage, TurnStep } from '~/types/games/shithead';

vi.mock('~/server/data/shithead', () => ({
  getShitheadState: vi.fn(),
  setShitheadState: vi.fn(),
}));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadState: vi.fn(),
}));
vi.mock('~/server/data/discard', async () => {
  const { fakeShitheadStores } = await import('~/test-utils/shithead-stores');
  return { shitheadDiscard: fakeShitheadStores.discard };
});

const { pickUpPile } = await import('./pick-up-pile');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const USER_2 = 'user-2' as UserId;

const PILE = [buildCard(Rank.KING), buildCard(Rank.SIX)];

describe('pickUpPile', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    fakeShitheadStores.reset({ discard: PILE });
  });

  test('puts the pile in the hand and passes the turn on', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.FOUR)] }),
        ],
      }),
    );

    await pickUpPile(CODE, USER_1);

    expect(fakeShitheadStores.getDiscard()).toEqual([]);
    const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
    expect(state).toEqual(
      buildInProgressState({
        currentPlayerId: USER_2,
        players: [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE), ...PILE] }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.FOUR)] }),
        ],
      }),
    );
    expect(publishShitheadState).toHaveBeenCalledWith(CODE, state);
  });

  test('rejects picking up while the player still has to draw', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        turnStep: TurnStep.DRAW,
        players: [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({ id: USER_2, hand: [buildCard(Rank.FOUR)] }),
        ],
      }),
    );

    await expect(pickUpPile(CODE, USER_1)).rejects.toThrow(
      'Draw from the deck first',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects picking up when the player has a card that can go on the pile', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [
          buildPlayer({
            id: USER_1,
            hand: [buildCard(Rank.THREE), buildCard(Rank.ACE, Suit.CLUBS)],
          }),
          buildPlayer({ id: USER_2 }),
        ],
      }),
    );

    await expect(pickUpPile(CODE, USER_1)).rejects.toThrow(
      'You have a card that can go on the pile',
    );
    expect(fakeShitheadStores.getDiscard()).toEqual(PILE);
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects picking up while playing from the table', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [
          buildPlayer({
            id: USER_1,
            tableCards: [
              { faceUpCard: buildCard(Rank.THREE), faceDownCard: null },
            ],
          }),
          buildPlayer({ id: USER_2 }),
        ],
      }),
    );

    await expect(pickUpPile(CODE, USER_1)).rejects.toThrow(
      'Choose a card from the table to play',
    );
  });

  test("rejects picking up when it's not the player's turn", async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_2,
        players: [
          buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
          buildPlayer({ id: USER_2 }),
        ],
      }),
    );

    await expect(pickUpPile(CODE, USER_1)).rejects.toThrow(
      "It's not your turn",
    );
  });

  test('rejects picking up before the first turn', async () => {
    vi.mocked(getShitheadState).mockResolvedValue({
      gameStage: GameStage.SWAPPING,
      players: [buildPlayer({ id: USER_1 })],
    });

    await expect(pickUpPile(CODE, USER_1)).rejects.toThrow(
      "The game isn't in progress",
    );
  });
});
