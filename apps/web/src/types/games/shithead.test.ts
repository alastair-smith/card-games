import { describe, expect, test } from 'vitest';
import { buildCard } from '~/test-utils/cards';
import { buildPlayer } from '~/test-utils/shithead';
import { Rank, SUITS } from '~/types/cards';
import type { UserId } from '~/types/entities';
import {
  GameStage,
  gameStateSchema,
  handPlaySchema,
  reactionEmojiSchema,
} from './shithead';

const FIRST_PLAYER_ID = '3f2b8c1e-7a4d-4e9b-9c6f-1d2e3a4b5c6d' as UserId;
const LAST_PLAYER_ID = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d' as UserId;

describe('gameStateSchema', () => {
  describe('finished game', () => {
    test('accepts a game where every player has a finishing position', () => {
      const result = gameStateSchema.safeParse({
        gameStage: GameStage.FINISHED,
        players: [
          buildPlayer({ id: FIRST_PLAYER_ID, finishingPosition: 1 }),
          buildPlayer({ id: LAST_PLAYER_ID, finishingPosition: 2 }),
        ],
      });

      expect(result.success).toBe(true);
    });

    test('rejects a game where a player has no finishing position', () => {
      const result = gameStateSchema.safeParse({
        gameStage: GameStage.FINISHED,
        players: [
          buildPlayer({ id: FIRST_PLAYER_ID, finishingPosition: 1 }),
          buildPlayer({ id: LAST_PLAYER_ID, finishingPosition: null }),
        ],
      });

      expect(result.success).toBe(false);
    });
  });
});

describe('handPlaySchema', () => {
  test('accepts the four cards of a rank', () => {
    const result = handPlaySchema.safeParse({
      source: 'hand',
      cards: SUITS.map((suit) => buildCard(Rank.NINE, suit)),
    });

    expect(result.success).toBe(true);
  });

  test('rejects more cards than a rank has', () => {
    const result = handPlaySchema.safeParse({
      source: 'hand',
      cards: [
        ...SUITS.map((suit) => buildCard(Rank.NINE, suit)),
        buildCard(Rank.NINE),
      ],
    });

    expect(result.success).toBe(false);
  });

  test('rejects a face-down slot beyond the table', () => {
    const result = handPlaySchema.safeParse({
      source: 'faceDown',
      slotIndex: 3,
    });

    expect(result.success).toBe(false);
  });
});

describe('reactionEmojiSchema', () => {
  test('accepts a Shithead reaction', () => {
    expect(reactionEmojiSchema.safeParse('🪄').success).toBe(true);
  });

  test('rejects a reaction only Yaniv has', () => {
    expect(reactionEmojiSchema.safeParse('🤔').success).toBe(false);
  });
});
