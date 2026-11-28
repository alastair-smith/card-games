import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import { HowToDialog } from '.';

// Each play function leaves the dialog open, to show it
const meta = {
  title: 'Shithead / How To',
  component: HowToDialog,
} satisfies Meta<typeof HowToDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

const openDialog = (canvasElement: HTMLElement) =>
  userEvent.click(
    within(canvasElement).getByRole('button', { name: 'How to play' }),
  );

export const Open: Story = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement);

    await expect(
      screen.getByRole('heading', { name: 'How to play Shithead' }),
    ).toBeInTheDocument();
  },
};

// The table of magic cards, the widest slide
export const MagicCards: Story = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement);
    for (let slide = 1; slide < 4; slide++) {
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    }

    // Every slide stays in the page, so check the magic cards are on this one
    const slide = screen.getByRole('group', { name: '4 of 6' });
    await expect(screen.getByText('4 of 6')).toBeInTheDocument();
    await expect(
      within(slide).getByRole('heading', { name: 'Magic cards' }),
    ).toBeInTheDocument();
  },
};
