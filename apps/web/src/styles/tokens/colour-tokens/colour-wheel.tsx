import type { KeyboardEvent } from 'react';
import { readHue } from '~/styles/tokens/lib/read-hsl';

const edgePoint = (turn: number) => {
  const angle = turn * 2 * Math.PI;
  return `${50 + Math.sin(angle) * 50} ${50 - Math.cos(angle) * 50}`;
};

export type WheelColour = {
  name: string;
  /** A CSS colour, or var() of a colour variable */
  value: string;
  /** From the source, so the order doesn't depend on how a build writes the CSS */
  hsl: string | undefined;
};

export const ColourWheel = ({
  colours,
  title,
  caption,
  onColourClick,
  onClear,
}: {
  colours: WheelColour[];
  title: string;
  caption: string;
  onColourClick?: (name: string) => void;
  onClear?: () => void;
}) => {
  const hueOf = (colour: WheelColour) => readHue(colour.hsl ?? '') ?? 0;
  const sortedColours = [...colours].sort(
    (colour, otherColour) => hueOf(colour) - hueOf(otherColour),
  );

  const isOnlyColour = sortedColours.length === 1;
  const isSelectable = Boolean(onColourClick);
  const handleWedgeSelect = (name: string) =>
    isOnlyColour ? onClear?.() : onColourClick?.(name);

  const wedgeProps = (colour: WheelColour) => ({
    className:
      'stroke-white origin-center outline-none motion-safe:transition-transform',
    strokeWidth: 0.5,
    style: { fill: colour.value },
    ...(isSelectable && {
      role: 'button',
      tabIndex: 0,
      'aria-label': isOnlyColour
        ? 'Clear the search'
        : `Search for ${colour.name}`,
      className:
        'cursor-pointer stroke-white origin-center outline-none hover:scale-105 focus-visible:scale-105 focus-visible:stroke-2 motion-safe:transition-transform',
      onClick: () => handleWedgeSelect(colour.name),
      onKeyDown: (event: KeyboardEvent<SVGElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        handleWedgeSelect(colour.name);
      },
    }),
  });

  return (
    <figure className='flex flex-col items-center gap-2'>
      <svg viewBox='0 0 100 100' className='size-64 overflow-visible'>
        <title>{title}</title>
        {sortedColours.length === 1 && sortedColours[0] ? (
          <circle cx='50' cy='50' r='50' {...wedgeProps(sortedColours[0])}>
            <title>{sortedColours[0].name}</title>
          </circle>
        ) : (
          sortedColours.map((colour, index) => (
            <path
              key={colour.name}
              d={`M 50 50 L ${edgePoint(index / sortedColours.length)} A 50 50 0 0 1 ${edgePoint((index + 1) / sortedColours.length)} Z`}
              {...wedgeProps(colour)}
            >
              <title>{colour.name}</title>
            </path>
          ))
        )}
      </svg>
      <figcaption className='text-muted text-sm'>{caption}</figcaption>
    </figure>
  );
};
