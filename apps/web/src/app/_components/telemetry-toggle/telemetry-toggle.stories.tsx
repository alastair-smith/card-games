import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Card } from '~/components/ui/card';
import { TelemetryToggleView } from './telemetry-toggle.view';

const meta = {
  title: 'Non-game pages / Home / Telemetry Toggle',
  component: TelemetryToggleView,
  decorators: [
    (Story) => (
      <Card className='not-prose'>
        <div className='p-4'>
          <Story />
        </div>
      </Card>
    ),
  ],
  args: { isTelemetryEnabled: false, onTelemetryChange: fn() },
  render: function Render({ onTelemetryChange, ...args }) {
    const [, updateArgs] = useArgs<{ isTelemetryEnabled: boolean }>();

    return (
      <TelemetryToggleView
        {...args}
        onTelemetryChange={(isTelemetryEnabled) => {
          updateArgs({ isTelemetryEnabled });
          onTelemetryChange(isTelemetryEnabled);
        }}
      />
    );
  },
} satisfies Meta<typeof TelemetryToggleView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { isTelemetryEnabled: true } };

export const Loading: Story = { args: { isTelemetryEnabled: null } };
