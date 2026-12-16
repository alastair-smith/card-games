import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TRPCReactProvider } from '~/trpc/react';
import { HomeView } from '.';

const meta = {
  title: 'Home Page / Home',
  component: HomeView,
  parameters: {
    containerSize: 'fullScreen',
    nextjs: { appDirectory: true },
  },
  decorators: [
    (Story) => (
      <TRPCReactProvider>
        <div className='not-prose'>
          <Story />
        </div>
      </TRPCReactProvider>
    ),
  ],
} satisfies Meta<typeof HomeView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
