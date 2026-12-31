import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readTokenGroups } from '~/styles/tokens/lib/read-tokens';
import { ColourTokens } from '.';

const groups = readTokenGroups({
  './text.css': '@theme {}',
  './border.css': '@theme {}',
  './ring.css': '@theme {}',
  './suit.css': '@theme {}',
  './palette.css': `/** Primitives, not for components. */
  @theme {
    --color-dark-green: hsl(157 96% 10%);
    --color-white: hsl(290 25% 95%);
  }`,
  './background.css': `@theme {
    /** The felt behind the game table. */
    --background-color-main: var(--color-dark-green);
    /** Cards and dialogs. */
    --background-color-surface: var(--color-white);
  }`,
});

describe('colour tokens', () => {
  it('shows a section for each token file, with its description', () => {
    render(<ColourTokens groups={groups} />);

    expect(screen.getByRole('region', { name: 'palette' })).toHaveTextContent(
      'Primitives, not for components.',
    );
    expect(
      screen.getByRole('heading', { name: 'background' }),
    ).toBeInTheDocument();
  });

  it('shows a colour that inherits another as the hsl it comes out as', () => {
    render(<ColourTokens groups={groups} />);

    expect(
      screen.getByRole('region', { name: 'background' }),
    ).toHaveTextContent('hsl(290 25% 95%)');
  });

  it('shows only the colours matching the search', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.change(screen.getByLabelText('Search colours'), {
      target: { value: 'dialogs' },
    });

    expect(screen.getByText('bg-surface')).toBeInTheDocument();
    expect(screen.queryByText('bg-main')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'palette' }),
    ).not.toBeInTheDocument();
  });

  it('searches for the colour a token inherits when it is selected', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show colours inheriting --color-dark-green',
      }),
    );

    expect(screen.getByLabelText('Search colours')).toHaveValue(
      '--color-dark-green',
    );
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['--color-dark-green', 'bg-main'],
    );
  });

  it('searches for a colour when its name is selected', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show --background-color-surface and the colours inheriting it',
      }),
    );

    expect(screen.getByLabelText('Search colours')).toHaveValue(
      '--background-color-surface',
    );
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['bg-surface'],
    );
  });

  it('shows every colour again when the search is cleared', () => {
    render(<ColourTokens groups={groups} />);
    const searchInput = screen.getByLabelText('Search colours');

    fireEvent.change(searchInput, { target: { value: 'dialogs' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
    expect(screen.getAllByRole('term')).toHaveLength(4);
  });

  it('can only clear the search once something is searched', () => {
    render(<ColourTokens groups={groups} />);

    expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
  });

  it('searches for a palette colour when its wedge on the wheel is selected', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Search for --color-white' }),
    );

    expect(screen.getByLabelText('Search colours')).toHaveValue(
      '--color-white',
    );
  });

  it('searches for a palette colour when Enter is pressed on its wedge', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.keyDown(
      screen.getByRole('button', { name: 'Search for --color-dark-green' }),
      { key: 'Enter' },
    );

    expect(screen.getByLabelText('Search colours')).toHaveValue(
      '--color-dark-green',
    );
  });

  it('clears the search when the only colour left on the wheel is selected', () => {
    render(<ColourTokens groups={groups} />);
    const searchInput = screen.getByLabelText('Search colours');

    fireEvent.change(searchInput, { target: { value: '--color-white' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear the search' }));

    expect(searchInput).toHaveValue('');
  });

  it('names palette colours by their variable and background colours by their class', () => {
    render(<ColourTokens groups={groups} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['--color-dark-green', '--color-white', 'bg-main', 'bg-surface'],
    );
  });

  it('says when no colours match the search', () => {
    render(<ColourTokens groups={groups} />);

    fireEvent.change(screen.getByLabelText('Search colours'), {
      target: { value: 'purple' },
    });

    expect(screen.getByText('No colours match “purple”.')).toBeInTheDocument();
  });
});
