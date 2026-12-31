import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { ShitheadThumbnail } from './shithead';

const meta = {
  title: 'Non-game pages / Home / Shithead Thumbnail',
  component: ShitheadThumbnail,
} satisfies Meta<typeof ShitheadThumbnail>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.getAnimations({ subtree: true })).toHaveLength(
      0,
    );
  },
};
