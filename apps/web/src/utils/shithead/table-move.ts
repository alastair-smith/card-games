import type { StandardPlayingCard } from '~/types/cards';
import { type TableCardSlot, TurnStep } from '~/types/games/shithead';
import { getPlaySource } from './play-source';
import { hasValidPlay } from './validation';

/** A move the player makes on the deck or discard pile rather than from their hand. */
export type TableMove = 'draw' | 'pickUp';

/**
 * Takes the visible discard cards top-first, which always include the rank to
 * beat. The server still checks the move.
 */
export function getTableMove({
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
}): TableMove | null {
  if (!isPlayersTurn) return null;
  if (turnStep === TurnStep.DRAW) return 'draw';

  // Table cards that can't be played are picked up by playing them
  const isPlayingFromHand =
    getPlaySource({ cardCount: hand.length, tableCards }) === 'hand';
  if (
    turnStep === TurnStep.PLAY &&
    isPlayingFromHand &&
    discardSize > 0 &&
    !hasValidPlay(hand, visibleDiscardCards)
  ) {
    return 'pickUp';
  }

  return null;
}
