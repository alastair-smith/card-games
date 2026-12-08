import { TRPCError } from '@trpc/server';
import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { HAND_SIZE, TurnStep } from '~/types/games/shithead';
import { endTurn, getTurn, withPlayer } from './lib/turn';

/** Draws back up to a full hand after playing, taking whatever is left in the deck. */
export const drawCards = async (code: GameCode, userId: UserId) =>
  withLock('shithead', code, async () => {
    const { state, player } = getTurn(await getShitheadState({ code }), userId);

    if (state.turnStep !== TurnStep.DRAW) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Play before drawing from the deck',
      });
    }

    const drawnCards = await shitheadDeck.drawCards(
      code,
      HAND_SIZE - player.hand.length,
      { errorOnNoCards: false },
    );

    // Only a burn leaves the pile empty after a play, and the player who
    // burnt it goes again
    const isPlayingAgain = (await shitheadDiscard.getDiscardSize(code)) === 0;

    const newState = endTurn(
      withPlayer(state, { ...player, hand: [...player.hand, ...drawnCards] }),
      { isPlayingAgain },
    );

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
