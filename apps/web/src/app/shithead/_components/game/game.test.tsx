import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { stubBrowserApis } from '~/test-utils/browser';
import { buildClientPlayer } from '~/test-utils/shithead';
import { Rank, Suit } from '~/types/cards';
import type { PlayerName, UserId } from '~/types/entities';
import { GameStage, TurnStep } from '~/types/games/shithead';
import Game from '.';

vi.mock('~/components/layout/game-layout', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const noop = () => {};

const buildPlayers = ({
  turnIndex = null,
  isUserSwapConfirmed = true,
}: {
  turnIndex?: number | null;
  isUserSwapConfirmed?: boolean;
}) =>
  (['Alice', 'Bob', 'Carol'] as PlayerName[]).map((name, index) => ({
    ...buildClientPlayer({
      id: String(index + 1) as UserId,
      name,
      isUser: index === 0,
      isSwapConfirmed: index === 0 ? isUserSwapConfirmed : true,
    }),
    isPlayersTurn: index === turnIndex,
  }));

const baseProps: ComponentProps<typeof Game> = {
  gameStage: GameStage.IN_PROGRESS,
  turnStep: TurnStep.PLAY,
  lastEvent: null,
  players: buildPlayers({ turnIndex: 1 }),
  deckSize: 20,
  discardSize: 0,
  visibleDiscardCards: [],
  drawLocation: null,
  hand: <div>Your cards</div>,
  onEmojiClick: noop,
  onDeckClick: async () => {},
  onDiscardPileClick: async () => {},
};

const pileWithCards = {
  discardSize: 3,
  visibleDiscardCards: [{ suit: Suit.HEARTS, rank: Rank.EIGHT }],
};

const queryPickUpButton = () =>
  screen.queryByRole('button', {
    name: /^Pick up the discard pile/,
    hidden: true,
  });

const getHandTab = () => screen.getByRole('tab', { name: /Hand/ });

const getTableTab = () => screen.getByRole('tab', { name: /Table/ });

describe('Game', () => {
  beforeEach(() => stubBrowserApis());
  afterEach(() => vi.unstubAllGlobals());

  test('shows every player’s cards on the table', () => {
    render(<Game {...baseProps} />);
    const players = within(screen.getByRole('list', { name: 'Players' }));
    expect(players.getAllByRole('listitem')).toHaveLength(3);
    expect(players.getByText('Carol')).toBeInTheDocument();
  });

  test('marks the player whose turn it is', () => {
    render(<Game {...baseProps} />);
    const currentPlayer = screen
      .getAllByRole('listitem')
      .find((item) => item.getAttribute('aria-current') === 'step');
    expect(currentPlayer).toHaveTextContent('Bob');
  });

  test('shows the hand in its own tab', () => {
    render(<Game {...baseProps} />);
    expect(
      within(
        screen.getByRole('tabpanel', { name: /Hand/, hidden: true }),
      ).getByText('Your cards'),
    ).toBeInTheDocument();
  });

  describe('your move', () => {
    test('marks the Hand tab on your turn', () => {
      render(<Game {...baseProps} players={buildPlayers({ turnIndex: 0 })} />);
      expect(getHandTab()).toHaveTextContent('your move');
    });

    test('does not mark the Hand tab on another player’s turn', () => {
      render(<Game {...baseProps} />);
      expect(getHandTab()).not.toHaveTextContent('your move');
    });

    test('marks the Hand tab while you still need to swap', () => {
      render(
        <Game
          {...baseProps}
          gameStage={GameStage.SWAPPING}
          players={buildPlayers({ isUserSwapConfirmed: false })}
        />,
      );
      expect(getHandTab()).toHaveTextContent('your move');
    });

    test('does not mark the Hand tab once you have confirmed your swaps', () => {
      render(
        <Game
          {...baseProps}
          gameStage={GameStage.SWAPPING}
          players={buildPlayers({ isUserSwapConfirmed: true })}
        />,
      );
      expect(getHandTab()).not.toHaveTextContent('your move');
    });

    test('stops marking the Hand tab once you are on it', () => {
      render(<Game {...baseProps} players={buildPlayers({ turnIndex: 0 })} />);
      fireEvent.mouseDown(getHandTab());
      expect(getHandTab()).not.toHaveTextContent('your move');
    });

    test('moves you to the table once you have played', () => {
      const { rerender } = render(
        <Game {...baseProps} players={buildPlayers({ turnIndex: 0 })} />,
      );
      fireEvent.mouseDown(getHandTab());

      rerender(
        <Game {...baseProps} players={buildPlayers({ turnIndex: 1 })} />,
      );

      expect(getTableTab()).toHaveAttribute('aria-selected', 'true');
    });

    test('keeps you on the hand while it is still your turn', () => {
      const { rerender } = render(
        <Game {...baseProps} players={buildPlayers({ turnIndex: 0 })} />,
      );
      fireEvent.mouseDown(getHandTab());

      rerender(
        <Game
          {...baseProps}
          {...pileWithCards}
          players={buildPlayers({ turnIndex: 0 })}
        />,
      );

      expect(getHandTab()).toHaveAttribute('aria-selected', 'true');
    });

    test('moves you to the table once you have confirmed your swaps', () => {
      const swappingProps = {
        ...baseProps,
        gameStage: GameStage.SWAPPING as const,
      };
      const { rerender } = render(
        <Game
          {...swappingProps}
          players={buildPlayers({ isUserSwapConfirmed: false })}
        />,
      );
      fireEvent.mouseDown(getHandTab());

      rerender(
        <Game
          {...swappingProps}
          players={buildPlayers({ isUserSwapConfirmed: true })}
        />,
      );

      expect(getTableTab()).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('drawing from the deck', () => {
    test('marks the Table tab, not the Hand tab, when you have to draw', () => {
      render(
        <Game
          {...baseProps}
          turnStep={TurnStep.DRAW}
          drawLocation='deck'
          players={buildPlayers({ turnIndex: 0 })}
        />,
      );
      fireEvent.mouseDown(getHandTab());
      expect(getHandTab()).not.toHaveTextContent('your move');
      expect(getTableTab()).toHaveTextContent('your move');
    });

    test('moves you to the table once you have played and have to draw', () => {
      const { rerender } = render(
        <Game {...baseProps} players={buildPlayers({ turnIndex: 0 })} />,
      );
      fireEvent.mouseDown(getHandTab());

      rerender(
        <Game
          {...baseProps}
          turnStep={TurnStep.DRAW}
          drawLocation='deck'
          players={buildPlayers({ turnIndex: 0 })}
        />,
      );

      expect(getTableTab()).toHaveAttribute('aria-selected', 'true');
    });

    test('draws from the deck when you have to draw', () => {
      const handleDeckClick = vi.fn().mockResolvedValue(undefined);
      render(
        <Game
          {...baseProps}
          turnStep={TurnStep.DRAW}
          drawLocation='deck'
          players={buildPlayers({ turnIndex: 0 })}
          onDeckClick={handleDeckClick}
        />,
      );

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Draw from the deck, 20 cards left',
          hidden: true,
        }),
      );

      expect(handleDeckClick).toHaveBeenCalledOnce();
    });
  });

  describe('picking up the discard pile', () => {
    test('picks up the pile when you cannot play', () => {
      const handleDiscardPileClick = vi.fn().mockResolvedValue(undefined);
      render(
        <Game
          {...baseProps}
          {...pileWithCards}
          drawLocation='discardPile'
          players={buildPlayers({ turnIndex: 0 })}
          onDiscardPileClick={handleDiscardPileClick}
        />,
      );

      fireEvent.click(
        screen.getByRole('button', {
          name: /^Pick up the discard pile/,
          hidden: true,
        }),
      );

      expect(handleDiscardPileClick).toHaveBeenCalledOnce();
    });

    test('can’t pick up while you can play from your hand', () => {
      render(
        <Game
          {...baseProps}
          {...pileWithCards}
          players={buildPlayers({ turnIndex: 0 })}
        />,
      );
      expect(queryPickUpButton()).not.toBeInTheDocument();
    });

    test('can’t pick up on another player’s turn', () => {
      render(<Game {...baseProps} {...pileWithCards} />);
      expect(queryPickUpButton()).not.toBeInTheDocument();
    });

    test('can’t pick up while swapping', () => {
      render(
        <Game
          {...baseProps}
          {...pileWithCards}
          gameStage={GameStage.SWAPPING}
          players={buildPlayers({ isUserSwapConfirmed: false })}
        />,
      );
      expect(queryPickUpButton()).not.toBeInTheDocument();
    });
  });

  test('offers the Shithead emoji reactions', () => {
    const handleEmojiClick = vi.fn();
    render(<Game {...baseProps} onEmojiClick={handleEmojiClick} />);
    fireEvent.click(screen.getByRole('button', { name: '🪄' }));
    expect(handleEmojiClick).toHaveBeenCalledExactlyOnceWith('🪄');
  });
});
