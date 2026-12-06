import { type CSSProperties, type ReactNode, useState } from 'react';
import { PlayingCard } from '~/components/ui/playing-card';
import {
  PlayingCardDeck,
  PlayingCardDiscardPile,
  PlayingCardStack,
} from '~/components/ui/playing-card-stacks';
import type { StandardPlayingCard } from '~/types/cards';
import { cardAriaLabel } from '~/utils/cards';
import { cn } from '~/utils/cn';
import { type PlayerColor, playerColorHighlight } from '~/utils/player-color';
import type { TableMove } from '~/utils/shithead/table-move';

type PlayAreaProps = {
  className?: string;
  color: PlayerColor;
  deckSize: number;
  discardSize: number;
  /** Top-first */
  visibleDiscardCards: StandardPlayingCard[];
  tableMove: TableMove | null;
  onDeckClick?: (() => void) | undefined;
  /** Settles once the server has picked up the pile, or rejects if it refuses */
  onDiscardPileClick?: (() => Promise<unknown>) | undefined;
};

// Matches the cards' duration-300
const CARD_LEAVING_MS = 300;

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

function MoveHighlight({
  isHighlighted,
  children,
}: {
  isHighlighted: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border-2 border-transparent p-1',
        isHighlighted &&
          'border-(--color-highlight) bg-black/20 motion-safe:animate-pulse-bg',
      )}
    >
      {children}
    </div>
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
  tableMove,
  onDeckClick,
  onDiscardPileClick,
}: PlayAreaProps) {
  const isDeckEmpty = deckSize === 0;
  const isDeckDrawable = tableMove === 'draw' && !isDeckEmpty && onDeckClick;
  const isPileTakeable =
    tableMove === 'pickUp' && discardSize > 0 && onDiscardPileClick;
  const style: CSSProperties & Record<'--color-highlight', string> = {
    '--color-highlight': playerColorHighlight(color),
  };

  const [isDrawing, setIsDrawing] = useState(false);
  // The pile's size when picked up, so its cards stay gone until it changes
  const [pickedUpDiscardSize, setPickedUpDiscardSize] = useState<number | null>(
    null,
  );
  if (pickedUpDiscardSize !== null && discardSize !== pickedUpDiscardSize) {
    setPickedUpDiscardSize(null);
  }
  const isPickingUp = pickedUpDiscardSize !== null;

  const isMotionAllowed = () =>
    matchMedia('(prefers-reduced-motion: no-preference)').matches;

  // The move is sent straight away, while the cards animate away
  const handleDeckClick = () => {
    if (isMotionAllowed()) {
      setIsDrawing(true);
      setTimeout(() => setIsDrawing(false), CARD_LEAVING_MS);
    }
    onDeckClick?.();
  };

  const handleDiscardPileClick = () => {
    if (isMotionAllowed()) setPickedUpDiscardSize(discardSize);
    // Puts the cards back if the server refuses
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
      style={style}
      className={cn(
        'grid w-fit grid-cols-[auto_auto] items-center gap-x-1 gap-y-1 p-1',
        className,
      )}
    >
      <MoveHighlight isHighlighted={tableMove === 'draw'}>
        <PlayingCardDeck
          isEmpty={isDeckEmpty}
          ariaLabel={
            isDeckEmpty
              ? 'Deck, empty'
              : isDeckDrawable
                ? `Draw from the deck, ${deckSize} cards`
                : `Deck, ${deckSize} cards`
          }
          onClick={isDeckDrawable ? handleDeckClick : undefined}
          // A face-down card that moves down and fades out from the top
          drawnCardDisplay={isDrawing ? null : undefined}
          drawnCardClassName='translate-y-[1em] opacity-0 transition-[translate,opacity] duration-300 starting:translate-y-0 starting:opacity-100'
        />
      </MoveHighlight>
      <PlayingCardDiscardPile
        // Room for 7 cards
        className='min-w-[calc(3.75em+6*1.6em+0.112em+1rem)]'
        actionColor={tableMove === 'pickUp' ? color : undefined}
        onClick={
          isPileTakeable && !isPickingUp ? handleDiscardPileClick : undefined
        }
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
