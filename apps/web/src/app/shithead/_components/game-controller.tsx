'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from '~/components/ui/toast';
import type { ClientGameState } from '~/server/state/game/shithead/lib/to-client-game-state';
import { useTRPC } from '~/trpc/react';
import type { EmojiReactionId, UserId } from '~/types/entities';
import type { GameCode, ReactionEmoji, SystemEmoji } from '~/types/game';
import {
  type CardArrangement,
  GameStage,
  type HandPlay,
  TurnStep,
} from '~/types/games/shithead';
import { identifyDrawLocation } from '~/utils/shithead/draw-location';
import { getPlayRejection } from '~/utils/shithead/play-rejection';
import Game from './game';
import GameOver from './game-over';
import { Hand } from './hand';

type Props = {
  code: GameCode;
  gameState: ClientGameState;
  reactions: Record<
    UserId,
    { emoji: ReactionEmoji | SystemEmoji; id: EmojiReactionId }
  >;
};

const showError = (error: { message: string }) => toast.error(error.message);

export default function ShitheadGameController({
  code,
  gameState,
  reactions,
}: Props) {
  const trpc = useTRPC();
  const confirmSwapMutation = useMutation(
    trpc.shithead.confirmSwap.mutationOptions({ onError: showError }),
  );
  const playCardsMutation = useMutation(
    trpc.shithead.playCards.mutationOptions({ onError: showError }),
  );
  const drawCardsMutation = useMutation(
    trpc.shithead.drawCards.mutationOptions({ onError: showError }),
  );
  const pickUpPileMutation = useMutation(
    trpc.shithead.pickUpPile.mutationOptions({ onError: showError }),
  );
  const triggerEmojiMutation = useMutation(
    trpc.lobby.triggerEmoji.mutationOptions(),
  );

  if (gameState.gameStage === GameStage.FINISHED) {
    return <GameOver players={gameState.players} />;
  }

  const { currentPlayerId, turnStep, lastEvent } =
    gameState.gameStage === GameStage.IN_PROGRESS
      ? gameState
      : { currentPlayerId: null, turnStep: null, lastEvent: null };

  const players = gameState.players.map((player) => ({
    ...player,
    isPlayersTurn: player.id === currentPlayerId,
    emojiReaction: reactions[player.id],
  }));

  const user = players.find((player) => player.isUser);
  if (!user) return null;

  const drawLocation = identifyDrawLocation({
    isPlayersTurn: user.isPlayersTurn,
    turnStep,
    hand: gameState.hand,
    tableCards: user.tableCards,
    discardSize: gameState.discardSize,
    visibleDiscardCards: gameState.visibleDiscardCards,
  });

  const handleConfirmSwap = (arrangement: CardArrangement) =>
    confirmSwapMutation.mutateAsync({ code, arrangement });

  const handlePlayCards = (play: HandPlay) => {
    if (playCardsMutation.isPending) return;

    const rejection = getPlayRejection({
      play,
      faceUpCards: user.tableCards.flatMap(({ faceUpCard }) =>
        faceUpCard ? [faceUpCard] : [],
      ),
      visibleDiscardCards: gameState.visibleDiscardCards,
    });
    if (rejection) {
      toast.info('Invalid play!', { description: rejection });
      return;
    }
    playCardsMutation.mutate({ code, play });
  };

  const handleDeckClick = () => drawCardsMutation.mutateAsync({ code });

  const handleDiscardPileClick = () => pickUpPileMutation.mutateAsync({ code });

  const handleEmojiClick = (emoji: ReactionEmoji) =>
    triggerEmojiMutation.mutate({ code, emoji });

  return (
    <Game
      gameStage={gameState.gameStage}
      turnStep={turnStep}
      lastEvent={lastEvent}
      players={players}
      deckSize={gameState.deckSize}
      discardSize={gameState.discardSize}
      visibleDiscardCards={gameState.visibleDiscardCards}
      drawLocation={drawLocation}
      hand={
        <Hand
          color={user.color}
          gameStage={gameState.gameStage}
          cards={gameState.hand}
          tableCards={user.tableCards}
          isSwapConfirmed={user.isSwapConfirmed}
          // Taking from the deck or pile leaves nothing to play from the hand
          isPlayersTurn={
            user.isPlayersTurn && turnStep === TurnStep.PLAY && !drawLocation
          }
          onConfirmSwap={handleConfirmSwap}
          onPlayCards={handlePlayCards}
        />
      }
      onEmojiClick={handleEmojiClick}
      onDeckClick={handleDeckClick}
      onDiscardPileClick={handleDiscardPileClick}
    />
  );
}
