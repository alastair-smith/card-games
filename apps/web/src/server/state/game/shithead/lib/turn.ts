import { TRPCError } from '@trpc/server';
import { getPlayerAfter } from '~/server/state/lib/get-player-after';
import type { UserId } from '~/types/entities';
import {
  type FinishedState,
  finishingPositionSchema,
  GameStage,
  type GameState,
  type InProgressState,
  type Player,
} from '~/types/games/shithead';
import { getPlaySource, type PlaySource } from '~/utils/shithead/play-source';
import { toTableCardSlot } from './to-client-game-state';

/** A play the rules don't allow, with a message to show the player. */
export const rejectMove = (message: string) =>
  new TRPCError({ code: 'BAD_REQUEST', message });

export const getPlayerPlaySource = (player: Player): PlaySource | null =>
  getPlaySource({
    cardCount: player.hand.length,
    tableCards: player.tableCards.map(toTableCardSlot),
  });

export const getTurn = (
  state: GameState | null,
  userId: UserId,
): { state: InProgressState; player: Player } => {
  if (!state) throw new Error('Game not found');
  if (state.gameStage !== GameStage.IN_PROGRESS)
    throw new Error('Game is not in progress');
  if (state.currentPlayerId !== userId) throw rejectMove("It's not your turn");

  const player = state.players.find(({ id }) => id === userId);
  if (!player) throw new Error('Player not found');

  return { state, player };
};

const getNextPlayerId = (players: Player[], playerId: UserId): UserId => {
  let nextPlayer = getPlayerAfter(players, playerId);
  while (nextPlayer.finishingPosition !== null) {
    nextPlayer = getPlayerAfter(players, nextPlayer.id);
  }
  return nextPlayer.id;
};

/**
 * Gives the current player a finishing position if they're out, then passes
 * the turn on, or ends the game once only one player still has cards.
 */
export const endTurn = (
  state: InProgressState,
  { isPlayingAgain }: { isPlayingAgain: boolean },
): InProgressState | FinishedState => {
  const finishedCount = state.players.filter(
    ({ finishingPosition }) => finishingPosition !== null,
  ).length;

  const players = state.players.map((player) =>
    player.id === state.currentPlayerId && getPlayerPlaySource(player) === null
      ? {
          ...player,
          finishingPosition: finishingPositionSchema.parse(finishedCount + 1),
        }
      : player,
  );

  const playersStillIn = players.filter(
    ({ finishingPosition }) => finishingPosition === null,
  );

  if (playersStillIn.length <= 1) {
    const lastPosition = finishingPositionSchema.parse(players.length);
    return {
      gameStage: GameStage.FINISHED,
      players: players.map((player) => ({
        ...player,
        finishingPosition: player.finishingPosition ?? lastPosition,
      })),
    };
  }

  const isCurrentPlayerIn = playersStillIn.some(
    ({ id }) => id === state.currentPlayerId,
  );

  return {
    ...state,
    players,
    currentPlayerId:
      isPlayingAgain && isCurrentPlayerIn
        ? state.currentPlayerId
        : getNextPlayerId(players, state.currentPlayerId),
  };
};
