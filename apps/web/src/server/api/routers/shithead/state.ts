import {
  context as otelContext,
  propagation,
  type SpanContext,
  trace,
} from '@opentelemetry/api';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { protectedProcedure } from '~/server/api/trpc';
import { shitheadDeck } from '~/server/data/deck';
import { shitheadDiscard } from '~/server/data/discard';
import { shitheadLobbySchema } from '~/server/data/lobby';
import { getShitheadState } from '~/server/data/shithead';
import emitter from '~/server/events/emitter';
import { getEmojiChannel } from '~/server/events/emoji';
import { getLobbyChannel } from '~/server/events/lobby';
import {
  getShitheadChannel,
  shitheadStateMessageSchema,
} from '~/server/events/shithead';
import { joinGame } from '~/server/state/game/shithead/join-game';
import {
  type ClientGameState,
  toClientGameState,
} from '~/server/state/game/shithead/lib/to-client-game-state';
import { setGameAttributes } from '~/telemetry/attributes';
import type { EmojiReactionId, UserId } from '~/types/entities';
import {
  GameUpdate,
  gameCodeSchema,
  type Player,
  type ReactionEmoji,
  type SystemEmoji,
} from '~/types/game';
import { GameStage } from '~/types/games/shithead';
import { logger } from '~/utils/logger';

const TICK_RATE_MS = 100;

const tracer = trace.getTracer('card-games-subscriptions');

type EmojiReactionPayload = {
  emoji: ReactionEmoji | SystemEmoji;
  targetPlayerId: UserId;
  id: EmojiReactionId;
};

type StateSubscriptionData =
  | {
      update:
        | GameUpdate.KICKED
        | GameUpdate.LEFT_GAME
        | GameUpdate.GAME_NOT_FOUND
        | GameUpdate.LOBBY_FULL;
    }
  | {
      update: GameUpdate.LOBBY_UPDATE;
      players: Player[];
    }
  | {
      update: GameUpdate.GAME_STATE_UPDATE | GameUpdate.FINISHED;
      state: ClientGameState;
    }
  | {
      update: GameUpdate.EMOJI_REACTION;
      payload: EmojiReactionPayload;
    };

type StateSubscription = StateSubscriptionData & {
  _trace?: string | undefined;
};

type QueuedMessage = {
  data: StateSubscriptionData;
  emitContext: SpanContext | undefined;
};

const toGameStateUpdate = (
  state: ClientGameState,
): Extract<StateSubscriptionData, { state: ClientGameState }> => ({
  update:
    state.gameStage === GameStage.FINISHED
      ? GameUpdate.FINISHED
      : GameUpdate.GAME_STATE_UPDATE,
  state,
});

export const shitheadStateSubscription = protectedProcedure
  .input(
    z.object({
      code: gameCodeSchema,
    }),
  )
  .subscription(async function* ({
    input: { code },
    ctx: { userId, signal },
  }): AsyncGenerator<StateSubscription> {
    const messageQueue: QueuedMessage[] = [];
    let hasJoinedLobby = false;

    function lobbyHandler(message: unknown) {
      if (!hasJoinedLobby) return;

      const emitContext = trace.getSpanContext(otelContext.active());
      const messageData = shitheadLobbySchema.safeParse(message);

      if (!messageData.success) {
        logger.error(
          new Error('Invalid message format for Shithead lobby', {
            cause: messageData.error,
          }),
        );
        return;
      }

      if (!messageData.data.players.some((player) => player.id === userId)) {
        messageQueue.push({ data: { update: GameUpdate.KICKED }, emitContext });
        return;
      }

      const players = messageData.data.players.map((player) => ({
        ...player,
        isHost: player.id === messageData.data.host,
        isUser: player.id === userId,
      }));
      messageQueue.push({
        data: { update: GameUpdate.LOBBY_UPDATE, players },
        emitContext,
      });
    }

    function gameHandler(message: unknown) {
      const emitContext = trace.getSpanContext(otelContext.active());
      const messageData = shitheadStateMessageSchema.safeParse(message);

      if (!messageData.success) {
        logger.error(
          new Error('Invalid message format for Shithead game', {
            cause: messageData.error,
          }),
        );
        return;
      }

      const { state, discardCards, deckSize } = messageData.data;
      if (state.gameStage === GameStage.LOBBY) return;
      if (!state.players.some((player) => player.id === userId)) return;

      messageQueue.push({
        data: toGameStateUpdate(
          toClientGameState(state, userId, { discardCards, deckSize }),
        ),
        emitContext,
      });
    }

    function emojiHandler(payload: EmojiReactionPayload) {
      const emitContext = trace.getSpanContext(otelContext.active());
      messageQueue.push({
        data: { update: GameUpdate.EMOJI_REACTION, payload },
        emitContext,
      });
    }

    const lobbyChannel = getLobbyChannel(code);
    const gameChannel = getShitheadChannel(code);
    const emojiChannel = getEmojiChannel(code);

    emitter.on(lobbyChannel, lobbyHandler);
    emitter.on(gameChannel, gameHandler);
    emitter.on(emojiChannel, emojiHandler);

    try {
      const rawState = await getShitheadState({ code });

      if (!rawState) {
        yield { update: GameUpdate.GAME_NOT_FOUND };
        return;
      }

      if (rawState.gameStage === GameStage.LOBBY) {
        const lobbyData = await joinGame({ code, userId });
        hasJoinedLobby = true;

        yield lobbyData;

        if (lobbyData.update !== GameUpdate.LOBBY_UPDATE) {
          return;
        }
      } else {
        if (!rawState.players.some((player) => player.id === userId)) {
          yield { update: GameUpdate.GAME_NOT_FOUND };
          return;
        }

        const [discardCards, deckSize] = await Promise.all([
          shitheadDiscard.getDiscardCards(code),
          shitheadDeck.getDeckSize(code),
        ]);
        const initialUpdate = toGameStateUpdate(
          toClientGameState(rawState, userId, { discardCards, deckSize }),
        );

        yield initialUpdate;

        if (initialUpdate.update === GameUpdate.FINISHED) {
          return;
        }
      }

      while (!signal?.aborted) {
        const queued = messageQueue.shift();
        if (!queued) {
          await new Promise((resolve) => setTimeout(resolve, TICK_RATE_MS));
          continue;
        }

        const { data, emitContext } = queued;
        const deliverParentCtx = emitContext
          ? trace.setSpan(
              otelContext.active(),
              trace.wrapSpanContext(emitContext),
            )
          : otelContext.active();
        const deliverSpan = tracer.startSpan(
          'subscription.deliver',
          {},
          deliverParentCtx,
        );
        try {
          await setGameAttributes(deliverSpan, code, userId);
          const carrier: Record<string, string> = {};
          propagation.inject(
            trace.setSpan(otelContext.active(), deliverSpan),
            carrier,
          );

          yield { ...data, _trace: carrier.traceparent };
        } finally {
          deliverSpan.end();
        }

        if (data.update === GameUpdate.FINISHED) {
          return;
        }
      }
    } catch (error) {
      const subscriptionError = new TRPCError({
        message: 'Error in Shithead subscription',
        code: 'INTERNAL_SERVER_ERROR',
        cause: error,
      });
      logger.error(subscriptionError);
      throw subscriptionError;
    } finally {
      emitter.off(lobbyChannel, lobbyHandler);
      emitter.off(gameChannel, gameHandler);
      emitter.off(emojiChannel, emojiHandler);
    }
  });
