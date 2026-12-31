import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { GameType } from '~/types/game';
import { NewGame } from './new-game';

const meta = {
  title: 'Non-Game Pages / Home / New Game',
  component: NewGame,
  parameters: { containerSize: 'fullWidth' },
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
  args: { creatingGameTypes: [], onCreateGame: fn() },
} satisfies Meta<typeof NewGame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CreatingGame: Story = {
  args: { creatingGameTypes: [GameType.YANIV] },
};
