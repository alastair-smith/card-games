import { z } from 'zod';
import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { standardPlayingCardSchema } from '~/types/cards';
import { emojiReactionIdSchema, userIdSchema } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  type ActiveGameState,
  gameStateSchema,
  reactionEmojiSchema,
} from '~/types/games/shithead';
import emitter from './emitter';

export const shitheadStateMessageSchema = z.object({
  state: gameStateSchema,
  // Top-first
  discardCards: z.array(standardPlayingCardSchema),
  deckSize: z.number(),
});

export type ShitheadStateMessage = z.infer<typeof shitheadStateMessageSchema>;

export const getShitheadChannel = (
  code: GameCode | '*',
): `shithead:${GameCode | '*'}` => `shithead:${code}`;

export const publishShitheadState = async (
  code: GameCode,
  state: ActiveGameState,
) => {
  const [discardCards, deckSize] = await Promise.all([
    shitheadDiscard.getDiscardCards(code),
    shitheadDeck.getDeckSize(code),
  ]);

  emitter.emit(
    getShitheadChannel(code),
    shitheadStateMessageSchema.parse({ state, discardCards, deckSize }),
  );
};

// Separate from the shared emoji channel, as Shithead has its own reactions
export const getShitheadEmojiChannel = (
  code: GameCode,
): `shithead-emoji:${GameCode}` => `shithead-emoji:${code}`;

export const shitheadEmojiMessageSchema = z.object({
  emoji: reactionEmojiSchema,
  targetPlayerId: userIdSchema,
  id: emojiReactionIdSchema,
});

export type ShitheadEmojiMessage = z.infer<typeof shitheadEmojiMessageSchema>;

export const publishShitheadEmoji = (
  code: GameCode,
  message: ShitheadEmojiMessage,
) => {
  emitter.emit(
    getShitheadEmojiChannel(code),
    shitheadEmojiMessageSchema.parse(message),
  );
};
