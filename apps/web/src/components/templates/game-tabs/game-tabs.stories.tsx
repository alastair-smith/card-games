import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { cn } from '~/utils/cn';
import { GameHand, GameScores, type GameTab, GameTable, GameTabs } from '.';

const PlaceholderBox = ({
  title,
  className,
}: {
  title: string;
  className: string;
}) => (
  <div className={cn('grid h-full place-items-center text-white', className)}>
    {title}
  </div>
);

const meta = {
  title: 'Templates / Game Tabs',
  component: GameTabs,
  parameters: { containerSize: 'fullScreen' },
  decorators: [
    (Story) => (
      <div className='flex h-dvh flex-col'>
        <Story />
      </div>
    ),
  ],
  args: {
    activeTab: 'table',
    onTabChange: fn(),
    children: [
      <GameTable key='table' title='Table'>
        <PlaceholderBox title='Table' className='bg-sky-800' />
      </GameTable>,
      <GameHand key='hand' title='Hand'>
        <PlaceholderBox title='Hand' className='bg-rose-800' />
      </GameHand>,
      <GameScores key='scores' title='Scores'>
        <PlaceholderBox title='Scores' className='bg-violet-800' />
      </GameScores>,
    ],
  },
  render: function Render({ onTabChange, ...args }) {
    const [, updateArgs] = useArgs<{ activeTab: GameTab }>();
    return (
      <GameTabs
        {...args}
        onTabChange={(activeTab) => {
          onTabChange(activeTab);
          updateArgs({ activeTab });
        }}
      />
    );
  },
} satisfies Meta<typeof GameTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithScores: Story = {};

export const NextMoveOnAnotherTab: Story = {
  args: {
    activeTab: 'scores',
    children: [
      <GameTable key='table' title='Table' actionColor='plum'>
        <PlaceholderBox title='Table' className='bg-sky-800' />
      </GameTable>,
      <GameHand key='hand' title='Hand'>
        <PlaceholderBox title='Hand' className='bg-rose-800' />
      </GameHand>,
      <GameScores key='scores' title='Scores'>
        <PlaceholderBox title='Scores' className='bg-violet-800' />
      </GameScores>,
    ],
  },
};

export const WithoutScores: Story = {
  args: {
    children: [
      <GameTable key='table' title='Table'>
        <PlaceholderBox title='Table' className='bg-sky-800' />
      </GameTable>,
      <GameHand key='hand' title='Hand'>
        <PlaceholderBox title='Hand' className='bg-rose-800' />
      </GameHand>,
    ],
  },
};
