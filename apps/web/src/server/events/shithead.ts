import { z } from 'zod';
import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { standardPlayingCardSchema } from '~/types/cards';
import type { GameCode } from '~/types/game';
import { type ActiveGameState, gameStateSchema } from '~/types/games/shithead';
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
