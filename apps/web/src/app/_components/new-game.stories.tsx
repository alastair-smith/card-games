import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TRPCReactProvider } from '~/trpc/react';
import { NewGame } from './new-game';

const meta = {
  title: 'Home Page / New Game',
  component: NewGame,
  parameters: {
    containerSize: 'fullWidth',
    nextjs: { appDirectory: true },
  },
  decorators: [
    (Story) => (
      <TRPCReactProvider>
        <div className='not-prose'>
          <Story />
        </div>
      </TRPCReactProvider>
    ),
  ],
} satisfies Meta<typeof NewGame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CreatingGames: Story = {
  play: async ({ canvas, userEvent }) => {
    for (const button of canvas.getAllByRole('button', {
      name: 'Create Game',
    })) {
      await userEvent.click(button);
      await expect(button).toBeDisabled();
    }
  },
};
