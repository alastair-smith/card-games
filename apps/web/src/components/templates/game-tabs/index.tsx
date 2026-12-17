'use client';

import { Children, isValidElement, type ReactNode, useState } from 'react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TabsViewport,
} from '~/components/ui/tabs';
import { cn } from '~/utils/cn';
import type { PlayerColor } from '~/utils/player-color';

type GamePartProps = {
  /** Names the part's tab. */
  title: string;
  /**
   * Marks the part as holding the player's next move: its tab pulses in this
   * colour while another tab is open.
   */
  actionColor?: PlayerColor | undefined;
  children: ReactNode;
};

/** The publicly available information in the game, like what you'd see on the table in an in-person game. */
const GameTable = ({ children }: GamePartProps) => (
  <TabsContent
    value='table'
    className='overflow-y-auto lg:row-start-1 lg:h-auto lg:min-h-0 lg:group-data-[active-tab=scores]/game:hidden 2xl:group-data-[active-tab=scores]/game:block'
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
    className='overflow-y-auto lg:order-first lg:row-start-1 lg:h-auto lg:min-h-0 lg:data-[state=inactive]:hidden 2xl:data-[state=inactive]:block'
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
    'GameTabs only accepts GameTable, GameHand and GameScores as children',
  );
};

/**
 * Container of the game. Smaller screens show each part in its own tab, larger
 * screens show the hand beside tabs for the table and scores, and extra large
 * screens show every part.
 *
 * @example
 * <GameTabs activeTab={activeTab} onTabChange={setActiveTab}>
 *   <GameTable title='Table'>…</GameTable>
 *   <GameHand title='Hand'>…</GameHand>
 *   <GameScores title='Scores'>…</GameScores>
 * </GameTabs>
 */
const GameTabs = ({
  activeTab,
  onTabChange,
  children,
}: {
  activeTab: GameTab;
  onTabChange: (tab: GameTab) => void;
  children: ReactNode;
}) => {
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
    <Tabs
      value={selectedTab}
      onValueChange={handleValueChange}
      data-active-tab={selectedTab}
      // Matches the lg: classes, where the hand shows beside the table
      staticQuery='(min-width: 1024px)'
      onSwipeableChange={setIsSwipeable}
      className={cn(
        'group/game min-h-0 flex-1 gap-0 lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-6',
        hasScores && '2xl:grid-cols-[2fr_3fr_2fr]',
      )}
    >
      <TabsViewport className='lg:contents' trackClassName='lg:contents'>
        {gameParts}
      </TabsViewport>
      <div
        className={cn(
          'shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom)+theme(spacing.2))] lg:col-start-1 lg:row-start-2',
          hasScores ? '2xl:hidden' : 'lg:hidden',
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
  );
};

export { GameHand, GameScores, type GameTab, GameTable, GameTabs };
