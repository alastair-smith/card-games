import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { triggerEmojiState } from '~/server/state/game/high-card/trigger-emoji';
import { gameCodeSchema, reactionEmojiSchema } from '~/types/game';

export const triggerEmojiMutation = protectedProcedure
  .input(
    z.object({
      code: gameCodeSchema,
      emoji: reactionEmojiSchema,
    }),
  )
  .mutation(async ({ input, ctx }) => {
    await triggerEmojiState(input.code, input.emoji, ctx.userId);
  });
