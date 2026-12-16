import { z } from 'zod';
import type { PlayerColor } from '~/utils/player-color';
import type { Branded } from './brand';
import type { StandardPlayingCard } from './cards';
import type { PlayerName, UserId } from './entities';

export enum GameType {
  HIGH_CARD = 'HIGH_CARD',
  BLOB = 'BLOB',
  SHITHEAD = 'SHITHEAD',
  FOOL = 'FOOL',
  YANIV = 'YANIV',
}

export const gameTypeSchema = z.enum(GameType);

export const gameURL = {
  HIGH_CARD: '/high-card',
  BLOB: '/blob',
  SHITHEAD: '/shithead',
  FOOL: '/fool',
  YANIV: '/yaniv',
} as const satisfies Record<GameType, string>;

export const gameDisplayName = {
  HIGH_CARD: 'High Card',
  BLOB: 'Blob',
  SHITHEAD: 'Shithead',
  FOOL: 'Fool',
  YANIV: 'Yaniv',
} as const satisfies Record<GameType, string>;

export const gameSummary = {
  HIGH_CARD:
    'High Card is a simple luck-based game where the player with the highest card wins.',
  BLOB: 'Predict how many hands you will win in this trumps-like game.',
  SHITHEAD:
    'Try to get rid of all your cards and avoid picking up the discard pile.',
  FOOL: 'Gang up on other players to rid yourself of all your cards.',
  YANIV: 'Win hands of 7 points or under and call Yaniv!',
} as const satisfies Record<GameType, string>;

export type GameCode = Branded<string, 'GameCode'>;

export const GAME_CODE_LENGTH = 6;

export const GAME_CODE_CHARSET = 'ABCDEFGHIJKLMNPQRSTUVWXYZ123456789';

export const gameCodeSchema = z
  .string('Game code is missing!')
  .trim()
  .length(GAME_CODE_LENGTH, `Must be ${GAME_CODE_LENGTH} characters long.`)
  .toUpperCase()
  .regex(
    new RegExp(`^[${GAME_CODE_CHARSET}]*$`),
    'Must only include letters and numbers.',
  )
  .transform((code: string) => code as GameCode);

export enum GameStatus {
  LOADING = 'LOADING',
  LOBBY = 'LOBBY',
  IN_PROGRESS = 'IN_PROGRESS',
  FINISHED = 'FINISHED',
}

export const gameStatusSchema = z.enum(GameStatus);

export enum GameUpdate {
  KICKED = 'KICKED',
  LEFT_GAME = 'LEFT_GAME',
  GAME_NOT_FOUND = 'GAME_NOT_FOUND',
  LOBBY_FULL = 'LOBBY_FULL',
  LOBBY_UPDATE = 'LOBBY_UPDATE',
  GAME_STATE_UPDATE = 'GAME_STATE_UPDATE',
  FINISHED = 'FINISHED',
  EMOJI_REACTION = 'EMOJI_REACTION',
}

export const gameUpdateSchema = z.enum(GameUpdate);

export type Player = {
  id: UserId;
  name: PlayerName;
  color: PlayerColor;
  isReady: boolean;
  isUser: boolean;
  isHost: boolean;
};

export type HighCardGameState = {
  winnners: {
    name: PlayerName;
    isPlayer: boolean;
    card: StandardPlayingCard;
  }[];
  hands: {
    player: PlayerName;
    playerId: UserId;
    card: StandardPlayingCard | null;
    isUser: boolean;
  }[];
};

export const reactionEmojiSchema = z.enum([
  '🐍',
  '🤡',
  '🤔',
  '🪄',
  '👀',
  '⏰',
  '💀',
]);
export type ReactionEmoji = z.infer<typeof reactionEmojiSchema>;
export const reactionEmojis = [
  '🐍',
  '🤡',
  '🤔',
  '👀',
  '⏰',
  '💀',
] as const satisfies ReactionEmoji[];
export type SystemEmoji = '🍀' | '📢';
