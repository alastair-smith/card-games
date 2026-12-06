import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { buildCard } from '~/test-utils/cards';
import { buildInProgressState, buildPlayer } from '~/test-utils/shithead';
import { fakeShitheadStores } from '~/test-utils/shithead-stores';
import { Rank } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  GameStage,
  type InProgressState,
  type Player,
  TurnStep,
} from '~/types/games/shithead';

vi.mock('~/server/data/shithead', () => ({
  getShitheadState: vi.fn(),
  setShitheadState: vi.fn(),
}));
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

const { drawCards } = await import('./draw-cards');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const USER_2 = 'user-2' as UserId;

const givenGame = (
  players: Player[],
  overrides: Partial<InProgressState> = {},
) => {
  vi.mocked(getShitheadState).mockResolvedValue(
    buildInProgressState({
      currentPlayerId: USER_1,
      turnStep: TurnStep.DRAW,
      players,
      ...overrides,
    }),
  );
};

const savedInProgressState = (): InProgressState => {
  expect(setShitheadState).toHaveBeenCalledOnce();
  const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
  if (state?.gameStage !== GameStage.IN_PROGRESS)
    throw new Error('Expected an in-progress state to be saved');
  return state;
};

const savedHand = (userId: UserId) =>
  savedInProgressState().players.find(({ id }) => id === userId)?.hand;

describe('drawCards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fakeShitheadStores.reset({ discard: [buildCard(Rank.NINE)] });
  });

  test('draws back up to 3 cards and passes the turn', async () => {
    fakeShitheadStores.reset({
      deck: [buildCard(Rank.ACE), buildCard(Rank.KING), buildCard(Rank.FOUR)],
      discard: [buildCard(Rank.NINE)],
    });
    givenGame([
      buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
      buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
    ]);

    await drawCards(CODE, USER_1);

    expect(savedHand(USER_1)).toEqual([
      buildCard(Rank.THREE),
      buildCard(Rank.ACE),
      buildCard(Rank.KING),
    ]);
    const state = savedInProgressState();
    expect(state.currentPlayerId).toBe(USER_2);
    expect(state.turnStep).toBe(TurnStep.PLAY);
    expect(publishShitheadState).toHaveBeenCalledWith(CODE, state);
  });

  test('draws whatever is left once the deck runs low', async () => {
    fakeShitheadStores.reset({
      deck: [buildCard(Rank.ACE)],
      discard: [buildCard(Rank.NINE)],
    });
    givenGame([
      buildPlayer({ id: USER_1, hand: [] }),
      buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
    ]);

    await drawCards(CODE, USER_1);

    expect(savedHand(USER_1)).toEqual([buildCard(Rank.ACE)]);
  });

  test('lets the player go again after burning the pile', async () => {
    fakeShitheadStores.reset({ deck: [buildCard(Rank.ACE)], discard: [] });
    givenGame([
      buildPlayer({
        id: USER_1,
        hand: [buildCard(Rank.THREE), buildCard(Rank.FOUR)],
      }),
      buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
    ]);

    await drawCards(CODE, USER_1);

    const state = savedInProgressState();
    expect(state.currentPlayerId).toBe(USER_1);
    expect(state.turnStep).toBe(TurnStep.PLAY);
  });

  test('rejects a draw before the player has played', async () => {
    fakeShitheadStores.reset({ deck: [buildCard(Rank.ACE)] });
    givenGame(
      [
        buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ],
      { turnStep: TurnStep.PLAY },
    );

    await expect(drawCards(CODE, USER_1)).rejects.toThrow(
      'Play before drawing from the deck',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test("rejects a draw on another player's turn", async () => {
    givenGame(
      [
        buildPlayer({ id: USER_1, hand: [buildCard(Rank.THREE)] }),
        buildPlayer({ id: USER_2, hand: [buildCard(Rank.THREE)] }),
      ],
      { currentPlayerId: USER_2 },
    );

    await expect(drawCards(CODE, USER_1)).rejects.toThrow("It's not your turn");
  });
});
