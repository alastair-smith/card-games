import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, test, vi } from 'vitest';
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
      drawLocation={null}
      {...props}
    />,
  );

const pileToPickUp: Partial<ComponentProps<typeof PlayArea>> = {
  discardSize: 4,
  visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.FIVE }],
  drawLocation: 'discardPile',
};

const pickUpButton = () =>
  screen.getByRole('button', { name: /^Pick up the discard pile/ });

const drawButton = () =>
  screen.getByRole('button', { name: 'Draw from the deck, 12 cards left' });

describe('PlayArea', () => {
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
        drawLocation: 'discardPile',
        onDiscardPileClick: handleDiscardPileClick,
      });

      fireEvent.click(
        screen.getByRole('button', { name: /^Pick up the discard pile/ }),
      );

      expect(handleDiscardPileClick).toHaveBeenCalledOnce();
    });

    test('waits for the pile to change before it can be picked up again', () => {
      renderPlayArea({
        ...pileToPickUp,
        onDiscardPileClick: vi.fn().mockResolvedValue(undefined),
      });

      fireEvent.click(pickUpButton());

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    test('can be picked up again when the server refuses', async () => {
      renderPlayArea({
        ...pileToPickUp,
        onDiscardPileClick: vi.fn().mockRejectedValue(new Error('Refused')),
      });

      fireEvent.click(pickUpButton());

      expect(
        await screen.findByRole('button', {
          name: /^Pick up the discard pile/,
        }),
      ).toBeInTheDocument();
    });

    test('has nothing to pick up from an empty pile', () => {
      renderPlayArea({ drawLocation: 'discardPile', onDiscardPileClick: noop });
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
      const handleDeckClick = vi.fn().mockResolvedValue(undefined);
      renderPlayArea({ drawLocation: 'deck', onDeckClick: handleDeckClick });

      fireEvent.click(drawButton());

      expect(handleDeckClick).toHaveBeenCalledOnce();
    });

    test('waits for the deck to change before it can be drawn from again', () => {
      const { rerender } = renderPlayArea({
        drawLocation: 'deck',
        onDeckClick: vi.fn().mockResolvedValue(undefined),
      });

      fireEvent.click(drawButton());
      expect(
        screen.queryByRole('button', { name: /^Draw from the deck/ }),
      ).not.toBeInTheDocument();

      rerender(
        <PlayArea
          color='plum'
          deckSize={11}
          discardSize={0}
          visibleDiscardCards={[]}
          drawLocation='deck'
          onDeckClick={noop}
        />,
      );
      expect(
        screen.getByRole('button', {
          name: 'Draw from the deck, 11 cards left',
        }),
      ).toBeInTheDocument();
    });

    test('can be drawn from again when the server refuses', async () => {
      renderPlayArea({
        drawLocation: 'deck',
        onDeckClick: vi.fn().mockRejectedValue(new Error('Refused')),
      });

      fireEvent.click(drawButton());

      expect(
        await screen.findByRole('button', {
          name: 'Draw from the deck, 12 cards left',
        }),
      ).toBeInTheDocument();
    });

    test('only shows the deck when drawing is not the move', () => {
      renderPlayArea({ onDeckClick: noop });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
