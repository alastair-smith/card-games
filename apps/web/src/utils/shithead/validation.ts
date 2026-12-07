import {
  RANK_DISPLAY,
  RANK_FULL_NAME,
  Rank,
  type StandardPlayingCard,
} from '~/types/cards';

const RANKS_PLAYABLE_ON_ANY_CARD: Rank[] = [Rank.TWO, Rank.FIVE, Rank.TEN];

export const BURN_RUN_LENGTH = 4;

/** Takes the pile top-first. 5s are invisible, so it's the first card under them, or `null` when there's nothing to beat. */
export function getRankToBeat(
  discardCards: StandardPlayingCard[],
): Rank | null {
  return discardCards.find(({ rank }) => rank !== Rank.FIVE)?.rank ?? null;
}

/** Takes the pile top-first. */
export function canPlayRank(
  rank: Rank,
  discardCards: StandardPlayingCard[],
): boolean {
  if (RANKS_PLAYABLE_ON_ANY_CARD.includes(rank)) return true;

  const rankToBeat = getRankToBeat(discardCards);
  if (rankToBeat === null) return true;
  if (rankToBeat === Rank.SEVEN) return rank <= Rank.SEVEN;
  return rank >= rankToBeat;
}

const describeRank = (rank: Rank) => {
  const name = rank > Rank.TEN ? RANK_FULL_NAME[rank] : RANK_DISPLAY[rank];
  return `${rank === Rank.EIGHT || rank === Rank.ACE ? 'an' : 'a'} ${name}`;
};

/** Takes the pile top-first. Says which cards can go on it, such as "Play a King or higher, or a non-7 magic card". */
export function describePlayableCards(
  discardCards: StandardPlayingCard[],
): string {
  const rankToBeat = getRankToBeat(discardCards);
  if (rankToBeat === null) return 'Play any card';
  if (rankToBeat === Rank.SEVEN)
    return `Play ${describeRank(Rank.SEVEN)} or lower, or any magic card`;
  return `Play ${describeRank(rankToBeat)} or higher, or a non-7 magic card`;
}

/** Takes the pile top-first. A play is one or more cards of the same rank. */
export function isValidPlay(
  cards: StandardPlayingCard[],
  discardCards: StandardPlayingCard[],
): boolean {
  const [firstCard] = cards;
  if (!firstCard) return false;
  if (!cards.every(({ rank }) => rank === firstCard.rank)) return false;
  return canPlayRank(firstCard.rank, discardCards);
}

/** Takes the pile top-first. */
export function hasValidPlay(
  cards: StandardPlayingCard[],
  discardCards: StandardPlayingCard[],
): boolean {
  return cards.some(({ rank }) => canPlayRank(rank, discardCards));
}

/** Takes the pile top-first, including the cards just played. */
export function isBurn(discardCards: StandardPlayingCard[]): boolean {
  const [topCard] = discardCards;
  if (!topCard) return false;
  if (topCard.rank === Rank.TEN) return true;

  let runLength = 0;
  for (const card of discardCards) {
    if (card.rank === topCard.rank) {
      runLength++;
    } else if (card.rank !== Rank.FIVE) {
      // 5s don't break a run of another rank
      break;
    }
  }
  return runLength >= BURN_RUN_LENGTH;
}
