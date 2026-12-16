import { Skeleton } from '~/components/ui/skeleton';
import { Switch } from '~/components/ui/switch';
import { cn } from '~/utils/cn';

type TelemetryToggleViewProps = {
  className?: string | undefined;
  /** Null until the saved choice has been read. */
  isTelemetryEnabled: boolean | null;
  onTelemetryChange: (isEnabled: boolean) => void;
};

export function TelemetryToggleView({
  className,
  isTelemetryEnabled,
  onTelemetryChange,
}: TelemetryToggleViewProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 text-sm text-light-text',
        className,
      )}
    >
      {isTelemetryEnabled === null ? (
        <Skeleton className='h-6 w-11 shrink-0 rounded-full' />
      ) : (
        <Switch
          id='telemetry-toggle'
          checked={isTelemetryEnabled}
          onCheckedChange={onTelemetryChange}
        />
      )}
      <label htmlFor='telemetry-toggle' className='cursor-pointer select-none'>
        Share pseudonymised usage to help improve this app
      </label>
    </div>
  );
}
