import type { ReactNode } from 'react';
import { type GameType, gameDisplayName } from '~/types/game';
import { cn } from '~/utils/cn';
import { PageHeader, PageRoot } from './page';

type GameLayoutProps = {
  gameType: GameType;
  children: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  /** Runs the content to the edges of smaller screens, so it sets its own spacing. */
  isEdgeToEdge?: boolean | undefined;
  /** Widens the page on extra large screens, for content in three columns. */
  isWide?: boolean | undefined;
  className?: string | undefined;
};

export default function GameLayout({
  gameType,
  children,
  actions,
  footer,
  isEdgeToEdge = false,
  isWide,
  className,
}: GameLayoutProps) {
  return (
    <PageRoot isScreenHeight isWide={isWide} footer={footer}>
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
          'flex-auto w-full flex flex-col justify-center-safe',
          // Undoes the page's px-3
          isEdgeToEdge && '-mx-3 w-auto lg:mx-0 lg:px-2',
          className,
        )}
      >
        {children}
      </main>
    </PageRoot>
  );
}
