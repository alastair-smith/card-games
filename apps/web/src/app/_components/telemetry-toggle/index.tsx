'use client';

import { useTelemetryConsent } from '~/telemetry/use-telemetry-consent';
import { TelemetryToggleView } from './telemetry-toggle.view';

export function TelemetryToggle({ className }: { className?: string }) {
  const { isTelemetryEnabled, handleTelemetryChange } = useTelemetryConsent();

  return (
    <TelemetryToggleView
      className={className}
      isTelemetryEnabled={isTelemetryEnabled}
      onTelemetryChange={handleTelemetryChange}
    />
  );
}
