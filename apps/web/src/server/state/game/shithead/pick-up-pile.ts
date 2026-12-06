import { shitheadDiscard } from '~/server/data/discard';
import { getShitheadState, setShitheadState } from '~/server/data/shithead';
import { publishShitheadState } from '~/server/events/shithead';
import { withLock } from '~/server/state/lib/locks';
import type { UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import { hasValidPlay } from '~/utils/shithead/validation';
import { rejectMove } from './lib/reject-move';
import { endTurn, getPlayerPlaySource, getTurn } from './lib/turn';

export const pickUpPile = async (code: GameCode, userId: UserId) =>
  withLock('shithead', code, async () => {
    const { state, player } = getTurn(await getShitheadState({ code }), userId);

    // Table cards that can't be played are picked up through playCards
    if (getPlayerPlaySource(player) !== 'hand')
      throw rejectMove('Choose a card from the table to play');

    const discardCards = await shitheadDiscard.getDiscardCards(code);
    if (hasValidPlay(player.hand, discardCards))
      throw rejectMove('You have a card that can go on the pile');

    await shitheadDiscard.drainDiscard(code);

    const newState = endTurn(
      {
        ...state,
        players: state.players.map((statePlayer) =>
          statePlayer.id === userId
            ? { ...statePlayer, hand: [...statePlayer.hand, ...discardCards] }
            : statePlayer,
        ),
      },
      { isPlayingAgain: false },
    );

    await setShitheadState({ code }, newState);
    await publishShitheadState(code, newState);
  });
