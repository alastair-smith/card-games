'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from '~/components/ui/toast';
import { useTelemetryConsent } from '~/telemetry/use-telemetry-consent';
import { useTRPC } from '~/trpc/react';
import { type GameCode, type GameType, gameURL } from '~/types/game';
import { HomeView } from './home.view';

export function Home() {
  const router = useRouter();
  const trpc = useTRPC();
  const { isTelemetryEnabled, handleTelemetryChange } = useTelemetryConsent();
  const [creatingGameTypes, setCreatingGameTypes] = useState<GameType[]>([]);

  const { mutateAsync: createGame } = useMutation(
    trpc.lobby.create.mutationOptions(),
  );

  async function handleGameCreate(gameType: GameType) {
    setCreatingGameTypes((gameTypes) => [...gameTypes, gameType]);
    try {
      const { code } = await createGame({ gameType });
      router.push(`${gameURL[gameType]}/${code}`);
    } catch (error) {
      setCreatingGameTypes((gameTypes) =>
        gameTypes.filter((creatingGameType) => creatingGameType !== gameType),
      );
      toast.error(error instanceof Error ? error.message : String(error));
    }
  }

  function handleGameJoin(code: GameCode) {
    router.push(`/lobby/${code}`);
  }

  return (
    <HomeView
      isTelemetryEnabled={isTelemetryEnabled}
      creatingGameTypes={creatingGameTypes}
      onTelemetryChange={handleTelemetryChange}
      onJoinGame={handleGameJoin}
      onCreateGame={handleGameCreate}
    />
  );
}
