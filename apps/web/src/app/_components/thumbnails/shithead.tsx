import { PlayingCard } from '~/components/ui/playing-card';
import { Rank, Suit } from '~/types/cards';

export function ShitheadThumbnail() {
  return (
    <div
      role='img'
      aria-label='Three face-down cards, with an ace of spades on the first and a ten of hearts on the last'
      className='flex gap-2.5 pr-[0.25em] text-lg select-none cursor-default'
    >
      <div className='relative pt-[0.75em]'>
        <PlayingCard card={null} />
        <PlayingCard
          card={{ rank: Rank.ACE, suit: Suit.SPADES }}
          className='absolute top-0 left-[0.25em]'
          design='default'
        />
      </div>
      <div className='pt-[0.75em]'>
        <PlayingCard card={null} />
      </div>
      <div className='relative pt-[0.75em]'>
        <PlayingCard card={null} />
        <PlayingCard
          card={{ rank: Rank.TEN, suit: Suit.HEARTS }}
          className='absolute top-0 left-[0.25em]'
          design='default'
        />
      </div>
    </div>
  );
}
