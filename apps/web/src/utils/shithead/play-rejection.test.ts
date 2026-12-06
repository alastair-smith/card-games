import { describe, expect, test } from 'vitest';
import { buildCard } from '~/test-utils/cards';
import { Rank, Suit } from '~/types/cards';
import { getPlayRejection } from './play-rejection';

const onAKing = {
  faceUpCards: [],
  visibleDiscardCards: [buildCard(Rank.KING)],
};

describe('getPlayRejection', () => {
  test('allows a hand card that can go on the pile', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        play: { source: 'hand', cards: [buildCard(Rank.ACE)] },
      }),
    ).toBeNull();
  });

  test('refuses a hand card that can’t go on the pile', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        play: { source: 'hand', cards: [buildCard(Rank.THREE)] },
      }),
    ).toBe('Play a King or higher, or a non-7 magic card');
  });

  test('refuses cards of different ranks played together', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        play: {
          source: 'hand',
          cards: [buildCard(Rank.ACE), buildCard(Rank.KING, Suit.SPADES)],
        },
      }),
    ).toBe('Cards played together must be the same rank');
  });

  test('refuses a face-up card that can’t go on the pile when another can', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        faceUpCards: [buildCard(Rank.THREE), buildCard(Rank.ACE)],
        play: { source: 'faceUp', cards: [buildCard(Rank.THREE)] },
      }),
    ).toBe('Play a face-up card that can go on the pile');
  });

  test('allows a face-up card that can’t go on the pile when none can, to pick up with', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        faceUpCards: [buildCard(Rank.THREE), buildCard(Rank.FOUR)],
        play: { source: 'faceUp', cards: [buildCard(Rank.THREE)] },
      }),
    ).toBeNull();
  });

  test('allows any face-down card, as it’s played blind', () => {
    expect(
      getPlayRejection({
        ...onAKing,
        play: { source: 'faceDown', slotIndex: 0 },
      }),
    ).toBeNull();
  });
});
