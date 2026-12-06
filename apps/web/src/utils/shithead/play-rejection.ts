import type { StandardPlayingCard } from '~/types/cards';
import type { HandPlay } from '~/types/games/shithead';
import { describePlayableCards, hasValidPlay, isValidPlay } from './validation';

/**
 * Why the server would refuse a play, so the player hears it without a round
 * trip. Takes the visible discard cards top-first, which always include the
 * rank to beat. Face-down cards are played blind, so they're never refused.
 */
export function getPlayRejection({
  play,
  faceUpCards,
  visibleDiscardCards,
}: {
  play: HandPlay;
  faceUpCards: StandardPlayingCard[];
  visibleDiscardCards: StandardPlayingCard[];
}): string | null {
  if (play.source === 'faceDown') return null;

  const { cards } = play;
  if (!cards.every(({ rank }) => rank === cards[0]?.rank))
    return 'Cards played together must be the same rank';

  if (isValidPlay(cards, visibleDiscardCards)) return null;

  if (play.source === 'hand') return describePlayableCards(visibleDiscardCards);

  // A face-up card that can't go on the pile is picked up, unless another could
  return hasValidPlay(faceUpCards, visibleDiscardCards)
    ? 'Play a face-up card that can go on the pile'
    : null;
}
