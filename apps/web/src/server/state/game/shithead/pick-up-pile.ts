import { TRPCError } from '@trpc/server';
import { shitheadDiscard } from '~/server/data/discard';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { TurnStep } from '~/types/games/shithead';
import { hasValidPlay } from '~/utils/shithead/validation';
import { endTurn, getPlayerPlaySource, getTurn, withPlayer } from './lib/turn';

export const pickUpPile = async (code: GameCode, userId: UserId) =>
  withLock('shithead', code, async () => {
    const { state, player } = getTurn(await getShitheadState({ code }), userId);

    if (state.turnStep !== TurnStep.PLAY) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Draw from the deck first',
      });
    }

    // Table cards that can't be played are picked up through playCards
    if (getPlayerPlaySource(player) !== 'hand') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Choose a card from the table to play',
      });
    }

    const discardCards = await shitheadDiscard.getDiscardCards(code);
    if (hasValidPlay(player.hand, discardCards)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'You have a card that can go on the pile',
      });
    }

    await shitheadDiscard.drainDiscard(code);

    const newState = endTurn(
      withPlayer(state, {
        ...player,
        hand: [...player.hand, ...discardCards],
      }),
      { isPlayingAgain: false },
    );

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
