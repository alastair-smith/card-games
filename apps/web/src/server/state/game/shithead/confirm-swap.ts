import { getLobby } from '~/server/data/lobby';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  GameStage,
  type InProgressState,
  type SwappingState,
  TurnStep,
} from '~/types/games/shithead';
import { rejectMove } from './lib/reject-move';

const getHostId = async (code: GameCode): Promise<UserId> => {
  const lobby = await getLobby({ code });
  if (!lobby) throw new Error('Lobby not found');
  return lobby.host;
};

export const confirmSwap = async (code: GameCode, userId: UserId) =>
  withLock('shithead', code, async () => {
    const state = await getShitheadState({ code });
    if (!state) throw new Error('Game not found');
    if (state.gameStage !== GameStage.SWAPPING)
      throw rejectMove('Cards can only be swapped before the first turn');
    if (!state.players.some(({ id }) => id === userId))
      throw new Error('Player not found');

    const players = state.players.map((player) =>
      player.id === userId ? { ...player, isSwapConfirmed: true } : player,
    );

    // The host goes first
    const newState: SwappingState | InProgressState = players.every(
      ({ isSwapConfirmed }) => isSwapConfirmed,
    )
      ? {
          gameStage: GameStage.IN_PROGRESS,
          players,
          currentPlayerId: await getHostId(code),
          turnStep: TurnStep.PLAY,
        }
      : { ...state, players };

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
