import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlayerColours } from '.';

const colours = [
  { key: 'red', name: 'Red', value: 'hsl(0 70% 50%)' },
  { key: 'cyan', name: 'Cyan', value: 'hsl(190 70% 40%)' },
] as const;

describe('PlayerColours', () => {
  it('shows each player colour by name with its value', () => {
    render(<PlayerColours colours={[...colours]} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [expect.stringContaining('Red'), expect.stringContaining('Cyan')],
    );
    expect(screen.getByText('hsl(190 70% 40%)')).toBeInTheDocument();
  });

  it('marks the colour players get by default', () => {
    render(<PlayerColours colours={[...colours]} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['Red red · Default', 'Cyan cyan'],
    );
  });
});
