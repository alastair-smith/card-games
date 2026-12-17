import { About } from '~/app/_components/about';
import { HomeFooter } from '~/app/_components/home-footer';
import { JoinGame } from '~/app/_components/join-game';
import { NewGame } from '~/app/_components/new-game';
import { PageHeader, PageRoot } from '~/components/layout/page';
import type { GameCode, GameType } from '~/types/game';

type HomeViewProps = {
  isTelemetryEnabled: boolean | null;
  creatingGameTypes: GameType[];
  onTelemetryChange: (isEnabled: boolean) => void;
  onJoinGame: (code: GameCode) => void;
  onCreateGame: (gameType: GameType) => void;
};

export function HomeView({
  isTelemetryEnabled,
  creatingGameTypes,
  onTelemetryChange,
  onJoinGame,
  onCreateGame,
}: HomeViewProps) {
  return (
    <PageRoot>
      <PageHeader breadcrumbs={[{ text: 'PlayCards.Games' }]} />

      <main className='flex-1 w-full flex flex-col gap-6'>
        <div className='flex w-full flex-wrap gap-6'>
          <About
            className='shrink-0 grow-2 basis-0'
            isTelemetryEnabled={isTelemetryEnabled}
            onTelemetryChange={onTelemetryChange}
          />
          <JoinGame className='shrink grow basis-0' onJoin={onJoinGame} />
        </div>

        <NewGame
          creatingGameTypes={creatingGameTypes}
          onCreateGame={onCreateGame}
        />
      </main>

      <HomeFooter />
    </PageRoot>
  );
}
