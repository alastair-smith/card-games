import type { StandardPlayingCard } from '~/types/cards';
import { isSameCard } from '~/utils/cards';
import { cn } from '~/utils/cn';
import { sortShitheadHand } from '~/utils/shithead/sort';
import { ShitheadPlayingCard } from '../shithead-playing-card';

type HandCardsProps = {
  className?: string | undefined;
  cards: StandardPlayingCard[];
  selectedCards?: StandardPlayingCard[] | undefined;
  /** Moves down and fades out, as it goes to the table */
  leavingCard?: StandardPlayingCard | null | undefined;
  isSorted?: boolean | undefined;
  isHidden?: boolean | undefined;
  /** Without it, the cards are only shown */
  onCardClick?: ((card: StandardPlayingCard) => void) | undefined;
};

export function HandCards({
  className,
  cards,
  selectedCards = [],
  leavingCard = null,
  isSorted = true,
  isHidden = false,
  onCardClick,
}: HandCardsProps) {
  return (
    <ol
      aria-label='Your hand'
      className={cn(
        'm-0 flex list-none flex-wrap justify-center gap-1 p-0 text-base min-[360px]:gap-2 min-[360px]:text-lg md:text-2xl',
        className,
      )}
    >
      {(isSorted ? sortShitheadHand(cards) : cards).map((card) => (
        <li
          key={`${card.suit}-${card.rank}`}
          className={cn(
            'flex motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:starting:translate-y-[1em] motion-safe:starting:opacity-0',
            isSameCard(leavingCard, card) && 'translate-y-[1em] opacity-0',
          )}
        >
          <ShitheadPlayingCard
            card={isHidden ? null : card}
            border
            isPressed={
              !isHidden &&
              selectedCards.some((selected) => isSameCard(selected, card))
            }
            onClick={
              onCardClick && !isHidden ? () => onCardClick(card) : undefined
            }
          />
        </li>
      ))}
    </ol>
  );
}
