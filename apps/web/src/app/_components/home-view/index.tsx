import { About } from '~/app/_components/about';
import { HomeFooter } from '~/app/_components/home-footer';
import { JoinGame } from '~/app/_components/join-game';
import { NewGame } from '~/app/_components/new-game';
import { PageHeader, PageRoot } from '~/components/layout/page';

export function HomeView() {
  return (
    <PageRoot>
      <PageHeader breadcrumbs={[{ text: 'PlayCards.Games' }]} />

      <main className='flex-1 w-full flex flex-col gap-6'>
        <div className='flex w-full flex-wrap gap-6'>
          <About className='shrink-0 grow-2 basis-0' />
          <JoinGame className='shrink grow basis-0' />
        </div>

        <NewGame />
      </main>

      <HomeFooter />
    </PageRoot>
  );
}
