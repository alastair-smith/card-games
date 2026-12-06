import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { triggerEmoji } from '~/server/state/game/shithead/trigger-emoji';
import { gameCodeSchema } from '~/types/game';
import { reactionEmojiSchema } from '~/types/games/shithead';

export const triggerEmojiMutation = protectedProcedure
  .input(z.object({ code: gameCodeSchema, emoji: reactionEmojiSchema }))
  .mutation(async ({ input, ctx: { userId } }) => {
    await triggerEmoji(input.code, input.emoji, userId);
  });
