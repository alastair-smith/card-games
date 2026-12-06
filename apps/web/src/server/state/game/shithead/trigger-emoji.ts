import { randomUUID } from 'node:crypto';
import { TRPCError } from '@trpc/server';
import { getLobby } from '~/server/data/lobby';
import { publishShitheadEmoji } from '~/server/events/shithead';
import type { EmojiReactionId, UserId } from '~/types/entities';
import { type GameCode, GameType } from '~/types/game';
import type { ReactionEmoji } from '~/types/games/shithead';

export const triggerEmoji = async (
  code: GameCode,
  emoji: ReactionEmoji,
  userId: UserId,
) => {
  const lobby = await getLobby({ code });

  if (
    lobby?.type !== GameType.SHITHEAD ||
    !lobby.players.some(({ id }) => id === userId)
  ) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You are not in this game.',
    });
  }

  publishShitheadEmoji(code, {
    emoji,
    targetPlayerId: userId,
    id: randomUUID() as EmojiReactionId,
  });
};
