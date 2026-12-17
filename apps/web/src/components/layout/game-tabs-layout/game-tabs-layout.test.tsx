import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubBrowserApis } from '~/test-utils/browser';
import { GameType } from '~/types/game';
import { GameHand, GameScores, GameTable, GameTabsLayout } from '.';

const noop = vi.fn();

const baseProps = {
  gameType: GameType.YANIV,
  pageReactions: [],
  activeTab: 'table',
  onTabChange: noop,
} satisfies Partial<ComponentProps<typeof GameTabsLayout>>;

describe('GameTabsLayout', () => {
  beforeEach(() => stubBrowserApis());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('parts', () => {
    it('shows a tab for each part, named by its title', () => {
      render(
        <GameTabsLayout {...baseProps}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Your hand'>cards</GameHand>
          <GameScores title='Scores'>points</GameScores>
        </GameTabsLayout>,
      );

      expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
        'Table',
        'Your hand',
        'Scores',
      ]);
    });

    it('leaves out the tab for a part that is not rendered', () => {
      const hasScores = false;
      render(
        <GameTabsLayout {...baseProps}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Hand'>cards</GameHand>
          {hasScores && <GameScores title='Scores'>points</GameScores>}
        </GameTabsLayout>,
      );

      expect(
        screen.queryByRole('tab', { name: 'Scores' }),
      ).not.toBeInTheDocument();
    });

    it('rejects anything that is not a game part', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() =>
        render(
          <GameTabsLayout {...baseProps}>
            <GameTable title='Table'>cards</GameTable>
            <div>Something else</div>
          </GameTabsLayout>,
        ),
      ).toThrow('GameTabsLayout only accepts');
    });
  });

  describe('announcement', () => {
    it('stays available to screen readers whichever tab is open', () => {
      render(
        <GameTabsLayout
          {...baseProps}
          activeTab='hand'
          announcement={<div role='status'>Your turn</div>}
        >
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Hand'>cards</GameHand>
        </GameTabsLayout>,
      );

      const announcement = screen.getByRole('status');
      expect(announcement).toHaveTextContent('Your turn');
      expect(announcement.closest('[role="tabpanel"]')).toBeNull();
    });
  });

  describe("player's next move", () => {
    const parts = [
      <GameTable key='table' title='Table'>
        cards
      </GameTable>,
      <GameHand key='hand' title='Hand' actionColor='plum'>
        cards
      </GameHand>,
    ];

    it('marks the tab holding the next move while another tab is open', () => {
      render(<GameTabsLayout {...baseProps}>{parts}</GameTabsLayout>);

      expect(
        screen.getByRole('tab', { name: /^Hand.*your move/ }),
      ).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Table' })).toBeInTheDocument();
    });

    it('leaves the tab unmarked once it is open', () => {
      render(
        <GameTabsLayout {...baseProps} activeTab='hand'>
          {parts}
        </GameTabsLayout>,
      );

      expect(screen.getByRole('tab', { name: 'Hand' })).toBeInTheDocument();
    });
  });

  describe('changing tab', () => {
    it('reports the tab the player picks', () => {
      const handleTabChange = vi.fn();
      render(
        <GameTabsLayout {...baseProps} onTabChange={handleTabChange}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Hand'>cards</GameHand>
        </GameTabsLayout>,
      );

      // Radix changes tab on mouse down, which fireEvent.click doesn't send
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Hand' }));

      expect(handleTabChange).toHaveBeenCalledWith('hand');
    });

    it('moves to the tab the game switches to', () => {
      const parts = [
        <GameTable key='table' title='Table'>
          cards
        </GameTable>,
        <GameScores key='scores' title='Scores'>
          points
        </GameScores>,
      ];
      const { rerender } = render(
        <GameTabsLayout {...baseProps}>{parts}</GameTabsLayout>,
      );

      rerender(
        <GameTabsLayout {...baseProps} activeTab='scores'>
          {parts}
        </GameTabsLayout>,
      );

      expect(
        screen.getByRole('tab', { name: 'Scores', selected: true }),
      ).toBeInTheDocument();
    });
  });
});
