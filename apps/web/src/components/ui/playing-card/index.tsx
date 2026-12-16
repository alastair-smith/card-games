'use client';

import {
  ChessKingIcon,
  ChessQueenIcon,
  ClubIcon,
  DiamondIcon,
  HeartIcon,
  type Icon,
  type LucideIcon,
  ScanFaceIcon,
  SpadeIcon,
  SwordsIcon,
} from 'lucide-react';
import { createElement, useState } from 'react';
import {
  FlippableBack,
  FlippableFront,
  FlippableRoot,
} from '~/components/ui/flippable';
import {
  JOKER_RANK,
  type PictureCardRank,
  type PlayingCardValue,
  RANK_DISPLAY,
  RANK_FULL_NAME,
  Rank,
  Suit,
  suitColorClass,
  ZERO_RANK,
} from '~/types/cards';
import { cardAriaLabel, isPictureCard } from '~/utils/cards';
import { cn } from '~/utils/cn';

const RANK_FACE_SYMBOL_SIZE = '0.61em';
export const MIN_CARD_HEIGHT = 'min-h-[5.7em]'; // used to reserve space
export const PLAYING_CARD_PROPORTIONS = 'w-[3.75em] h-[5.25em]';
export const PLAYING_CARD_MIN_PROPORTIONS = 'min-w-[3.75em] min-h-[5.25em]';
export const PLAYING_CARD_DEFAULT_SIZE = 'text-4xl';
const BORDER = 'border-[0.056em] border-border/50';

const suitSymbol = {
  [Suit.SPADES]: SpadeIcon,
  [Suit.HEARTS]: HeartIcon,
  [Suit.DIAMONDS]: DiamondIcon,
  [Suit.CLUBS]: ClubIcon,
} satisfies Record<Suit, typeof Icon>;

const pictureCardSymbol = {
  [Rank.KING]: ChessKingIcon,
  [Rank.QUEEN]: ChessQueenIcon,
  [Rank.JACK]: SwordsIcon,
  [JOKER_RANK]: ScanFaceIcon,
};

export function PlayingCard({
  card,
  className,
  cardClassName,
  onClick,
  isHighlighted,
  isPressed,
  design,
  border,
  ariaLabel,
  cornerIcon,
}: {
  card: PlayingCardValue | null;
  className?: string | undefined;
  cardClassName?: string | undefined;
  onClick?: (() => void) | undefined;
  /** Draws the eye without the card being chosen, such as a deck to draw from */
  isHighlighted?: boolean | undefined;
  /** A card the player has chosen, such as to play. Highlights it, and makes a clickable card a toggle button */
  isPressed?: boolean | undefined;
  design?: 'default' | 'simple' | undefined;
  border?: boolean | undefined;
  ariaLabel?: string | undefined;
  /** Sits in the top corner beside the rank and suit, such as a game's mark for a special card */
  cornerIcon?: LucideIcon | undefined;
}) {
  const highlightedClass =
    isHighlighted || isPressed ? 'bg-highlighted-playing-card-background' : '';

  // A card turning face down keeps its face until it has flipped away
  const [lastFace, setLastFace] = useState({ card, cornerIcon });
  if (card && (card !== lastFace.card || cornerIcon !== lastFace.cornerIcon))
    setLastFace({ card, cornerIcon });
  const face = card ? { card, cornerIcon } : lastFace;

  const cardContent = (
    <FlippableRoot showFront={!!card}>
      <FlippableFront>
        <PlayingCardFace
          card={face.card}
          design={design}
          cornerIcon={face.cornerIcon}
          className={cn(highlightedClass, border ? BORDER : '', cardClassName)}
        />
      </FlippableFront>

      <FlippableBack>
        <PlayingCardBack
          isHighlighted={isHighlighted === true || isPressed === true}
          className={cn(highlightedClass, border ? BORDER : '', cardClassName)}
        />
      </FlippableBack>
    </FlippableRoot>
  );

  const sharedClassName = cn(
    PLAYING_CARD_PROPORTIONS,
    'select-none',
    className,
  );

  const resolvedAriaLabel = ariaLabel ?? cardAriaLabel(card);
  const dataAttributes = card
    ? { 'data-suit': card.suit, 'data-rank': RANK_FULL_NAME[card.rank] }
    : {};

  if (onClick) {
    return (
      <button
        type='button'
        onClick={onClick}
        aria-label={resolvedAriaLabel}
        aria-pressed={isPressed}
        {...dataAttributes}
        className={cn(
          // Inline-block would sit on a text line and take up more height than a card that can't be clicked
          'block',
          sharedClassName,
          'cursor-pointer rounded-[0.22em] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-2',
        )}
      >
        {cardContent}
      </button>
    );
  }

  return (
    <div
      role='img'
      aria-label={resolvedAriaLabel}
      {...dataAttributes}
      className={sharedClassName}
    >
      {cardContent}
    </div>
  );
}

function PlayingCardFace({
  className,
  card,
  design,
  cornerIcon,
}: {
  className?: string;
  card: PlayingCardValue | null;
  design: 'default' | 'simple' | undefined;
  cornerIcon: LucideIcon | undefined;
}) {
  if (!card)
    return (
      <div
        className={cn('w-full h-full bg-white rounded-[0.22em]', className)}
      />
    );

  const isSimple = design === 'simple';

  return (
    <div
      className={cn(
        'flex flex-col bg-white p-[0.22em] rounded-[0.22em] w-full h-full',
        suitColorClass[card.suit],
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center gap-[0.11em] pb-[0.11em] leading-none',
          isSimple ? 'h-full w-full justify-center' : '',
        )}
      >
        <div className={cn('font-bold')}>{RANK_DISPLAY[card.rank]}</div>
        {card.rank !== JOKER_RANK &&
          createElement(suitSymbol[card.suit], {
            fill: 'currentColor',
            size: '0.8em',
          })}
        {cornerIcon &&
          createElement(cornerIcon, {
            'aria-hidden': true,
            size: '0.8em',
            className: 'ml-auto',
          })}
      </div>

      {!isSimple && (
        <div className='grid place-items-center p-[0.44em] border-[max(1px,0.03em)] rounded-[0.11em] flex-1'>
          {isPictureCard(card) ? (
            <PictureCardContent card={card} />
          ) : (
            <RankContent rank={Number(card.rank)} suit={card.suit} />
          )}
        </div>
      )}
    </div>
  );
}

function PictureCardContent({
  card,
}: {
  card: PlayingCardValue & { rank: PictureCardRank };
}) {
  if (card.rank === ZERO_RANK) {
    return <div className={cn('font-bold text-[2.5em] leading-none')}>0</div>;
  }

  const PictureSymbol =
    card.rank === Rank.ACE
      ? suitSymbol[card.suit]
      : pictureCardSymbol[card.rank];
  const useFill = card.rank === Rank.ACE || card.rank === Rank.JACK;

  return (
    <PictureSymbol
      className='size-full'
      fill={useFill ? 'currentColor' : 'none'}
    />
  );
}

function RankContent({ rank, suit }: { rank: number; suit: Suit }) {
  const symbolSize = RANK_FACE_SYMBOL_SIZE;
  const SuitSymbol = suitSymbol[suit];

  if (rank <= 3) {
    return (
      <div className='grid grid-cols-1 w-full h-full place-items-center'>
        {Array.from({ length: rank }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: used for same symbols
          <SuitSymbol key={i} size={symbolSize} fill='currentColor' />
        ))}
      </div>
    );
  }

  if (rank === 4 || rank === 6) {
    return (
      <div className='grid grid-cols-2 w-full h-full place-items-center'>
        {Array.from({ length: rank }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: used for same symbols
          <SuitSymbol key={i} size={symbolSize} fill='currentColor' />
        ))}
      </div>
    );
  }

  const longColLength = rank === 9 ? 4 : Math.ceil(rank / 3);
  const shortColLength = rank - 2 * longColLength;

  return (
    <div className='grid grid-cols-3 w-full h-full place-items-center'>
      <div className='h-full flex flex-col justify-between'>
        {Array.from({ length: longColLength }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: used for same symbols
          <SuitSymbol key={i} size={symbolSize} fill='currentColor' />
        ))}
      </div>
      <div className='h-full flex flex-col justify-around'>
        {Array.from({ length: shortColLength }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: used for same symbols
          <SuitSymbol key={i} size={symbolSize} fill='currentColor' />
        ))}
        {
          // sneaky hack as the middle col of 7 is not centered
          rank === 7 && (
            <SuitSymbol
              size={symbolSize}
              fill='currentColor'
              className='invisible'
            />
          )
        }
      </div>
      <div className='h-full flex flex-col justify-between'>
        {Array.from({ length: longColLength }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: used for same symbols
          <SuitSymbol key={i} size={symbolSize} fill='currentColor' />
        ))}
      </div>
    </div>
  );
}

export function PlayingCardBack({
  className,
  isHighlighted = false,
}: {
  className?: string;
  /** Recolours the pattern too, as the edge alone is too thin to notice */
  isHighlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        'w-full h-full rounded-[0.22em] bg-white flex justify-center items-center',
        className,
      )}
    >
      <div
        className={cn(
          'w-[calc(100%-0.44em)] h-[calc(100%-0.44em)]',
          isHighlighted
            ? 'bg-highlighted-playing-card-background bg-[repeating-linear-gradient(45deg,transparent,transparent_0.28em,#e6c35c_0.28em,#e6c35c_0.56em)]'
            : 'bg-red-200 bg-[repeating-linear-gradient(45deg,transparent,transparent_0.28em,#ef9a9a_0.28em,#ef9a9a_0.56em)]',
        )}
      />
    </div>
  );
}
