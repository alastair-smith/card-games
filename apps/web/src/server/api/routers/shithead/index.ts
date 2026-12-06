import { createTRPCRouter } from '~/server/api/trpc';
import { confirmSwapMutation } from './confirm-swap';
import { drawCardsMutation } from './draw-cards';
import { pickUpPileMutation } from './pick-up-pile';
import { playCardsMutation } from './play-cards';
import { startGameMutation } from './start-game';
import { shitheadStateSubscription } from './state';
import { swapCardsMutation } from './swap-cards';
import { triggerEmojiMutation } from './trigger-emoji';

export const shitheadRouter = createTRPCRouter({
  state: shitheadStateSubscription,
  startGame: startGameMutation,
  swapCards: swapCardsMutation,
  confirmSwap: confirmSwapMutation,
  playCards: playCardsMutation,
  drawCards: drawCardsMutation,
  pickUpPile: pickUpPileMutation,
  triggerEmoji: triggerEmojiMutation,
});
