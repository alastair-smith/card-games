import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { About } from './about';

const meta = {
  title: 'Home Page / About',
  component: About,
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof About>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
