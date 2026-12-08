import type { StandardPlayingCard } from '~/types/cards';
import type { GameCode } from '~/types/game';

let deckCards: StandardPlayingCard[] = [];
// Top-first
let discardCards: StandardPlayingCard[] = [];

/**
 * In-memory stand-ins for `shitheadDeck` and `shitheadDiscard`, for tests to
 * pass to `vi.mock`. Call `reset` before each test.
 */
export const fakeShitheadStores = {
  reset: ({
    deck = [],
    discard = [],
  }: {
    deck?: StandardPlayingCard[];
    // Top-first
    discard?: StandardPlayingCard[];
  } = {}) => {
    deckCards = [...deck];
    discardCards = [...discard];
  },
  getDeck: () => deckCards,
  getDiscard: () => discardCards,
  deck: {
    createDeck: async (_code: GameCode, cards: StandardPlayingCard[]) => {
      deckCards = [...cards];
    },
    drawCard: async () => deckCards.shift() ?? null,
    drawCards: async (
      _code: GameCode,
      count: number,
      { errorOnNoCards }: { errorOnNoCards: boolean } = {
        errorOnNoCards: true,
      },
    ) => {
      if (count <= 0) return [];
      const drawnCards = deckCards.splice(0, count);
      if (errorOnNoCards && drawnCards.length < count) {
        throw new Error('Deck ran out of cards');
      }
      return drawnCards;
    },
    getDeckSize: async () => deckCards.length,
  },
  discard: {
    createDiscard: async () => {
      discardCards = [];
    },
    pushDiscard: async (
      _code: GameCode,
      card: StandardPlayingCard | StandardPlayingCard[],
    ) => {
      const cards = Array.isArray(card) ? card : [card];
      discardCards = [...[...cards].reverse(), ...discardCards];
    },
    drainDiscard: async () => {
      const drainedCards = discardCards;
      discardCards = [];
      return drainedCards;
    },
    getDiscardCards: async () => [...discardCards],
    getDiscardSize: async () => discardCards.length,
  },
};
