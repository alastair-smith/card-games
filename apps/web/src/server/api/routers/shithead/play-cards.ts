import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { playCards } from '~/server/state/game/shithead/play-cards';
import { gameCodeSchema } from '~/types/game';
import { handPlaySchema } from '~/types/games/shithead';

export const playCardsMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema, play: handPlaySchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await playCards(input.code, userId, input.play);
  });
