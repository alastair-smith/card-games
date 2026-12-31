import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { HomeView } from './home.view';

const meta = {
  title: 'Non-Game Pages / Home / Home',
  component: HomeView,
  parameters: { containerSize: 'fullScreen' },
  decorators: [
    (Story) => (
      <div className='not-prose'>
        <Story />
      </div>
    ),
  ],
  args: {
    isTelemetryEnabled: false,
    creatingGameTypes: [],
    onTelemetryChange: fn(),
    onJoinGame: fn(),
    onCreateGame: fn(),
  },
  render: function Render({ onTelemetryChange, ...args }) {
    const [, updateArgs] = useArgs<{ isTelemetryEnabled: boolean }>();

    return (
      <HomeView
        {...args}
        onTelemetryChange={(isTelemetryEnabled) => {
          updateArgs({ isTelemetryEnabled });
          onTelemetryChange(isTelemetryEnabled);
        }}
      />
    );
  },
} satisfies Meta<typeof HomeView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
