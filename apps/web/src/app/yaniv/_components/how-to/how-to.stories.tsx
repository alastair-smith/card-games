import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import { HowToDialog } from '.';

// The play function leaves the dialog open, to show it
const meta = {
  title: 'Games / Yaniv / How To',
  component: HowToDialog,
} satisfies Meta<typeof HowToDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'How to play' }),
    );

    await expect(
      screen.getByRole('heading', { name: 'How to play Yaniv' }),
    ).toBeInTheDocument();
  },
};
