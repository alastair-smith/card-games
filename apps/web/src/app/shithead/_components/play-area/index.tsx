import { useState } from 'react';
import { PlayingCard } from '~/components/ui/playing-card';
import {
  PlayingCardDeck,
  PlayingCardDiscardPile,
  PlayingCardStack,
} from '~/components/ui/playing-card-stacks';
import type { StandardPlayingCard } from '~/types/cards';
import { cardAriaLabel } from '~/utils/cards';
import { cn } from '~/utils/cn';
import type { PlayerColor } from '~/utils/player-color';
import type { DrawLocation } from '~/utils/shithead/draw-location';

type PlayAreaProps = {
  className?: string;
  color: PlayerColor;
  deckSize: number;
  discardSize: number;
  /** Top-first */
  visibleDiscardCards: StandardPlayingCard[];
  drawLocation: DrawLocation | null;
  /** Rejects if the server refuses the draw */
  onDeckClick?: (() => Promise<unknown>) | undefined;
  /** Rejects if the server refuses the pick-up */
  onDiscardPileClick?: (() => Promise<unknown>) | undefined;
};

const describeCardCount = (count: number) =>
  `${count} ${count === 1 ? 'card' : 'cards'}`;

function describeDiscardPile(
  discardSize: number,
  visibleDiscardCards: StandardPlayingCard[],
) {
  if (discardSize === 0) return 'Empty';
  return `${describeCardCount(discardSize)}, ${visibleDiscardCards.map(cardAriaLabel).join(', on ')}`;
}

function PileCount({ count }: { count: number }) {
  return (
    // The deck and pile already say their counts to screen readers
    <span
      aria-hidden='true'
      className='justify-self-start text-xs font-bold text-white/70'
    >
      {count}
    </span>
  );
}

/**
 * The deck beside the discard pile, which shows enough cards to see what to
 * beat. The deck is highlighted when the player's move is to draw, and the
 * pile when it's to pick up.
 */
export function PlayArea({
  className,
  color,
  deckSize,
  discardSize,
  visibleDiscardCards,
  drawLocation,
  onDeckClick,
  onDiscardPileClick,
}: PlayAreaProps) {
  const isDeckEmpty = deckSize === 0;

  // The deck and pile sizes when drawn from or picked up, so they can't be
  // clicked again, and the cards stay gone, until the server's update changes them
  const [drawnFromDeckSize, setDrawnFromDeckSize] = useState<number | null>(
    null,
  );
  if (drawnFromDeckSize !== null && deckSize !== drawnFromDeckSize) {
    setDrawnFromDeckSize(null);
  }
  const isDrawing = drawnFromDeckSize !== null;

  const [pickedUpDiscardSize, setPickedUpDiscardSize] = useState<number | null>(
    null,
  );
  if (pickedUpDiscardSize !== null && discardSize !== pickedUpDiscardSize) {
    setPickedUpDiscardSize(null);
  }
  const isPickingUp = pickedUpDiscardSize !== null;

  const isDeckDrawable =
    drawLocation === 'deck' && !isDeckEmpty && onDeckClick && !isDrawing;
  const isPileTakeable =
    drawLocation === 'discardPile' &&
    discardSize > 0 &&
    onDiscardPileClick &&
    !isPickingUp;

  // Each undoes its move if the server refuses it
  const handleDeckClick = () => {
    setDrawnFromDeckSize(deckSize);
    onDeckClick?.().catch(() => setDrawnFromDeckSize(null));
  };

  const handleDiscardPileClick = () => {
    setPickedUpDiscardSize(discardSize);
    onDiscardPileClick?.().catch(() => setPickedUpDiscardSize(null));
  };

  const discardStack = (
    <div
      className={cn(
        'motion-safe:transition-[translate,opacity] motion-safe:duration-300',
        isPickingUp && 'translate-y-[1em] opacity-0',
      )}
    >
      <PlayingCardStack>
        {[...visibleDiscardCards].reverse().map((card) => (
          <PlayingCard key={`${card.suit}-${card.rank}`} card={card} border />
        ))}
      </PlayingCardStack>
    </div>
  );

  return (
    <div
      className={cn(
        // Room for the deck's highlight, which sits outside the deck
        'grid w-fit grid-cols-[auto_auto] items-center gap-x-4 gap-y-2.5 p-2.5',
        className,
      )}
    >
      <PlayingCardDeck
        isEmpty={isDeckEmpty}
        actionColor={drawLocation === 'deck' ? color : undefined}
        ariaLabel={
          isDeckEmpty
            ? 'Deck, empty'
            : isDeckDrawable
              ? `Draw from the deck, ${deckSize} cards left`
              : `Deck, ${deckSize} cards`
        }
        onClick={isDeckDrawable ? handleDeckClick : undefined}
        // A face-down card that moves down and fades out from the top
        drawnCardDisplay={isDrawing ? null : undefined}
        drawnCardClassName='translate-y-[1em] opacity-0 motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:starting:translate-y-0 motion-safe:starting:opacity-100'
      />
      <PlayingCardDiscardPile
        // Room for 7 cards
        className='min-w-[calc(3.75em+6*1.6em+0.112em+1rem)]'
        actionColor={drawLocation === 'discardPile' ? color : undefined}
        onClick={isPileTakeable ? handleDiscardPileClick : undefined}
        buttonAriaLabel={`Pick up the discard pile, ${describeDiscardPile(discardSize, visibleDiscardCards)}`}
      >
        <div aria-hidden='true'>{discardStack}</div>
        <span className='sr-only'>
          {describeDiscardPile(discardSize, visibleDiscardCards)}
        </span>
      </PlayingCardDiscardPile>
      <PileCount count={deckSize} />
      <PileCount count={discardSize} />
    </div>
  );
}
