import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubBrowserApis } from '~/test-utils/browser';
import { GameHand, GameScores, GameTable, GameTabs } from '.';

const noop = vi.fn();

describe('GameTabs', () => {
  beforeEach(() => stubBrowserApis());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('parts', () => {
    it('shows a tab for each part, named by its title', () => {
      render(
        <GameTabs activeTab='table' onTabChange={noop}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Your hand'>cards</GameHand>
          <GameScores title='Scores'>points</GameScores>
        </GameTabs>,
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
        <GameTabs activeTab='table' onTabChange={noop}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Hand'>cards</GameHand>
          {hasScores && <GameScores title='Scores'>points</GameScores>}
        </GameTabs>,
      );

      expect(
        screen.queryByRole('tab', { name: 'Scores' }),
      ).not.toBeInTheDocument();
    });

    it('rejects anything that is not a game part', () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() =>
        render(
          <GameTabs activeTab='table' onTabChange={noop}>
            <GameTable title='Table'>cards</GameTable>
            <div>Something else</div>
          </GameTabs>,
        ),
      ).toThrow('GameTabs only accepts');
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
      render(
        <GameTabs activeTab='table' onTabChange={noop}>
          {parts}
        </GameTabs>,
      );

      expect(
        screen.getByRole('tab', { name: /^Hand.*your move/ }),
      ).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Table' })).toBeInTheDocument();
    });

    it('leaves the tab unmarked once it is open', () => {
      render(
        <GameTabs activeTab='hand' onTabChange={noop}>
          {parts}
        </GameTabs>,
      );

      expect(screen.getByRole('tab', { name: 'Hand' })).toBeInTheDocument();
    });
  });

  describe('changing tab', () => {
    it('reports the tab the player picks', () => {
      const handleTabChange = vi.fn();
      render(
        <GameTabs activeTab='table' onTabChange={handleTabChange}>
          <GameTable title='Table'>cards</GameTable>
          <GameHand title='Hand'>cards</GameHand>
        </GameTabs>,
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
        <GameTabs activeTab='table' onTabChange={noop}>
          {parts}
        </GameTabs>,
      );

      rerender(
        <GameTabs activeTab='scores' onTabChange={noop}>
          {parts}
        </GameTabs>,
      );

      expect(
        screen.getByRole('tab', { name: 'Scores', selected: true }),
      ).toBeInTheDocument();
    });
  });
});
