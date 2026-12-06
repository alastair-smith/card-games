import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getLobby } from '~/server/data/lobby';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import {
  buildInProgressState,
  buildPlayer,
  buildShitheadLobby,
  buildSwappingState,
} from '~/test-utils/shithead';
import { buildLobbyPlayer } from '~/test-utils/yaniv';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { GameStage } from '~/types/games/shithead';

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

  test('locks in the player’s cards while others are still swapping', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [buildPlayer({ id: USER_1 }), buildPlayer({ id: USER_2 })],
      }),
    );

    await confirmSwap(CODE, USER_1);

    const state = vi.mocked(setShitheadState).mock.calls[0]?.[1];
    expect(state).toEqual(
      buildSwappingState({
        players: [
          buildPlayer({ id: USER_1, isSwapConfirmed: true }),
          buildPlayer({ id: USER_2 }),
        ],
      }),
    );
    expect(publishShitheadState).toHaveBeenCalledWith(CODE, state);
  });

  test('starts the first turn with the host once everyone has confirmed', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({
        players: [
          buildPlayer({ id: USER_1 }),
          buildPlayer({ id: USER_2, isSwapConfirmed: true }),
        ],
      }),
    );

    await confirmSwap(CODE, USER_1);

    expect(setShitheadState).toHaveBeenCalledWith(
      { code: CODE },
      expect.objectContaining({
        gameStage: GameStage.IN_PROGRESS,
        currentPlayerId: USER_2,
      }),
    );
  });

  test('rejects confirming after the first turn has started', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildInProgressState({
        currentPlayerId: USER_1,
        players: [buildPlayer({ id: USER_1, isSwapConfirmed: true })],
      }),
    );

    await expect(confirmSwap(CODE, USER_1)).rejects.toThrow(
      'Cards can only be swapped before the first turn',
    );
    expect(setShitheadState).not.toHaveBeenCalled();
  });

  test('rejects a player who is not in the game', async () => {
    vi.mocked(getShitheadState).mockResolvedValue(
      buildSwappingState({ players: [buildPlayer({ id: USER_1 })] }),
    );

    await expect(confirmSwap(CODE, USER_2)).rejects.toThrow('Player not found');
  });
});
