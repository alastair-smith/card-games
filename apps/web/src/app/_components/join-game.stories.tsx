import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { JoinGame } from './join-game';

const meta = {
  title: 'Home Page / Join Game',
  component: JoinGame,
  parameters: { nextjs: { appDirectory: true } },
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof JoinGame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const InvalidCode: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Join game code'), 'ABC');
    await userEvent.click(canvas.getByRole('button', { name: 'Join' }));

    await expect(
      await canvas.findByText(/characters long/),
    ).toBeInTheDocument();
  },
};
