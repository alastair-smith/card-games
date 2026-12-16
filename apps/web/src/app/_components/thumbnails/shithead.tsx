import { TableCards } from '~/app/shithead/_components/table-cards';
import { Rank, Suit } from '~/types/cards';

export function ShitheadThumbnail() {
  return (
    <div
      role='img'
      aria-label='Three face-down cards, with an ace of spades on the first and a ten of hearts on the last'
      className='select-none cursor-default'
    >
      <TableCards
        className='text-base'
        isAnimated={false}
        slots={[
          {
            hasFaceDownCard: true,
            faceUpCard: { rank: Rank.ACE, suit: Suit.SPADES },
          },
          { hasFaceDownCard: true, faceUpCard: null },
          {
            hasFaceDownCard: true,
            faceUpCard: { rank: Rank.TEN, suit: Suit.HEARTS },
          },
        ]}
      />
    </div>
  );
}
