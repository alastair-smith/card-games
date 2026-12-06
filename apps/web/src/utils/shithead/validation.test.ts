import { describe, expect, test } from 'vitest';
import { buildCard } from '~/test-utils/cards';
import { Rank, Suit } from '~/types/cards';
import {
  canPlayRank,
  describePlayableCards,
  getRankToBeat,
  hasValidPlay,
  isBurn,
  isValidPlay,
} from './validation';

describe('getRankToBeat', () => {
  test('has nothing to beat on an empty pile', () => {
    expect(getRankToBeat([])).toBeNull();
  });

  test('is the top card', () => {
    expect(getRankToBeat([buildCard(Rank.NINE), buildCard(Rank.KING)])).toBe(
      Rank.NINE,
    );
  });

  test('looks under 5s', () => {
    expect(
      getRankToBeat([
        buildCard(Rank.FIVE),
        buildCard(Rank.FIVE, Suit.CLUBS),
        buildCard(Rank.JACK),
      ]),
    ).toBe(Rank.JACK);
  });

  test('has nothing to beat on a pile of only 5s', () => {
    expect(getRankToBeat([buildCard(Rank.FIVE)])).toBeNull();
  });
});

describe('canPlayRank', () => {
  test('plays any card on an empty pile', () => {
    expect(canPlayRank(Rank.THREE, [])).toBe(true);
  });

  test('plays a card that matches the rank to beat', () => {
    expect(canPlayRank(Rank.SIX, [buildCard(Rank.SIX)])).toBe(true);
  });

  test('plays a card that beats the rank to beat', () => {
    expect(canPlayRank(Rank.KING, [buildCard(Rank.SIX)])).toBe(true);
  });

  test('does not play a card lower than the rank to beat', () => {
    expect(canPlayRank(Rank.THREE, [buildCard(Rank.SIX)])).toBe(false);
  });

  test('plays an ace on a king', () => {
    expect(canPlayRank(Rank.ACE, [buildCard(Rank.KING)])).toBe(true);
  });

  test.each([Rank.TWO, Rank.FIVE, Rank.TEN])(
    'plays a %s on any card',
    (rank) => {
      expect(canPlayRank(rank, [buildCard(Rank.ACE)])).toBe(true);
    },
  );

  test('plays any card on a 2', () => {
    expect(canPlayRank(Rank.THREE, [buildCard(Rank.TWO)])).toBe(true);
  });

  test('plays any card on a pile of only 5s', () => {
    expect(canPlayRank(Rank.THREE, [buildCard(Rank.FIVE)])).toBe(true);
  });

  test('beats the card under a 5', () => {
    const pile = [buildCard(Rank.FIVE), buildCard(Rank.NINE)];

    expect(canPlayRank(Rank.EIGHT, pile)).toBe(false);
    expect(canPlayRank(Rank.NINE, pile)).toBe(true);
  });

  describe('7s', () => {
    test('plays a 7 where a 7 is normally valid', () => {
      expect(canPlayRank(Rank.SEVEN, [buildCard(Rank.FOUR)])).toBe(true);
    });

    test('does not play a 7 on a higher card', () => {
      expect(canPlayRank(Rank.SEVEN, [buildCard(Rank.EIGHT)])).toBe(false);
    });

    test('plays a 7 or lower on a 7', () => {
      const pile = [buildCard(Rank.SEVEN)];

      expect(canPlayRank(Rank.THREE, pile)).toBe(true);
      expect(canPlayRank(Rank.SEVEN, pile)).toBe(true);
    });

    test('does not play higher than a 7 on a 7', () => {
      expect(canPlayRank(Rank.EIGHT, [buildCard(Rank.SEVEN)])).toBe(false);
    });

    test('plays a 10 on a 7', () => {
      expect(canPlayRank(Rank.TEN, [buildCard(Rank.SEVEN)])).toBe(true);
    });

    test('carries a 7 through a 5', () => {
      const pile = [buildCard(Rank.FIVE), buildCard(Rank.SEVEN)];

      expect(canPlayRank(Rank.EIGHT, pile)).toBe(false);
      expect(canPlayRank(Rank.SIX, pile)).toBe(true);
    });

    test('lasts for one card', () => {
      const pile = [
        buildCard(Rank.THREE),
        buildCard(Rank.SEVEN),
        buildCard(Rank.FOUR),
      ];

      expect(canPlayRank(Rank.EIGHT, pile)).toBe(true);
    });
  });
});

describe('isValidPlay', () => {
  test('rejects playing no cards', () => {
    expect(isValidPlay([], [])).toBe(false);
  });

  test('plays several cards of the same rank', () => {
    expect(
      isValidPlay(
        [buildCard(Rank.NINE), buildCard(Rank.NINE, Suit.CLUBS)],
        [buildCard(Rank.SIX)],
      ),
    ).toBe(true);
  });

  test('rejects cards of different ranks', () => {
    expect(isValidPlay([buildCard(Rank.NINE), buildCard(Rank.TEN)], [])).toBe(
      false,
    );
  });

  test('rejects a card that cannot go on the pile', () => {
    expect(isValidPlay([buildCard(Rank.THREE)], [buildCard(Rank.SIX)])).toBe(
      false,
    );
  });
});

describe('hasValidPlay', () => {
  test('finds a card that can go on the pile', () => {
    expect(
      hasValidPlay(
        [buildCard(Rank.THREE), buildCard(Rank.KING)],
        [buildCard(Rank.SIX)],
      ),
    ).toBe(true);
  });

  test('finds no play when every card is too low', () => {
    expect(
      hasValidPlay(
        [buildCard(Rank.THREE), buildCard(Rank.FOUR)],
        [buildCard(Rank.SIX)],
      ),
    ).toBe(false);
  });
});

describe('describePlayableCards', () => {
  test.each([
    {
      pile: [Rank.KING],
      expected: 'Play a King or higher, or a non-7 magic card',
    },
    {
      pile: [Rank.EIGHT],
      expected: 'Play an 8 or higher, or a non-7 magic card',
    },
    {
      pile: [Rank.ACE],
      expected: 'Play an Ace or higher, or a non-7 magic card',
    },
    { pile: [Rank.SEVEN], expected: 'Play a 7 or lower, or any magic card' },
    {
      pile: [Rank.FIVE, Rank.NINE],
      expected: 'Play a 9 or higher, or a non-7 magic card',
    },
    { pile: [], expected: 'Play any card' },
  ])('says "$expected" on $pile', ({ pile, expected }) => {
    expect(describePlayableCards(pile.map((rank) => buildCard(rank)))).toBe(
      expected,
    );
  });
});

describe('isBurn', () => {
  test('does not burn an empty pile', () => {
    expect(isBurn([])).toBe(false);
  });

  test('burns on a 10', () => {
    expect(isBurn([buildCard(Rank.TEN), buildCard(Rank.KING)])).toBe(true);
  });

  test('burns on four of the same rank in a row', () => {
    expect(
      isBurn([
        buildCard(Rank.QUEEN, Suit.CLUBS),
        buildCard(Rank.QUEEN, Suit.DIAMONDS),
        buildCard(Rank.QUEEN, Suit.SPADES),
        buildCard(Rank.QUEEN, Suit.HEARTS),
        buildCard(Rank.THREE),
      ]),
    ).toBe(true);
  });

  test('does not burn on three of the same rank', () => {
    expect(
      isBurn([
        buildCard(Rank.QUEEN, Suit.CLUBS),
        buildCard(Rank.QUEEN, Suit.DIAMONDS),
        buildCard(Rank.QUEEN, Suit.SPADES),
        buildCard(Rank.THREE),
      ]),
    ).toBe(false);
  });

  test('does not count cards of the rank below a different rank', () => {
    expect(
      isBurn([
        buildCard(Rank.QUEEN, Suit.CLUBS),
        buildCard(Rank.QUEEN, Suit.DIAMONDS),
        buildCard(Rank.KING),
        buildCard(Rank.QUEEN, Suit.SPADES),
        buildCard(Rank.QUEEN, Suit.HEARTS),
      ]),
    ).toBe(false);
  });

  test('does not let 5s break a run', () => {
    expect(
      isBurn([
        buildCard(Rank.QUEEN, Suit.CLUBS),
        buildCard(Rank.QUEEN, Suit.DIAMONDS),
        buildCard(Rank.QUEEN, Suit.SPADES),
        buildCard(Rank.FIVE),
        buildCard(Rank.QUEEN, Suit.HEARTS),
      ]),
    ).toBe(true);
  });

  test('burns on four 5s', () => {
    expect(
      isBurn([
        buildCard(Rank.FIVE, Suit.CLUBS),
        buildCard(Rank.FIVE, Suit.DIAMONDS),
        buildCard(Rank.FIVE, Suit.SPADES),
        buildCard(Rank.FIVE, Suit.HEARTS),
      ]),
    ).toBe(true);
  });

  test('does not count other ranks under 5s towards a run of 5s', () => {
    expect(
      isBurn([
        buildCard(Rank.FIVE, Suit.CLUBS),
        buildCard(Rank.FIVE, Suit.DIAMONDS),
        buildCard(Rank.QUEEN),
        buildCard(Rank.FIVE, Suit.SPADES),
        buildCard(Rank.FIVE, Suit.HEARTS),
      ]),
    ).toBe(false);
  });
});
