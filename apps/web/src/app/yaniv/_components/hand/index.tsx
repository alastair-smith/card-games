import type { CSSProperties } from 'react';
import { ToggleVisibilityButton } from '~/components/toggle-visibility-button';
import { PlayingCard } from '~/components/ui/playing-card';
import type { YanivPlayingCard } from '~/types/games/yaniv';
import { cn } from '~/utils/cn';
import { type PlayerColor, playerColorHighlight } from '~/utils/player-color';
import { sortYanivHand } from '~/utils/yaniv/sort';
import { HandSummary } from '../hand-summary';

type HandCard = YanivPlayingCard & { selected?: boolean; hidden?: boolean };

type HandProps = {
  className?: string;
  color: PlayerColor;
  cards: HandCard[];
  handTotal: number;
  isFiftyScoreHalved: boolean;
  totalScore: number;
  isActive: boolean;
  isHandHidden: boolean;
  onCardClick?: ((card: HandCard) => void) | undefined;
  onVisibilityToggle: () => void;
};

/**
 * Your cards and where you stand. Smaller screens show it in its own tab,
 * which keeps it private; larger screens show it under the table, with a
 * button to turn the cards face down.
 */
export function Hand({
  className,
  color,
  cards,
  handTotal,
  isFiftyScoreHalved,
  totalScore,
  isActive,
  isHandHidden,
  onCardClick,
  onVisibilityToggle,
}: HandProps) {
  const sortedCards = sortYanivHand(cards.filter((card) => !card.hidden));

  return (
    <div
      style={
        { '--color-highlight': playerColorHighlight(color) } as CSSProperties
      }
      className={cn(
        'flex flex-col gap-2 rounded-lg border-2 border-white/30 bg-black/20 p-2',
        isActive && 'animate-pulse-bg',
        className,
      )}
    >
      <div className='flex items-center justify-between gap-2'>
        <HandSummary
          className='flex-1'
          handTotal={handTotal}
          isHandTotalHidden={isHandHidden}
          totalScore={totalScore}
          isFiftyScoreHalved={isFiftyScoreHalved}
        />
        <ToggleVisibilityButton
          className='hidden lg:flex'
          isHandHidden={isHandHidden}
          onClick={onVisibilityToggle}
        />
      </div>
      <ol
        aria-label='Your hand'
        // Placeholder space for the hand when there are no cards
        className='m-0 flex min-h-[5.65em] list-none flex-wrap justify-center gap-1 p-0 pt-[0.4em] text-base min-[360px]:gap-2 min-[360px]:text-lg md:text-2xl'
      >
        {sortedCards.map((card) => (
          <li key={`${card.suit}-${card.rank}`} className='flex'>
            <PlayingCard
              card={isHandHidden ? null : card}
              isPressed={!isHandHidden && card.selected === true}
              onClick={
                onCardClick && !isHandHidden
                  ? () => onCardClick(card)
                  : undefined
              }
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
