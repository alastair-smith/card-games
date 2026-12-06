import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { swapCards } from '~/server/state/game/shithead/swap-cards';
import { gameCodeSchema } from '~/types/game';
import { cardSwapSchema } from '~/types/games/shithead';

export const swapCardsMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema, swap: cardSwapSchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await swapCards(input.code, userId, input.swap);
  });
