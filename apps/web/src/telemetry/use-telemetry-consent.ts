import { useEffect, useState } from 'react';
import { getTelemetryConsent, setTelemetryConsent } from './consent';

export function useTelemetryConsent() {
  const [isTelemetryEnabled, setIsTelemetryEnabled] = useState<boolean | null>(
    null,
  );

  useEffect(() => {
    setIsTelemetryEnabled(getTelemetryConsent());
  }, []);

  function handleTelemetryChange(isEnabled: boolean) {
    setTelemetryConsent(isEnabled);
    // OTel providers can't be de-registered once initialised, so a full reload
    // is the only clean way to apply or remove client-side telemetry.
    window.location.reload();
  }

  return { isTelemetryEnabled, handleTelemetryChange };
}
