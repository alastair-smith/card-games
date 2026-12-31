import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { About } from './about';

const meta = {
  title: 'Non-Game Pages / Home / About',
  component: About,
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
  args: { isTelemetryEnabled: false, onTelemetryChange: fn() },
  render: function Render({ onTelemetryChange, ...args }) {
    const [, updateArgs] = useArgs<{ isTelemetryEnabled: boolean }>();

    return (
      <About
        {...args}
        onTelemetryChange={(isTelemetryEnabled) => {
          updateArgs({ isTelemetryEnabled });
          onTelemetryChange(isTelemetryEnabled);
        }}
      />
    );
  },
} satisfies Meta<typeof About>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
