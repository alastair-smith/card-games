import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { stubBrowserApis } from '~/test-utils/browser';
import { buildTableCards } from '~/test-utils/shithead';
import { Rank, type StandardPlayingCard, Suit } from '~/types/cards';
import { GameStage, type TableCardSlot } from '~/types/games/shithead';
import { Hand } from '.';

const noop = () => {};

const FOUR_OF_CLUBS = { suit: Suit.CLUBS, rank: Rank.FOUR };
const NINE_OF_HEARTS = { suit: Suit.HEARTS, rank: Rank.NINE };
const NINE_OF_SPADES = { suit: Suit.SPADES, rank: Rank.NINE };
const QUEEN_OF_DIAMONDS = { suit: Suit.DIAMONDS, rank: Rank.QUEEN };

const HAND: StandardPlayingCard[] = [
  QUEEN_OF_DIAMONDS,
  NINE_OF_SPADES,
  FOUR_OF_CLUBS,
  NINE_OF_HEARTS,
];

const EMPTY_TABLE: TableCardSlot[] = buildTableCards().map(() => ({
  faceUpCard: null,
  hasFaceDownCard: false,
}));

const FACE_DOWN_ONLY: TableCardSlot[] = buildTableCards().map((slot) => ({
  ...slot,
  faceUpCard: null,
}));

const baseProps: ComponentProps<typeof Hand> = {
  color: 'cyan',
  gameStage: GameStage.IN_PROGRESS,
  cards: HAND,
  tableCards: buildTableCards(),
  isSwapConfirmed: true,
  isPlayersTurn: true,
  onConfirmSwap: async () => {},
  onPlayCards: noop,
};

const renderHand = (props: Partial<ComponentProps<typeof Hand>> = {}) =>
  render(<Hand {...baseProps} {...props} />);

const cardButton = (name: string) => screen.getByRole('button', { name });

describe('Hand', () => {
  // No motion preference, so swaps happen without animating first
  beforeEach(() => stubBrowserApis());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe('swapping', () => {
    const renderSwapping = (props: Partial<ComponentProps<typeof Hand>> = {}) =>
      renderHand({
        gameStage: GameStage.SWAPPING,
        isSwapConfirmed: false,
        ...props,
      });

    const yourHand = () =>
      within(screen.getByRole('list', { name: 'Your hand' }));

    const confirmButton = () =>
      screen.getByRole('button', { name: 'Confirm Cards' });

    test('swaps a hand card with a face-up card', () => {
      renderSwapping();

      fireEvent.click(cardButton('Four of Clubs'));
      fireEvent.click(cardButton('King of Spades'));

      expect(
        yourHand().getByRole('button', { name: 'King of Spades' }),
      ).toBeInTheDocument();
      expect(
        yourHand().queryByRole('button', { name: 'Four of Clubs' }),
      ).not.toBeInTheDocument();
    });

    test('swaps when the face-up card is chosen first', () => {
      renderSwapping();

      fireEvent.click(cardButton('King of Spades'));
      fireEvent.click(cardButton('Four of Clubs'));

      expect(
        yourHand().getByRole('button', { name: 'King of Spades' }),
      ).toBeInTheDocument();
    });

    test('sends where the swaps left the cards when they are confirmed', () => {
      const handleConfirmSwap = vi.fn().mockResolvedValue(undefined);
      renderSwapping({ onConfirmSwap: handleConfirmSwap });

      fireEvent.click(cardButton('Four of Clubs'));
      fireEvent.click(cardButton('King of Spades'));
      fireEvent.click(confirmButton());

      expect(handleConfirmSwap).toHaveBeenCalledExactlyOnceWith({
        hand: [
          QUEEN_OF_DIAMONDS,
          NINE_OF_SPADES,
          { suit: Suit.SPADES, rank: Rank.KING },
          NINE_OF_HEARTS,
        ],
        faceUpCards: [
          { suit: Suit.HEARTS, rank: Rank.SEVEN },
          FOUR_OF_CLUBS,
          { suit: Suit.DIAMONDS, rank: Rank.TEN },
        ],
      });
    });

    test('swaps once the cards have animated away', async () => {
      stubBrowserApis({
        matchingQueries: ['(prefers-reduced-motion: no-preference)'],
      });
      vi.useFakeTimers();
      renderSwapping();

      fireEvent.click(cardButton('Four of Clubs'));
      fireEvent.click(cardButton('King of Spades'));
      expect(
        yourHand().queryByRole('button', { name: 'King of Spades' }),
      ).not.toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(300));
      expect(
        yourHand().getByRole('button', { name: 'King of Spades' }),
      ).toBeInTheDocument();
    });

    test('lets you keep swapping when the server refuses the cards', async () => {
      renderSwapping({
        onConfirmSwap: () => Promise.reject(new Error('Refused')),
      });

      fireEvent.click(confirmButton());

      await waitFor(() => expect(confirmButton()).toBeEnabled());
    });

    test('keeps the hand in the order it was dealt', () => {
      renderHand({ gameStage: GameStage.SWAPPING, isSwapConfirmed: false });
      const cardNames = within(screen.getByRole('list', { name: 'Your hand' }))
        .getAllByRole('button')
        .map((card) => card.getAttribute('aria-label'));

      expect(cardNames).toEqual([
        'Queen of Diamonds',
        'Nine of Spades',
        'Four of Clubs',
        'Nine of Hearts',
      ]);
    });

    test('changes the chosen hand card rather than swapping two hand cards', () => {
      renderSwapping();

      fireEvent.click(cardButton('Four of Clubs'));
      fireEvent.click(cardButton('Queen of Diamonds'));

      expect(cardButton('Queen of Diamonds')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(cardButton('Four of Clubs')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });

    test('locks the cards once confirmed', () => {
      renderHand({ gameStage: GameStage.SWAPPING, isSwapConfirmed: true });
      expect(
        screen.queryByRole('button', { name: /of/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Confirm Cards' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('hiding the hand', () => {
    const toggleButton = () =>
      screen.getByRole('button', { name: /Toggle visibility/ });

    test('turns your cards face down', () => {
      renderHand();
      fireEvent.click(toggleButton());

      expect(
        screen.queryByRole('button', { name: 'Four of Clubs' }),
      ).not.toBeInTheDocument();
      expect(toggleButton()).toHaveTextContent('your cards are face down');
    });

    test('turns your cards face up again', () => {
      renderHand();
      fireEvent.click(toggleButton());
      fireEvent.click(toggleButton());

      expect(cardButton('Four of Clubs')).toBeInTheDocument();
    });

    test('keeps your cards face down while swapping', () => {
      renderHand({ gameStage: GameStage.SWAPPING, isSwapConfirmed: false });
      fireEvent.click(toggleButton());

      expect(
        screen.queryByRole('button', { name: 'Four of Clubs' }),
      ).not.toBeInTheDocument();
    });

    test('lets go of a chosen hand card, so a face-up card doesn’t swap with it unseen', () => {
      renderHand({ gameStage: GameStage.SWAPPING, isSwapConfirmed: false });

      fireEvent.click(cardButton('Four of Clubs'));
      fireEvent.click(toggleButton());
      fireEvent.click(cardButton('King of Spades'));
      fireEvent.click(toggleButton());

      expect(cardButton('Four of Clubs')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(cardButton('King of Spades')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  describe('playing from the hand', () => {
    test('sorts the hand by rank, then suit', () => {
      renderHand({ isPlayersTurn: false });
      const cardNames = within(screen.getByRole('list', { name: 'Your hand' }))
        .getAllByRole('img')
        .map((card) => card.getAttribute('aria-label'));

      expect(cardNames).toEqual([
        'Four of Clubs',
        'Nine of Hearts',
        'Nine of Spades',
        'Queen of Diamonds',
      ]);
    });

    test('plays the chosen cards of a rank', () => {
      const handlePlayCards = vi.fn();
      renderHand({ onPlayCards: handlePlayCards });

      fireEvent.click(cardButton('Nine of Hearts'));
      fireEvent.click(cardButton('Nine of Spades'));
      fireEvent.click(screen.getByRole('button', { name: 'Play Cards' }));

      expect(handlePlayCards).toHaveBeenCalledExactlyOnceWith({
        source: 'hand',
        cards: [NINE_OF_HEARTS, NINE_OF_SPADES],
      });
    });

    test('starts again when a card of another rank is chosen', () => {
      const handlePlayCards = vi.fn();
      renderHand({ onPlayCards: handlePlayCards });

      fireEvent.click(cardButton('Nine of Hearts'));
      fireEvent.click(cardButton('Queen of Diamonds'));
      fireEvent.click(screen.getByRole('button', { name: 'Play Cards' }));

      expect(handlePlayCards).toHaveBeenCalledExactlyOnceWith({
        source: 'hand',
        cards: [QUEEN_OF_DIAMONDS],
      });
    });

    test('lets any card be chosen', () => {
      renderHand();
      expect(
        within(screen.getByRole('list', { name: 'Your hand' })).getAllByRole(
          'button',
        ),
      ).toHaveLength(HAND.length);
    });

    test('waits for a card to be chosen before playing', () => {
      renderHand();
      expect(screen.getByRole('button', { name: 'Play Cards' })).toBeDisabled();
    });

    test('can’t choose or play cards on another player’s turn', () => {
      renderHand({ isPlayersTurn: false });
      expect(
        screen.queryByRole('button', { name: /of/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Play Cards' }),
      ).not.toBeInTheDocument();
    });

    test('marks out magic cards', () => {
      renderHand({
        cards: [{ suit: Suit.HEARTS, rank: Rank.TEN }],
        isPlayersTurn: false,
      });
      expect(
        screen.getByRole('img', { name: 'Ten of Hearts, magic card' }),
      ).toBeInTheDocument();
    });
  });

  describe('playing face-up cards', () => {
    test('shows the face-up cards once the hand is empty', () => {
      renderHand({ cards: [] });
      expect(
        screen.getByRole('heading', { name: 'Your face-up cards' }),
      ).toBeInTheDocument();
    });

    test('plays the chosen face-up card', () => {
      const handlePlayCards = vi.fn();
      renderHand({ cards: [], onPlayCards: handlePlayCards });

      fireEvent.click(cardButton('King of Spades'));
      fireEvent.click(screen.getByRole('button', { name: 'Play Cards' }));

      expect(handlePlayCards).toHaveBeenCalledExactlyOnceWith({
        source: 'faceUp',
        cards: [{ suit: Suit.SPADES, rank: Rank.KING }],
      });
    });

    test('goes back to the hand after picking up', () => {
      const { rerender } = renderHand({ cards: [] });
      rerender(<Hand {...baseProps} />);
      expect(
        screen.getByRole('heading', { name: 'Your hand' }),
      ).toBeInTheDocument();
    });
  });

  test('turns over one chosen face-down card', () => {
    const handlePlayCards = vi.fn();
    renderHand({
      cards: [],
      tableCards: FACE_DOWN_ONLY,
      onPlayCards: handlePlayCards,
    });

    fireEvent.click(cardButton('Face-down card 1'));
    fireEvent.click(cardButton('Face-down card 3'));
    fireEvent.click(screen.getByRole('button', { name: 'Play Card' }));

    expect(handlePlayCards).toHaveBeenCalledExactlyOnceWith({
      source: 'faceDown',
      slotIndex: 2,
    });
  });

  test('says when the player has played all their cards', () => {
    renderHand({ cards: [], tableCards: EMPTY_TABLE });
    expect(
      screen.getByText("You've played all your cards"),
    ).toBeInTheDocument();
  });
});
