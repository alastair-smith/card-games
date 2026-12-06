import { z } from 'zod';
import {
  rankSchema,
  type StandardPlayingCard,
  SUITS,
  standardPlayingCardSchema,
} from '~/types/cards';
import { playerNameSchema, userIdSchema } from '~/types/entities';
import { playerColorSchema } from '~/utils/player-color';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export const HAND_SIZE = 3;

export const TABLE_SLOT_COUNT = 3;

export enum GameStage {
  LOBBY = 'LOBBY',
  SWAPPING = 'SWAPPING',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
}

export const gameStageSchema = z.enum(GameStage);

export enum TurnStep {
  PLAY = 'PLAY',
  DRAW = 'DRAW',
}

export const turnStepSchema = z.enum(TurnStep);

export const reactionEmojis = ['🐍', '🤡', '🪄', '👀', '⏰', '💀'] as const;

export const reactionEmojiSchema = z.enum(reactionEmojis);

export type ReactionEmoji = z.infer<typeof reactionEmojiSchema>;

const storedTableCardSlotSchema = z.object({
  faceUpCard: standardPlayingCardSchema.nullable(),
  faceDownCard: standardPlayingCardSchema.nullable(),
});

export const tableCardSlotSchema = z.object({
  faceUpCard: standardPlayingCardSchema.nullable(),
  hasFaceDownCard: z.boolean(),
});

export type TableCardSlot = z.infer<typeof tableCardSlotSchema>;

export type CardSwap = {
  handCard: StandardPlayingCard;
  faceUpCard: StandardPlayingCard;
};

/** Where a player's swaps leave their hand and face-up cards, in slot order. */
export const cardArrangementSchema = z.object({
  hand: z.array(standardPlayingCardSchema).length(HAND_SIZE),
  faceUpCards: z.array(standardPlayingCardSchema).length(TABLE_SLOT_COUNT),
});

export type CardArrangement = z.infer<typeof cardArrangementSchema>;

export const playSourceSchema = z.enum(['hand', 'faceUp', 'faceDown']);

export type PlaySource = z.infer<typeof playSourceSchema>;

/** A face-up or face-down play that can't go on the pile is picked up with it. */
export const handPlaySchema = z.discriminatedUnion('source', [
  z.object({
    source: playSourceSchema.extract(['hand', 'faceUp']),
    // One deck has one card of each rank per suit
    cards: z.array(standardPlayingCardSchema).min(1).max(SUITS.length),
  }),
  z.object({
    source: z.literal(playSourceSchema.enum.faceDown),
    slotIndex: z
      .int()
      .min(0)
      .max(TABLE_SLOT_COUNT - 1),
  }),
]);

export type HandPlay = z.infer<typeof handPlaySchema>;

export const finishingPositionSchema = z.literal([1, 2, 3, 4, 5]);

export type FinishingPosition = z.infer<typeof finishingPositionSchema>;

const playerSchema = z.object({
  id: userIdSchema,
  name: playerNameSchema,
  color: playerColorSchema,
  hand: z.array(standardPlayingCardSchema),
  tableCards: z.array(storedTableCardSlotSchema),
  isSwapConfirmed: z.boolean(),
  finishingPosition: finishingPositionSchema.nullable(),
});

const tableEventBaseSchema = z.object({
  number: z.int().min(1),
  playerId: userIdSchema,
});

const burnSchema = tableEventBaseSchema.extend({
  type: z.literal('burn'),
  rank: rankSchema,
  cardCount: z.int().min(1).max(SUITS.length),
});

export type Burn = z.infer<typeof burnSchema>;

// The card goes into the player's hand unseen, so everyone is told what it was
const faceDownPickUpSchema = tableEventBaseSchema.extend({
  type: z.literal('faceDownPickUp'),
  card: standardPlayingCardSchema,
});

/** The most recent event everyone is told about, numbered so each is announced once. */
export const tableEventSchema = z.discriminatedUnion('type', [
  burnSchema,
  faceDownPickUpSchema,
]);

export type TableEvent = z.infer<typeof tableEventSchema>;

// Once the game is over, everyone has a place, including the last player out
const finishedPlayerSchema = playerSchema.extend({
  finishingPosition: finishingPositionSchema,
});

export const gameStateSchema = z.discriminatedUnion('gameStage', [
  z.object({
    gameStage: z.literal(GameStage.LOBBY),
  }),
  z.object({
    gameStage: z.literal(GameStage.SWAPPING),
    players: z.array(playerSchema),
  }),
  z.object({
    gameStage: z.literal(GameStage.IN_PROGRESS),
    players: z.array(playerSchema),
    currentPlayerId: userIdSchema,
    turnStep: turnStepSchema,
    lastEvent: tableEventSchema.nullable(),
  }),
  z.object({
    gameStage: z.literal(GameStage.FINISHED),
    players: z.array(finishedPlayerSchema),
  }),
]);

export type GameState = z.infer<typeof gameStateSchema>;

export type SwappingState = Extract<
  GameState,
  { gameStage: GameStage.SWAPPING }
>;
export type InProgressState = Extract<
  GameState,
  { gameStage: GameStage.IN_PROGRESS }
>;
export type FinishedState = Extract<
  GameState,
  { gameStage: GameStage.FINISHED }
>;
export type ActiveGameState = SwappingState | InProgressState | FinishedState;

export type Player = z.infer<typeof playerSchema>;

export type FinishedPlayer = z.infer<typeof finishedPlayerSchema>;
