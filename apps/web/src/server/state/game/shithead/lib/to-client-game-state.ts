import type { StandardPlayingCard } from '~/types/cards';
import type { UserId } from '~/types/entities';
import {
  type ActiveGameState,
  type FinishedPlayer,
  GameStage,
  type Player,
  type TableCardSlot,
  type TableEvent,
  type TurnStep,
} from '~/types/games/shithead';
import { getVisibleDiscardCards } from './get-visible-discard-cards';

export type ClientPlayer = Pick<
  Player,
  'id' | 'name' | 'color' | 'isSwapConfirmed' | 'finishingPosition'
> & {
  cardCount: number;
  tableCards: TableCardSlot[];
  isUser: boolean;
};

export type ClientFinishedPlayer = ClientPlayer &
  Pick<FinishedPlayer, 'finishingPosition'>;

export type ClientGameState = {
  hand: StandardPlayingCard[];
  // Top-first
  visibleDiscardCards: StandardPlayingCard[];
  discardSize: number;
  deckSize: number;
} & (
  | { gameStage: GameStage.SWAPPING; players: ClientPlayer[] }
  | {
      gameStage: GameStage.IN_PROGRESS;
      currentPlayerId: UserId;
      turnStep: TurnStep;
      lastEvent: TableEvent | null;
      players: ClientPlayer[];
    }
  | { gameStage: GameStage.FINISHED; players: ClientFinishedPlayer[] }
);

export const toTableCardSlot = ({
  faceUpCard,
  faceDownCard,
}: Player['tableCards'][number]): TableCardSlot => ({
  faceUpCard,
  hasFaceDownCard: faceDownCard !== null,
});

// Each field is listed rather than spread, so a new hidden field isn't sent by default
const toClientPlayer = (player: Player, userId: UserId): ClientPlayer => ({
  id: player.id,
  name: player.name,
  color: player.color,
  isSwapConfirmed: player.isSwapConfirmed,
  finishingPosition: player.finishingPosition,
  cardCount: player.hand.length,
  tableCards: player.tableCards.map(toTableCardSlot),
  isUser: player.id === userId,
});

/** Takes the discard pile top-first. */
export const toClientGameState = (
  rawState: ActiveGameState,
  userId: UserId,
  {
    discardCards,
    deckSize,
  }: { discardCards: StandardPlayingCard[]; deckSize: number },
): ClientGameState => {
  const requestingPlayer = rawState.players.find(
    (player) => player.id === userId,
  );

  if (!requestingPlayer) {
    throw new Error('Player not in game');
  }

  const clientView = {
    hand: requestingPlayer.hand,
    visibleDiscardCards: getVisibleDiscardCards(discardCards),
    discardSize: discardCards.length,
    deckSize,
  };

  switch (rawState.gameStage) {
    case GameStage.SWAPPING:
      return {
        ...clientView,
        gameStage: rawState.gameStage,
        players: rawState.players.map((player) =>
          toClientPlayer(player, userId),
        ),
      };
    case GameStage.IN_PROGRESS:
      return {
        ...clientView,
        gameStage: rawState.gameStage,
        currentPlayerId: rawState.currentPlayerId,
        turnStep: rawState.turnStep,
        lastEvent: rawState.lastEvent,
        players: rawState.players.map((player) =>
          toClientPlayer(player, userId),
        ),
      };
    case GameStage.FINISHED:
      return {
        ...clientView,
        gameStage: rawState.gameStage,
        players: rawState.players.map((player) => ({
          ...toClientPlayer(player, userId),
          // Repeated so the type keeps the position a finished player always has
          finishingPosition: player.finishingPosition,
        })),
      };
  }
};
