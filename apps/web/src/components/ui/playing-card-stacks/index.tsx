import type { CSSProperties, ReactElement, ReactNode } from 'react';
import {
  PLAYING_CARD_MIN_PROPORTIONS,
  PlayingCard,
} from '~/components/ui/playing-card';
import type { PlayingCardValue } from '~/types/cards';
import { cn } from '~/utils/cn';
import { type PlayerColor, playerColorHighlight } from '~/utils/player-color';

const highlightStyle = (
  actionColor: PlayerColor | undefined,
): (CSSProperties & Record<'--color-highlight', string>) | undefined =>
  actionColor
    ? { '--color-highlight': playerColorHighlight(actionColor) }
    : undefined;

type PlayingCardDeckProps = {
  className?: string;
  /** Marks the deck as the player's next move: it pulses in this colour */
  actionColor?: PlayerColor | undefined;
  onClick?: (() => void) | undefined;
  drawnCardDisplay?: PlayingCardValue | null | undefined;
  onDrawnCardClick?: () => void;
  drawnCardClassName?: string;
  ariaLabel?: string;
  topCardHighlighted?: boolean | undefined;
  isEmpty?: boolean;
};

export function PlayingCardDeck({
  className,
  actionColor,
  onClick,
  drawnCardDisplay,
  onDrawnCardClick,
  drawnCardClassName,
  ariaLabel,
  topCardHighlighted,
  isEmpty = false,
}: PlayingCardDeckProps) {
  const showDrawnCard = drawnCardDisplay !== undefined;

  if (isEmpty) {
    return (
      // Keeps the full deck's footprint, so the table doesn't shift as it empties
      <div className={cn('relative w-fit pt-[0.56em] pr-[0.44em]', className)}>
        <div
          role='img'
          aria-label={ariaLabel}
          className='w-[3.75em] h-[5.25em] rounded-[0.22em] border-[0.056em] border-dashed border-white/60'
        />
      </div>
    );
  }

  return (
    <div
      style={highlightStyle(actionColor)}
      className={cn('relative w-fit pt-[0.56em] pr-[0.44em]', className)}
    >
      {actionColor && (
        // Behind the cards and outside the layout, so the deck doesn't move when it's highlighted
        <div className='absolute -inset-1.5 rounded-lg border-2 border-(--color-highlight) bg-black/20 motion-safe:animate-pulse-bg' />
      )}
      <div className='w-fit relative'>
        <div className='w-[3.75em] h-[5.25em] absolute inset-0 translate-x-[0.32em] -translate-y-[0.44em] rounded-[0.22em] border-[0.056em] border-border/50 bg-white' />
        <div className='w-[3.75em] h-[5.25em] absolute inset-0 translate-x-[0.24em] -translate-y-[0.33em] rounded-[0.22em] border-[0.056em] border-border/50 bg-white' />
        <div className='w-[3.75em] h-[5.25em] absolute inset-0 translate-x-[0.16em] -translate-y-[0.22em] rounded-[0.22em] border-[0.056em] border-border/50 bg-white' />
        <div className='w-[3.75em] h-[5.25em] absolute inset-0 translate-x-[0.08em] -translate-y-[0.11em] rounded-[0.22em] border-[0.056em] border-border/50 bg-white' />
        <div className='w-[3.75em] h-[5.25em] relative'>
          <PlayingCard
            card={null}
            cardClassName='border-[0.056em] border-border/50'
            border
            onClick={showDrawnCard ? undefined : onClick}
            ariaLabel={ariaLabel}
            isHighlighted={topCardHighlighted}
          />
          {showDrawnCard && (
            <div className={cn('absolute inset-0', drawnCardClassName)}>
              <PlayingCard
                card={drawnCardDisplay}
                cardClassName='border-[0.056em] border-border/50'
                border
                onClick={onDrawnCardClick}
                isHighlighted={topCardHighlighted}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type PlayingCardStack = {
  className?: string;
  children?:
    | ReactElement<typeof PlayingCard>
    | ReactElement<typeof PlayingCard>[]
    | false;
};

export function PlayingCardStack({ className, children }: PlayingCardStack) {
  return (
    <div className={className}>
      <div
        className={cn(
          PLAYING_CARD_MIN_PROPORTIONS,
          'flex *:shrink-0 *:not-first:-ml-[2.15em]',
        )}
      >
        {children}
      </div>
    </div>
  );
}

type PlayingCardDiscardPile = {
  className?: string;
  /** Marks the pile as the player's next move: it pulses in this colour */
  actionColor?: PlayerColor | undefined;
  /** Makes the whole pile a button */
  onClick?: (() => void) | undefined;
  /** The button's label, which replaces what the children say */
  buttonAriaLabel?: string | undefined;
  children?: ReactNode;
};

/**
 * Pass the top card, or a `PlayingCardStack` to show several, as children
 */
export function PlayingCardDiscardPile({
  className,
  actionColor,
  onClick,
  buttonAriaLabel,
  children,
}: PlayingCardDiscardPile) {
  return (
    <section
      aria-label='Discard pile'
      style={highlightStyle(actionColor)}
      className={cn(
        'border-[0.056em] rounded-[0.22em] bg-white/20 border-white w-fit',
        !onClick && 'p-2',
        actionColor && 'motion-safe:animate-pulse-bg',
        className,
      )}
    >
      {onClick ? (
        <button
          type='button'
          aria-label={buttonAriaLabel}
          onClick={onClick}
          className='block w-full cursor-pointer rounded-[0.22em] p-2 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2'
        >
          <div className={PLAYING_CARD_MIN_PROPORTIONS}>{children}</div>
        </button>
      ) : (
        <div className={PLAYING_CARD_MIN_PROPORTIONS}>{children}</div>
      )}
    </section>
  );
}
