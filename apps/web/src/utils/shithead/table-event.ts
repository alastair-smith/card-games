import { RANK_DISPLAY, RANK_FULL_NAME, Rank } from '~/types/cards';
import type { PlayerName } from '~/types/entities';
import type { Burn, TableEvent } from '~/types/games/shithead';
import { cardAriaLabel } from '~/utils/cards';

const COUNT_WORDS = ['two', 'three', 'four'];

const describeBurnedCards = ({ rank, cardCount }: Burn) => {
  const name = rank > Rank.TEN ? RANK_FULL_NAME[rank] : RANK_DISPLAY[rank];
  if (cardCount === 1)
    return `${rank === Rank.EIGHT || rank === Rank.ACE ? 'an' : 'a'} ${name}`;
  return `${COUNT_WORDS[cardCount - 2]} ${name}s`;
};

/**
 * Such as "Alice burns the discard pile with a 10", or "You turned over the
 * Four of Clubs and picked up the discard pile".
 */
export function describeTableEvent(
  event: TableEvent,
  player: { name: PlayerName; isUser: boolean },
): string {
  switch (event.type) {
    case 'burn':
      return player.isUser
        ? `You burn the discard pile with ${describeBurnedCards(event)}`
        : `${player.name} burns the discard pile with ${describeBurnedCards(event)}`;
    case 'faceDownPickUp':
      return player.isUser
        ? `You turned over the ${cardAriaLabel(event.card)} and picked up the discard pile`
        : `${player.name} turned over the ${cardAriaLabel(event.card)} and picked up the discard pile`;
  }
}
