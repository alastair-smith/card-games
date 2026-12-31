import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { JoinGame } from './join-game';

const meta = {
  title: 'Non-game pages / Home / Join Game',
  component: JoinGame,
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
  args: { onJoin: fn() },
} satisfies Meta<typeof JoinGame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const InvalidCode: Story = {
  args: { defaultCode: 'ABC' },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/characters long/),
    ).toBeInTheDocument();
  },
};

export const Joining: Story = {
  args: { defaultCode: 'abcdef' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Join' }));

    await expect(args.onJoin).toHaveBeenCalledWith('ABCDEF');
  },
};
