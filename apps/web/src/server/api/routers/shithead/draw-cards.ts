import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { drawCards } from '~/server/state/game/shithead/draw-cards';
import { gameCodeSchema } from '~/types/game';

export const drawCardsMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await drawCards(input.code, userId);
  });
