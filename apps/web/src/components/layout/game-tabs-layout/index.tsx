'use client';

import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactNode,
  useState,
} from 'react';
import { PageEmojiRain } from '~/components/emoji-rain/page-emoji-rain';
import GameLayout from '~/components/layout/game-layout';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TabsViewport,
} from '~/components/ui/tabs';
import type { GameType } from '~/types/game';
import { cn } from '~/utils/cn';
import type { PlayerColor } from '~/utils/player-color';

type GamePartProps = {
  title: string;
  /** Pulses the tab when the player's next move is here and another tab is open. */
  actionColor?: PlayerColor | undefined;
  children: ReactNode;
};

/** The publicly available information in the game, like what you'd see on the table in an in-person game. */
const GameTable = ({ children }: GamePartProps) => (
  <TabsContent
    value='table'
    className='overflow-y-auto lg:row-start-1 lg:h-auto lg:min-h-0 lg:group-data-[active-tab=scores]/game:hidden motion-safe:lg:animate-in fade-in-0 slide-in-from-left-8 duration-200'
  >
    {children}
  </TabsContent>
);

/** The private information in the game, like your hand. */
const GameHand = ({ children }: GamePartProps) => (
  <TabsContent
    value='hand'
    className='overflow-y-auto lg:row-span-full lg:h-auto lg:min-h-0'
  >
    {children}
  </TabsContent>
);

/** Supporting information about the game, like scoring tables. */
const GameScores = ({ children }: GamePartProps) => (
  <TabsContent
    value='scores'
    className='overflow-y-auto lg:order-first lg:row-start-1 lg:h-auto lg:min-h-0 lg:data-[state=inactive]:hidden motion-safe:lg:animate-in fade-in-0 slide-in-from-right-8 duration-200'
  >
    {children}
  </TabsContent>
);

const GAME_PARTS = [
  { value: 'table', component: GameTable },
  { value: 'hand', component: GameHand },
  { value: 'scores', component: GameScores },
] as const;

type GameTab = (typeof GAME_PARTS)[number]['value'];

const getGameTab = (child: ReactNode) => {
  if (isValidElement<GamePartProps>(child)) {
    const gamePart = GAME_PARTS.find(
      ({ component }) => component === child.type,
    );
    if (gamePart) {
      const { title, actionColor } = child.props;
      return { value: gamePart.value, title, actionColor };
    }
  }
  // Types can't restrict children to certain components
  throw new Error(
    'GameTabsLayout only accepts GameTable, GameHand and GameScores as children',
  );
};

type GameTabsLayoutProps = {
  gameType: GameType;
  /** In the header, such as the rules. */
  actions?: ReactNode;
  /** Read out by screen readers whichever tab is open. */
  announcement?: ReactNode;
  pageReactions: ComponentProps<typeof PageEmojiRain>['reactions'];
  activeTab: GameTab;
  onTabChange: (tab: GameTab) => void;
  children: ReactNode;
};

/**
 * The page for a game in play. Shows as many of the game's parts as fit the
 * screen, with the rest in tabs.
 *
 * @example
 * <GameTabsLayout gameType={GameType.YANIV} activeTab={activeTab} …>
 *   <GameTable title='Table'>…</GameTable>
 *   <GameHand title='Hand'>…</GameHand>
 *   <GameScores title='Scores'>…</GameScores>
 * </GameTabsLayout>
 */
const GameTabsLayout = ({
  gameType,
  actions,
  announcement,
  pageReactions,
  activeTab,
  onTabChange,
  children,
}: GameTabsLayoutProps) => {
  const [isSwipeable, setIsSwipeable] = useState(true);
  const gameParts = Children.toArray(children);
  const gameTabs = gameParts.map(getGameTab);
  const hasScores = gameTabs.some(({ value }) => value === 'scores');

  // The hand has no tab once it's always showing
  const selectedTab =
    !isSwipeable && activeTab === 'hand' ? 'table' : activeTab;

  const handleValueChange = (nextValue: string) => {
    const nextTab = gameTabs.find(({ value }) => value === nextValue);
    if (nextTab) onTabChange(nextTab.value);
  };

  return (
    <GameLayout
      gameType={gameType}
      actions={actions}
      isEdgeToEdge
      className='not-prose overflow-hidden'
    >
      {announcement}
      <PageEmojiRain
        reactions={pageReactions}
        className='flex min-h-0 flex-1 flex-col'
      >
        <Tabs
          value={selectedTab}
          onValueChange={handleValueChange}
          data-active-tab={selectedTab}
          // Matches the lg: classes, where the hand shows beside the table
          staticQuery='(min-width: 1024px)'
          onSwipeableChange={setIsSwipeable}
          className='group/game min-h-0 flex-1 gap-0 lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-6'
        >
          <TabsViewport className='lg:contents' trackClassName='lg:contents'>
            {gameParts}
          </TabsViewport>
          <div
            className={cn(
              'shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom)+theme(spacing.2))] lg:col-start-1 lg:row-start-2',
              !hasScores && 'lg:hidden',
            )}
          >
            <TabsList className='h-11 w-full'>
              {gameTabs.map(({ value, title, actionColor }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  actionColor={value === selectedTab ? undefined : actionColor}
                  className={cn('h-full', value === 'hand' && 'lg:hidden')}
                >
                  {title}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>
      </PageEmojiRain>
    </GameLayout>
  );
};

export { GameHand, GameScores, type GameTab, GameTable, GameTabsLayout };
