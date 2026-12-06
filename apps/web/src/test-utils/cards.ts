import { type Rank, type StandardPlayingCard, Suit } from '~/types/cards';

export const buildCard = (
  rank: Rank,
  suit: Suit = Suit.HEARTS,
): StandardPlayingCard => ({ suit, rank });
