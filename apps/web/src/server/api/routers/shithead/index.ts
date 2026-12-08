import { createTRPCRouter } from '~/server/api/trpc';
import { confirmSwapMutation } from './confirm-swap';
import { startGameMutation } from './start-game';
import { shitheadStateSubscription } from './state';

export const shitheadRouter = createTRPCRouter({
  state: shitheadStateSubscription,
  startGame: startGameMutation,
  confirmSwap: confirmSwapMutation,
});
