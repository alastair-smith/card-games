import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '~/components/ui/card';
import { cn } from '~/utils/cn';
import { TelemetryToggleView } from './telemetry-toggle/telemetry-toggle.view';

type AboutProps = {
  className?: string;
  isTelemetryEnabled: boolean | null;
  onTelemetryChange: (isEnabled: boolean) => void;
};

export function About({
  className,
  isTelemetryEnabled,
  onTelemetryChange,
}: AboutProps) {
  return (
    <Card className={cn('sm:min-w-80', className)}>
      <CardHeader>
        <CardTitle>About</CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-2'>
        <div className='flex flex-col gap-2'>
          <p>Play multiplayer card games online with friends.</p>

          <p>
            Start a game and share the lobby link to invite them to join from
            their own device.
          </p>
        </div>
      </CardContent>

      <CardFooter>
        <TelemetryToggleView
          isTelemetryEnabled={isTelemetryEnabled}
          onTelemetryChange={onTelemetryChange}
        />
      </CardFooter>
    </Card>
  );
}
