import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { pickUpPile } from '~/server/state/game/shithead/pick-up-pile';
import { gameCodeSchema } from '~/types/game';

export const pickUpPileMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await pickUpPile(input.code, userId);
  });
