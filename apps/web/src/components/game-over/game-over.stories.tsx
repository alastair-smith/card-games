import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { GameType } from '~/types/game';
import { GameOver } from '.';

const meta = {
  title: 'Game Components / Game Over',
  component: GameOver,
  parameters: { containerSize: 'fullScreen' },
  args: {
    gameType: GameType.SHITHEAD,
    title: 'Kevin wins!',
    isUserWinner: false,
    loserEmoji: '💩',
    shareText: '🥇 Kevin\n🥈 Alice',
    children: <p className='text-center'>The game's leaderboard goes here</p>,
  },
} satisfies Meta<typeof GameOver>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SomeoneElseWins: Story = {};

export const YouWin: Story = {
  args: { title: 'You win!', isUserWinner: true },
};

/** Rains 🏆, or shows a still one by the crown with reduced motion on. */
export const Celebrating: Story = {
  args: { title: 'You win!', isUserWinner: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Celebrate' }));
  },
};
