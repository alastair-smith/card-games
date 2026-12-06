import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  type CardSwap,
  GameStage,
  type SwappingState,
} from '~/types/games/shithead';
import { isSameCard } from '~/utils/cards';

export const swapCards = async (
  code: GameCode,
  userId: UserId,
  { handCard, faceUpCard }: CardSwap,
) =>
  withLock('shithead', code, async () => {
    const state = await getShitheadState({ code });
    if (!state) throw new Error('Game not found');
    if (state.gameStage !== GameStage.SWAPPING)
      throw new Error('Cards can only be swapped before the first turn');

    const player = state.players.find(({ id }) => id === userId);
    if (!player) throw new Error('Player not found');
    if (player.isSwapConfirmed)
      throw new Error('Your cards are already locked in');

    const handIndex = player.hand.findIndex((card) =>
      isSameCard(card, handCard),
    );
    const slotIndex = player.tableCards.findIndex((slot) =>
      isSameCard(slot.faceUpCard, faceUpCard),
    );
    if (handIndex === -1) throw new Error('Card not in hand');
    if (slotIndex === -1) throw new Error('Card not face up');

    const newState: SwappingState = {
      ...state,
      players: state.players.map((statePlayer) =>
        statePlayer.id === userId
          ? {
              ...statePlayer,
              hand: statePlayer.hand.map((card, index) =>
                index === handIndex ? faceUpCard : card,
              ),
              tableCards: statePlayer.tableCards.map((slot, index) =>
                index === slotIndex ? { ...slot, faceUpCard: handCard } : slot,
              ),
            }
          : statePlayer,
      ),
    };

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
