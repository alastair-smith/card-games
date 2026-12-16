import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card } from '~/components/ui/card';
import { setTelemetryConsent } from '~/telemetry/consent';
import { TelemetryToggle } from '.';

const meta = {
  title: 'Home Page / Telemetry Toggle',
  component: TelemetryToggle,
  decorators: [
    (Story) => (
      <Card className='not-prose'>
        <div className='p-4'>
          <Story />
        </div>
      </Card>
    ),
  ],
} satisfies Meta<typeof TelemetryToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = {
  beforeEach: () => {
    setTelemetryConsent(true);
    return () => setTelemetryConsent(false);
  },
};
