import { type CSSProperties, type ReactNode, useId } from 'react';
import { cn } from '~/utils/cn';
import { type PlayerColor, playerColorHighlight } from '~/utils/player-color';

type HandLayoutProps = {
  className?: string | undefined;
  color: PlayerColor;
  actions?: ReactNode;
  /** One or more `HandBox`es */
  children: ReactNode;
};

/** The boxes of the player's cards, with the buttons for the next move below them. */
export function HandLayout({
  className,
  color,
  actions,
  children,
}: HandLayoutProps) {
  const style: CSSProperties & Record<'--color-highlight', string> = {
    '--color-highlight': playerColorHighlight(color),
  };

  return (
    <div
      style={style}
      className={cn('flex min-h-0 flex-1 flex-col gap-3', className)}
    >
      {children}
      {/* Keeps the buttons' height when they're gone, so the cards don't shift */}
      <div className='flex h-10 shrink-0 justify-center gap-2 *:max-w-48 *:flex-1'>
        {actions}
      </div>
    </div>
  );
}

type HandBoxProps = {
  className?: string | undefined;
  title: string;
  hint?: string | undefined;
  isUserActing: boolean;
  /** Off for cards that always fit, so they can animate past the box's edge */
  isScrollable?: boolean | undefined;
  headerAction?: ReactNode;
  children: ReactNode;
};

/** A titled box of cards, highlighted when the player's move is in it. */
export function HandBox({
  className,
  title,
  hint,
  isUserActing,
  isScrollable = true,
  headerAction,
  children,
}: HandBoxProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex min-h-0 flex-col gap-2 rounded-lg border-2 border-white/30 bg-black/20 p-2',
        isUserActing && 'motion-safe:animate-pulse-bg',
        className,
      )}
    >
      {/* Equal side columns keep the title centred beside a header action */}
      <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2'>
        <h2
          id={titleId}
          className='col-start-2 m-0 text-center font-semibold text-sm'
        >
          {title}
        </h2>
        <div className='flex justify-end'>{headerAction}</div>
      </div>
      {/* A big hand scrolls here, keeping the buttons in view. The padding
          leaves room for the cards' focus rings */}
      <div
        className={cn(
          '-m-0.5 flex min-h-0 flex-1 flex-col gap-3 p-1.5',
          isScrollable && 'overflow-y-auto',
        )}
      >
        {children}
      </div>
      {/* Larger screens show the turn status beside the hand instead */}
      {hint && (
        <p className='m-0 text-center text-sm text-balance lg:hidden'>{hint}</p>
      )}
    </section>
  );
}
