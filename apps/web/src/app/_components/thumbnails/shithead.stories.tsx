import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ShitheadThumbnail } from './shithead';

const meta = {
  title: 'Home Page / Shithead Thumbnail',
  component: ShitheadThumbnail,
} satisfies Meta<typeof ShitheadThumbnail>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
