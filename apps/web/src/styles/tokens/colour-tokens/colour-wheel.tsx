import { type KeyboardEvent, useEffect, useState } from 'react';
import { readHueAndChroma } from '~/styles/tokens/lib/read-hsl';
import type { Token } from '~/styles/tokens/lib/read-tokens';

/** A point on the wheel's edge, clockwise from the top */
const edgePoint = (turn: number) => {
  const angle = turn * 2 * Math.PI;
  return `${50 + Math.sin(angle) * 50} ${50 - Math.cos(angle) * 50}`;
};

export const ColourWheel = ({
  tokens,
  onColourClick,
  onClear,
}: {
  tokens: Token[];
  onColourClick: (name: string) => void;
  onClear: () => void;
}) => {
  const [names, setNames] = useState<string[]>([]);
  // A string, as filtering makes a new tokens array on every render
  const tokenNames = tokens.map((token) => token.name).join(' ');

  // The browser replaces var() in each variable's value
  useEffect(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const hueByName = new Map(
      tokenNames
        .split(' ')
        .map((name) => [
          name,
          readHueAndChroma(rootStyle.getPropertyValue(name).trim())?.hue ?? 0,
        ]),
    );
    setNames(
      [...hueByName.keys()].sort(
        (name, otherName) =>
          (hueByName.get(name) ?? 0) - (hueByName.get(otherName) ?? 0),
      ),
    );
  }, [tokenNames]);

  const isOnlyColour = names.length === 1;
  const handleWedgeSelect = (name: string) =>
    isOnlyColour ? onClear() : onColourClick(name);

  const wedgeProps = (name: string) => ({
    role: 'button',
    tabIndex: 0,
    'aria-label': isOnlyColour ? 'Clear the search' : `Search for ${name}`,
    className:
      'cursor-pointer stroke-white origin-center outline-none hover:scale-105 focus-visible:scale-105 focus-visible:stroke-2 motion-safe:transition-transform',
    strokeWidth: 0.5,
    style: { fill: `var(${name})` },
    onClick: () => handleWedgeSelect(name),
    onKeyDown: (event: KeyboardEvent<SVGElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      handleWedgeSelect(name);
    },
  });

  return (
    <figure className='flex flex-col items-center gap-2'>
      <svg viewBox='0 0 100 100' className='size-64 overflow-visible'>
        <title>Palette colours in order of hue</title>
        {names.length === 1 ? (
          <circle cx='50' cy='50' r='50' {...wedgeProps(names[0] ?? '')}>
            <title>{names[0]}</title>
          </circle>
        ) : (
          names.map((name, index) => (
            <path
              key={name}
              d={`M 50 50 L ${edgePoint(index / names.length)} A 50 50 0 0 1 ${edgePoint((index + 1) / names.length)} Z`}
              {...wedgeProps(name)}
            >
              <title>{name}</title>
            </path>
          ))
        )}
      </svg>
      <figcaption className='text-muted text-sm'>
        Select palette colour.
      </figcaption>
    </figure>
  );
};
