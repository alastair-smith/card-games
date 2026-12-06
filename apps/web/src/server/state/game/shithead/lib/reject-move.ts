import { TRPCError } from '@trpc/server';

/** A move the rules or the game's stage don't allow, with a message to show the player. */
export const rejectMove = (message: string) =>
  new TRPCError({ code: 'BAD_REQUEST', message });
