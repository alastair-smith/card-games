'use client';

import { useMutation } from '@tanstack/react-query';
import { useLobbyPlayer } from '~/components/lobby/use-lobby-player';
import { useTRPC } from '~/trpc/react';
import type { GameCode, Player } from '~/types/game';
import ShitheadLobbyView from './lobby.view';

export default function Lobby({
  code,
  players,
}: {
  code: GameCode;
  players: Player[];
}) {
  const {
    user,
    handleNameChange,
    handleColorChange,
    handleReadyChange,
    handleLeave,
    handleKick,
    handleMakeHost,
  } = useLobbyPlayer({ code, players });

  const trpc = useTRPC();
  const startGameMutation = useMutation(
    trpc.shithead.startGame.mutationOptions(),
  );

  const handleStartGame = () => {
    startGameMutation.mutate({ code });
  };

  return (
    <ShitheadLobbyView
      code={code}
      players={players}
      user={user}
      onNameChange={handleNameChange}
      onColorChange={handleColorChange}
      onReadyChange={handleReadyChange}
      onStartGame={handleStartGame}
      onLeave={handleLeave}
      onKick={handleKick}
      onMakeHost={handleMakeHost}
    />
  );
}
