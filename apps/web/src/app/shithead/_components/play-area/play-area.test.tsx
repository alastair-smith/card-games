import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { stubBrowserApis } from '~/test-utils/browser';
import { Rank, Suit } from '~/types/cards';
import { PlayArea } from '.';

const noop = async () => {};

const renderPlayArea = (props: Partial<ComponentProps<typeof PlayArea>> = {}) =>
  render(
    <PlayArea
      color='plum'
      deckSize={12}
      discardSize={0}
      visibleDiscardCards={[]}
      tableMove={null}
      {...props}
    />,
  );

describe('PlayArea', () => {
  beforeEach(() => stubBrowserApis());
  afterEach(() => vi.unstubAllGlobals());

  test('says how many cards are left in the deck', () => {
    renderPlayArea();
    expect(
      screen.getByRole('img', { name: 'Deck, 12 cards' }),
    ).toBeInTheDocument();
  });

  test('says when the deck is empty', () => {
    renderPlayArea({ deckSize: 0 });
    expect(
      screen.getByRole('img', { name: 'Deck, empty' }),
    ).toBeInTheDocument();
  });

  test('says when the discard pile is empty', () => {
    renderPlayArea();
    expect(
      screen.getByRole('region', { name: 'Discard pile' }),
    ).toHaveTextContent('Empty');
  });

  test('reads how many cards are in the discard pile, then the pile from the top card down', () => {
    renderPlayArea({
      discardSize: 9,
      visibleDiscardCards: [
        { suit: Suit.HEARTS, rank: Rank.FIVE },
        { suit: Suit.SPADES, rank: Rank.JACK },
      ],
    });
    expect(
      screen.getByRole('region', { name: 'Discard pile' }),
    ).toHaveTextContent('9 cards, Five of Hearts, on Jack of Spades');
  });

  test('shows how many cards are in the deck and the discard pile', () => {
    renderPlayArea({
      discardSize: 7,
      visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.FIVE }],
    });
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  describe('picking up', () => {
    test('picks up the discard pile when it is clicked', () => {
      const handleDiscardPileClick = vi.fn().mockResolvedValue(undefined);
      renderPlayArea({
        discardSize: 4,
        visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.FIVE }],
        tableMove: 'pickUp',
        onDiscardPileClick: handleDiscardPileClick,
      });

      fireEvent.click(
        screen.getByRole('button', { name: /^Pick up the discard pile/ }),
      );

      expect(handleDiscardPileClick).toHaveBeenCalledOnce();
    });

    test('has nothing to pick up from an empty pile', () => {
      renderPlayArea({ tableMove: 'pickUp', onDiscardPileClick: noop });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    test('only shows the pile when picking up is not the move', () => {
      renderPlayArea({
        discardSize: 4,
        visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.FIVE }],
        onDiscardPileClick: noop,
      });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('drawing', () => {
    test('draws from the deck when it is clicked', () => {
      const handleDeckClick = vi.fn();
      renderPlayArea({ tableMove: 'draw', onDeckClick: handleDeckClick });

      fireEvent.click(
        screen.getByRole('button', { name: 'Draw from the deck, 12 cards' }),
      );

      expect(handleDeckClick).toHaveBeenCalledOnce();
    });

    test('only shows the deck when drawing is not the move', () => {
      renderPlayArea({ onDeckClick: vi.fn() });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
