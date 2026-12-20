import type { ReactNode } from 'react';
import { type GameType, gameDisplayName } from '~/types/game';
import { cn } from '~/utils/cn';
import { PageHeader, PageRoot } from './page';

type GameLayoutProps = {
  gameType: GameType;
  children: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  /** On smaller screens, where the content sets its own side spacing. */
  isEdgeToEdge?: boolean | undefined;
  className?: string | undefined;
};

export default function GameLayout({
  gameType,
  children,
  actions,
  footer,
  isEdgeToEdge = false,
  className,
}: GameLayoutProps) {
  return (
    <PageRoot isScreenHeight footer={footer}>
      <PageHeader
        breadcrumbs={[
          { text: 'PlayCards.Games', href: '/' },
          { text: gameDisplayName[gameType] },
        ]}
      >
        {actions}
      </PageHeader>

      <main
        className={cn(
          '-mt-2 flex-auto w-full flex flex-col justify-center-safe sm:mt-0',
          isEdgeToEdge && '-mx-3 w-auto lg:mx-0 lg:px-2',
          className,
        )}
      >
        {children}
      </main>
    </PageRoot>
  );
}
