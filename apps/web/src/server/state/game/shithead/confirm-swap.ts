import { TRPCError } from '@trpc/server';
import { getLobby } from '~/server/data/lobby';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { StandardPlayingCard } from '~/types/cards';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  type CardArrangement,
  GameStage,
  type InProgressState,
  type Player,
  type SwappingState,
  TurnStep,
} from '~/types/games/shithead';
import { isSameCard } from '~/utils/cards';

const getHostId = async (code: GameCode): Promise<UserId> => {
  const lobby = await getLobby({ code });
  if (!lobby) throw new Error('Lobby not found');
  return lobby.host;
};

const sortCards = (cards: StandardPlayingCard[]) =>
  [...cards].sort(
    (first, second) =>
      first.suit.localeCompare(second.suit) || first.rank - second.rank,
  );

/** Whether the arrangement holds the same cards the player was dealt. */
const isSameCards = (
  player: Player,
  { hand, faceUpCards }: CardArrangement,
) => {
  const dealtCards = sortCards([
    ...player.hand,
    ...player.tableCards.flatMap(({ faceUpCard }) =>
      faceUpCard ? [faceUpCard] : [],
    ),
  ]);
  const arrangedCards = sortCards([...hand, ...faceUpCards]);
  return (
    dealtCards.length === arrangedCards.length &&
    dealtCards.every((card, index) =>
      isSameCard(card, arrangedCards[index] ?? null),
    )
  );
};

/** Locks in the player's swaps, made on their own screen, as one arrangement. */
export const confirmSwap = async (
  code: GameCode,
  userId: UserId,
  arrangement: CardArrangement,
) =>
  withLock('shithead', code, async () => {
    const state = await getShitheadState({ code });
    if (!state) throw new Error('Game not found');
    if (state.gameStage !== GameStage.SWAPPING) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Cards can only be swapped before the first turn',
      });
    }

    const player = state.players.find(({ id }) => id === userId);
    if (!player) throw new Error('Player not found');
    if (player.isSwapConfirmed) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Your cards are already locked in',
      });
    }
    if (!isSameCards(player, arrangement)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: "Those aren't the cards you were dealt",
      });
    }

    const players = state.players.map((statePlayer) =>
      statePlayer.id === userId
        ? {
            ...statePlayer,
            hand: arrangement.hand,
            tableCards: statePlayer.tableCards.map((slot, slotIndex) => ({
              ...slot,
              faceUpCard: arrangement.faceUpCards[slotIndex] ?? null,
            })),
            isSwapConfirmed: true,
          }
        : statePlayer,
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
          lastEvent: null,
        }
      : { ...state, players };

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
