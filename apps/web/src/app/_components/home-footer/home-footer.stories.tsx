import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { HomeFooter } from '.';

const meta = {
  title: 'Non-Game Pages / Home / Footer',
  component: HomeFooter,
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof HomeFooter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
