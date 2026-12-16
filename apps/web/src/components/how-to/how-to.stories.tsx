import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import { GameType } from '~/types/game';
import { HowToDialog, HowToSlide } from '.';

// Each play function leaves the dialog open, to show it
const meta = {
  title: 'Game Components / How To',
  component: HowToDialog,
  args: {
    gameType: GameType.YANIV,
    children: [
      <HowToSlide key='summary' title='Summary'>
        <p>What the game is about, and how to win.</p>
      </HowToSlide>,
      <HowToSlide key='turn' title='Taking a turn'>
        <p>What a player does on their turn.</p>
      </HowToSlide>,
      <HowToSlide key='scoring' title='Scoring'>
        <p>How the game ends.</p>
      </HowToSlide>,
    ],
  },
} satisfies Meta<typeof HowToDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

const openDialog = (canvasElement: HTMLElement) =>
  userEvent.click(
    within(canvasElement).getByRole('button', { name: 'How to play' }),
  );

export const FirstSlide: Story = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement);

    await expect(screen.getByText('1 of 3')).toBeInTheDocument();
  },
};

// The last slide closes the dialog instead of moving on.
export const LastSlide: Story = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await expect(screen.getByText('3 of 3')).toBeInTheDocument();
    await expect(
      screen.queryByRole('button', { name: 'Next' }),
    ).not.toBeInTheDocument();
    // Beside the dialog's own X close button
    await expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(
      2,
    );
  },
};
