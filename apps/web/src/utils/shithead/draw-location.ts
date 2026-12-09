import type { StandardPlayingCard } from '~/types/cards';
import { type TableCardSlot, TurnStep } from '~/types/games/shithead';
import { getPlaySource } from './play-source';
import { hasValidPlay } from './validation';

/** Where the player has to take cards from, rather than play from their hand. */
export type DrawLocation = 'deck' | 'discardPile';

/**
 * Takes the visible discard cards top-first, which always include the rank to
 * beat. The server still checks the draw.
 */
export function identifyDrawLocation({
  isPlayersTurn,
  turnStep,
  hand,
  tableCards,
  discardSize,
  visibleDiscardCards,
}: {
  isPlayersTurn: boolean;
  turnStep: TurnStep | null;
  hand: StandardPlayingCard[];
  tableCards: TableCardSlot[];
  discardSize: number;
  visibleDiscardCards: StandardPlayingCard[];
}): DrawLocation | null {
  if (!isPlayersTurn) return null;
  if (turnStep === TurnStep.DRAW) return 'deck';

  // Table cards that can't be played are picked up by playing them
  const isPlayingFromHand =
    getPlaySource({ cardCount: hand.length, tableCards }) === 'hand';
  if (
    turnStep === TurnStep.PLAY &&
    isPlayingFromHand &&
    discardSize > 0 &&
    !hasValidPlay(hand, visibleDiscardCards)
  ) {
    return 'discardPile';
  }

  return null;
}
