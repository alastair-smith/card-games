import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { confirmSwap } from '~/server/state/game/shithead/confirm-swap';
import { gameCodeSchema } from '~/types/game';
import { cardArrangementSchema } from '~/types/games/shithead';

export const confirmSwapMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema, arrangement: cardArrangementSchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await confirmSwap(input.code, userId, input.arrangement);
  });
