import { describe, expect, test } from 'vitest';
import { Rank, Suit } from '~/types/cards';
import type { PlayerName, UserId } from '~/types/entities';
import { describeTableEvent } from './table-event';

const PLAYER_ID = 'user-1' as UserId;
const alice = { name: 'Alice' as PlayerName, isUser: false };
const you = { name: 'Alice' as PlayerName, isUser: true };

const burn = (rank: Rank, cardCount: number) => ({
  type: 'burn' as const,
  number: 1,
  playerId: PLAYER_ID,
  rank,
  cardCount,
});

const faceDownPickUp = {
  type: 'faceDownPickUp' as const,
  number: 1,
  playerId: PLAYER_ID,
  card: { suit: Suit.CLUBS, rank: Rank.FOUR },
};

describe('describeTableEvent', () => {
  describe('burning', () => {
    test.each([
      { rank: Rank.TEN, cardCount: 1, burnedWith: 'a 10' },
      { rank: Rank.TEN, cardCount: 2, burnedWith: 'two 10s' },
      { rank: Rank.THREE, cardCount: 4, burnedWith: 'four 3s' },
      { rank: Rank.EIGHT, cardCount: 4, burnedWith: 'four 8s' },
      { rank: Rank.JACK, cardCount: 4, burnedWith: 'four Jacks' },
    ])(
      'says the pile burns with $burnedWith',
      ({ rank, cardCount, burnedWith }) => {
        expect(describeTableEvent(burn(rank, cardCount), alice)).toBe(
          `Alice burns the discard pile with ${burnedWith}`,
        );
      },
    );

    test('says you burn when it was you', () => {
      expect(describeTableEvent(burn(Rank.TEN, 1), you)).toBe(
        'You burn the discard pile with a 10',
      );
    });
  });

  describe('turning over a face-down card that can’t be played', () => {
    test('says which card it was', () => {
      expect(describeTableEvent(faceDownPickUp, alice)).toBe(
        'Alice turned over the Four of Clubs and picked up the discard pile',
      );
    });

    test('says you turned it over when it was you', () => {
      expect(describeTableEvent(faceDownPickUp, you)).toBe(
        'You turned over the Four of Clubs and picked up the discard pile',
      );
    });
  });
});
