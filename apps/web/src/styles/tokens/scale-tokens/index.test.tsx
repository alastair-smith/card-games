import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Scale } from '~/styles/tokens/lib/read-scale';
import { ScaleTokens } from '.';

const spacing: Scale = {
  name: 'spacing',
  description: 'Space between things.',
  isLength: true,
  tokens: [
    {
      name: '--spacing-related',
      classNames: ['gap-related', 'p-related'],
      value: 'calc(var(--spacing) * 2)',
      usage: 'Between things that belong together.',
      inheritsFrom: '--spacing',
    },
    {
      name: '--layer-other',
      classNames: [],
      value: '10',
      usage: undefined,
      inheritsFrom: undefined,
    },
  ],
};

describe('ScaleTokens', () => {
  it('shows each scale under its title with its description', () => {
    render(<ScaleTokens sections={[{ title: 'Spacing', scale: spacing }]} />);

    const section = screen.getByRole('region', { name: 'Spacing' });

    expect(within(section).getByText('Space between things.')).toBeVisible();
  });

  it('shows each token by its classes, or its variable when it has none', () => {
    render(<ScaleTokens sections={[{ title: 'Spacing', scale: spacing }]} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['gap-relatedp-related', '--layer-other'],
    );
  });

  it('shows each token with its usage, value and sample', () => {
    render(
      <ScaleTokens
        sections={[
          {
            title: 'Spacing',
            scale: spacing,
            renderSample: (token) => `Sample of ${token.name}`,
          },
        ]}
      />,
    );

    expect(
      screen.getByText('Between things that belong together.'),
    ).toBeVisible();
    expect(screen.getByText('calc(var(--spacing) * 2)')).toBeVisible();
    expect(screen.getByText('Sample of --spacing-related')).toBeVisible();
  });
});
