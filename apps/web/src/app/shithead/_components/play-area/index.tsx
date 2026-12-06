import type { CSSProperties, ReactNode } from 'react';
import { Button } from '~/components/ui/button';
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
  onDiscardPileClick?: (() => void) | undefined;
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

  const discardStack = (
    <PlayingCardStack>
      {[...visibleDiscardCards].reverse().map((card) => (
        <PlayingCard key={`${card.suit}-${card.rank}`} card={card} border />
      ))}
    </PlayingCardStack>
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
          onClick={isDeckDrawable ? onDeckClick : undefined}
        />
      </MoveHighlight>
      <MoveHighlight isHighlighted={tableMove === 'pickUp'}>
        <PlayingCardDiscardPile
          // Room for 7 cards
          className='min-w-[calc(3.75em+6*1.6em+0.112em+1rem)]'
        >
          {isPileTakeable ? (
            <Button
              variant='raw'
              size='fit'
              aria-label='Pick up the discard pile'
              onClick={onDiscardPileClick}
            >
              <span aria-hidden='true'>{discardStack}</span>
            </Button>
          ) : (
            <div aria-hidden='true'>{discardStack}</div>
          )}
          <span className='sr-only'>
            {describeDiscardPile(discardSize, visibleDiscardCards)}
          </span>
        </PlayingCardDiscardPile>
      </MoveHighlight>
      <PileCount count={deckSize} />
      <PileCount count={discardSize} />
    </div>
  );
}
