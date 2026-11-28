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

const SLIDE_COUNT = 6;

/** Opens the dialog and moves to the slide, checking it has that title. */
const showSlide = async (
  canvasElement: HTMLElement,
  slideNumber: number,
  title: string,
) => {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: 'How to play' }),
  );
  for (let slide = 1; slide < slideNumber; slide++) {
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  }

  const position = `${slideNumber} of ${SLIDE_COUNT}`;
  await expect(screen.getByText(position)).toBeInTheDocument();
  // Every slide stays in the page, so check the title is on this one
  await expect(
    within(screen.getByRole('group', { name: position })).getByRole('heading', {
      name: title,
    }),
  ).toBeInTheDocument();
};

export const Summary: Story = {
  play: ({ canvasElement }) => showSlide(canvasElement, 1, 'Summary'),
};

export const Swapping: Story = {
  play: ({ canvasElement }) => showSlide(canvasElement, 2, 'Swapping cards'),
};

export const TakingATurn: Story = {
  play: ({ canvasElement }) => showSlide(canvasElement, 3, 'Taking a turn'),
};

// The table of magic cards, the widest slide
export const MagicCards: Story = {
  play: ({ canvasElement }) => showSlide(canvasElement, 4, 'Magic cards'),
};

export const Burning: Story = {
  play: ({ canvasElement }) => showSlide(canvasElement, 5, 'Burning the pile'),
};

export const PlayingOut: Story = {
  play: ({ canvasElement }) =>
    showSlide(canvasElement, 6, 'Playing out your cards'),
};
