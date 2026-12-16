import { PLAYING_CARD_PROPORTIONS } from '~/components/ui/playing-card';
import type { StandardPlayingCard } from '~/types/cards';
import type { TableCardSlot } from '~/types/games/shithead';
import { cardAriaLabel } from '~/utils/cards';
import { cn } from '~/utils/cn';
import { ShitheadPlayingCard } from '../shithead-playing-card';

type TableCardsProps = {
  className?: string | undefined;
  isAnimated?: boolean | undefined;
  slots: TableCardSlot[];
  selectableSlotIndexes?: number[] | undefined;
  selectedSlotIndexes?: number[] | undefined;
  /** Its face-up card moves up and fades out, as it goes to the hand */
  leavingSlotIndex?: number | null | undefined;
  /** Makes the top card of each selectable slot a button */
  onSlotClick?: ((slotIndex: number) => void) | undefined;
};

function describeTableCards(slots: TableCardSlot[]) {
  const faceUpLabels = slots.flatMap((slot) =>
    slot.faceUpCard ? [cardAriaLabel(slot.faceUpCard)] : [],
  );
  const faceDownCount = slots.filter((slot) => slot.hasFaceDownCard).length;

  if (faceUpLabels.length === 0 && faceDownCount === 0) return null;

  const faceUpDescription =
    faceUpLabels.length > 0
      ? `Face up: ${faceUpLabels.join(', ')}.`
      : 'No face-up cards.';
  return `${faceUpDescription} ${faceDownCount} face down.`;
}

/** A player's face-down cards, each with its face-up card on top. */
export function TableCards({
  className,
  isAnimated = true,
  slots,
  selectableSlotIndexes = [],
  selectedSlotIndexes = [],
  leavingSlotIndex = null,
  onSlotClick,
}: TableCardsProps) {
  const description = describeTableCards(slots);

  return (
    <div className={cn('text-xs sm:text-base', className)}>
      <div className='flex gap-0.5 sm:gap-1'>
        {slots.map((slot, slotIndex) => {
          const topCard = {
            isSelectable:
              onSlotClick !== undefined &&
              selectableSlotIndexes.includes(slotIndex),
            isSelected: selectedSlotIndexes.includes(slotIndex),
            onClick: () => onSlotClick?.(slotIndex),
          };

          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: slots keep their position on the table
            <div key={slotIndex} className='relative pr-[0.6em] pb-[0.75em]'>
              {slot.hasFaceDownCard ? (
                <TableCard
                  card={null}
                  ariaLabel={`Face-down card ${slotIndex + 1}`}
                  {...(slot.faceUpCard ? {} : topCard)}
                />
              ) : (
                <div className={PLAYING_CARD_PROPORTIONS} />
              )}
              {slot.faceUpCard && (
                <TableCard
                  // A new card fades in, as in the hand, rather than the old one transitioning back
                  key={`${slot.faceUpCard.suit}-${slot.faceUpCard.rank}`}
                  card={slot.faceUpCard}
                  className={cn(
                    'absolute top-[0.75em] left-[0.6em]',
                    isAnimated &&
                      'motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:starting:-translate-y-[1em] motion-safe:starting:opacity-0',
                    slotIndex === leavingSlotIndex &&
                      '-translate-y-[1em] opacity-0',
                  )}
                  {...topCard}
                />
              )}
            </div>
          );
        })}
      </div>
      {description && <span className='sr-only'>{description}</span>}
    </div>
  );
}

function TableCard({
  className,
  card,
  ariaLabel,
  isSelectable = false,
  isSelected = false,
  onClick,
}: {
  className?: string;
  card: StandardPlayingCard | null;
  ariaLabel?: string;
  isSelectable?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}) {
  // The same wrapper either way, so a card becoming choosable or not doesn't
  // remount it and replay its entrance. The description above reads out the
  // cards that can't be chosen
  return (
    <div aria-hidden={isSelectable ? undefined : 'true'} className={className}>
      {isSelectable ? (
        <ShitheadPlayingCard
          card={card}
          border
          // A button sits on the text baseline, leaving a gap below
          className='block'
          ariaLabel={ariaLabel}
          isPressed={isSelected}
          onClick={onClick}
        />
      ) : (
        <ShitheadPlayingCard card={card} border />
      )}
    </div>
  );
}
