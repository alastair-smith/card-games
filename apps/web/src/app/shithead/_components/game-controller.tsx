'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from '~/components/ui/toast';
import type { ClientGameState } from '~/server/state/game/shithead/lib/to-client-game-state';
import { useTRPC } from '~/trpc/react';
import type { EmojiReactionId, UserId } from '~/types/entities';
import type { GameCode } from '~/types/game';
import {
  type CardSwap,
  GameStage,
  type HandPlay,
  type ReactionEmoji,
} from '~/types/games/shithead';
import Game from './game';
import GameOver from './game-over';
import { Hand } from './hand';

type Props = {
  code: GameCode;
  gameState: ClientGameState;
  reactions: Record<UserId, { emoji: ReactionEmoji; id: EmojiReactionId }>;
};

const showError = (error: { message: string }) => toast.error(error.message);

export default function ShitheadGameController({
  code,
  gameState,
  reactions,
}: Props) {
  const trpc = useTRPC();
  const swapCardsMutation = useMutation(
    trpc.shithead.swapCards.mutationOptions({ onError: showError }),
  );
  const confirmSwapMutation = useMutation(
    trpc.shithead.confirmSwap.mutationOptions({ onError: showError }),
  );
  const playCardsMutation = useMutation(
    trpc.shithead.playCards.mutationOptions({ onError: showError }),
  );
  const pickUpPileMutation = useMutation(
    trpc.shithead.pickUpPile.mutationOptions({ onError: showError }),
  );
  const triggerEmojiMutation = useMutation(
    trpc.shithead.triggerEmoji.mutationOptions(),
  );

  if (gameState.gameStage === GameStage.FINISHED) {
    return <GameOver players={gameState.players} />;
  }

  const currentPlayerId =
    gameState.gameStage === GameStage.IN_PROGRESS
      ? gameState.currentPlayerId
      : null;

  const players = gameState.players.map((player) => ({
    ...player,
    isPlayersTurn: player.id === currentPlayerId,
    emojiReaction: reactions[player.id],
  }));

  const user = players.find((player) => player.isUser);
  if (!user) return null;

  const handleSwapCards = (swap: CardSwap) =>
    swapCardsMutation.mutate({ code, swap });

  const handleConfirmSwap = () => confirmSwapMutation.mutate({ code });

  const handlePlayCards = (play: HandPlay) =>
    playCardsMutation.mutate({ code, play });

  const handleDiscardPileClick = () => pickUpPileMutation.mutate({ code });

  const handleEmojiClick = (emoji: ReactionEmoji) =>
    triggerEmojiMutation.mutate({ code, emoji });

  return (
    <Game
      gameStage={gameState.gameStage}
      players={players}
      deckSize={gameState.deckSize}
      discardSize={gameState.discardSize}
      visibleDiscardCards={gameState.visibleDiscardCards}
      hand={
        <Hand
          color={user.color}
          gameStage={gameState.gameStage}
          cards={gameState.hand}
          tableCards={user.tableCards}
          isSwapConfirmed={user.isSwapConfirmed}
          isPlayersTurn={user.isPlayersTurn}
          onSwapCards={handleSwapCards}
          onConfirmSwap={handleConfirmSwap}
          onPlayCards={handlePlayCards}
        />
      }
      onEmojiClick={handleEmojiClick}
      onDiscardPileClick={handleDiscardPileClick}
    />
  );
}
