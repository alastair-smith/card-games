import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { YanivThumbnail } from './yaniv';

const meta = {
  title: 'Non-game pages / Home / Yaniv Thumbnail',
  component: YanivThumbnail,
} satisfies Meta<typeof YanivThumbnail>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
