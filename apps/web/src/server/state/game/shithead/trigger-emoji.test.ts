import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getLobby } from '~/server/data/lobby';
import { publishShitheadEmoji } from '~/server/events/shithead';
import { buildShitheadLobby } from '~/test-utils/shithead';
import { buildLobbyPlayer, buildYanivLobby } from '~/test-utils/yaniv';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';

vi.mock('~/server/data/lobby', () => ({ getLobby: vi.fn() }));
vi.mock('~/server/events/shithead', () => ({
  publishShitheadEmoji: vi.fn(),
}));

const { triggerEmoji } = await import('./trigger-emoji');

const CODE = 'ABCDEF' as GameCode;
const USER_1 = 'user-1' as UserId;
const OUTSIDER = 'user-9' as UserId;

describe('triggerEmoji', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getLobby).mockResolvedValue(
      buildShitheadLobby({ players: [buildLobbyPlayer({ id: USER_1 })] }),
    );
  });

  test('sends the reaction from the player', async () => {
    await triggerEmoji(CODE, '🪄', USER_1);

    expect(publishShitheadEmoji).toHaveBeenCalledOnce();
    expect(publishShitheadEmoji).toHaveBeenCalledWith(
      CODE,
      expect.objectContaining({ emoji: '🪄', targetPlayerId: USER_1 }),
    );
  });

  test('rejects a reaction in a game of something else', async () => {
    vi.mocked(getLobby).mockResolvedValue(
      buildYanivLobby({ players: [buildLobbyPlayer({ id: USER_1 })] }),
    );

    await expect(triggerEmoji(CODE, '🪄', USER_1)).rejects.toThrow(
      'You are not in this game.',
    );
    expect(publishShitheadEmoji).not.toHaveBeenCalled();
  });

  test('rejects a reaction from someone not in the game', async () => {
    await expect(triggerEmoji(CODE, '🪄', OUTSIDER)).rejects.toThrow(
      'You are not in this game.',
    );
    expect(publishShitheadEmoji).not.toHaveBeenCalled();
  });
});
