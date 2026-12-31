import { describe, expect, it } from 'vitest';
import { filterTokenGroups } from './filter-token-groups';
import { readTokenGroups } from './read-tokens';

const groups = readTokenGroups({
  './text.css': '@theme {}',
  './border.css': '@theme {}',
  './ring.css': '@theme {}',
  './suit.css': '@theme {}',
  './palette.css': `@theme {
    --color-dark-green: hsl(157 96% 10%);
    --color-lifted-green: hsl(from var(--color-dark-green) h 41% 21%);
    --color-white: hsl(290 25% 95%);
  }`,
  './background.css': `@theme {
    /** The felt behind the game table. */
    --background-color-main: var(--color-dark-green);
    /** Panels a shade lighter than the felt. */
    --background-color-panel: var(--color-lifted-green);
    /** Cards and dialogs. */
    --background-color-surface: var(--color-white);
    /** The felt under the scoreboard. */
    --background-color-scoreboard: var(--background-color-main);
  }`,
});

const tokenNames = (filteredGroups: ReturnType<typeof filterTokenGroups>) =>
  filteredGroups.flatMap((group) => group.tokens.map((token) => token.name));

describe('filtering colours', () => {
  it('shows every colour when nothing is searched', () => {
    expect(filterTokenGroups(groups, '  ')).toEqual(groups);
  });

  it('finds a colour by its class name', () => {
    expect(tokenNames(filterTokenGroups(groups, 'bg-surface'))).toEqual([
      '--background-color-surface',
    ]);
  });

  it('finds a colour by its usage, ignoring case', () => {
    expect(tokenNames(filterTokenGroups(groups, 'PANELS'))).toEqual([
      '--background-color-panel',
    ]);
  });

  it('shows the colours inheriting a searched colour, directly or through another colour', () => {
    expect(tokenNames(filterTokenGroups(groups, '--color-dark-green'))).toEqual(
      [
        '--color-dark-green',
        '--background-color-main',
        '--background-color-scoreboard',
      ],
    );
  });

  it('leaves out colours made by changing another colour', () => {
    expect(
      tokenNames(filterTokenGroups(groups, '--color-dark-green')),
    ).not.toContain('--color-lifted-green');
  });

  it('leaves out sections with no matching colours', () => {
    expect(
      filterTokenGroups(groups, 'dialogs').map((group) => group.name),
    ).toEqual(['background']);
  });
});
