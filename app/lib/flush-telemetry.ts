import { flushPostHogEvents } from '@/integrations/posthog';
import { flushPostHogOtelLogs } from '@/lib/posthog-otel-logs';
import { flushPostHogOtelTraces } from '@/lib/posthog-otel-traces';

export const flushTelemetry = async (): Promise<void> => {
  await Promise.all([flushPostHogOtelLogs(), flushPostHogOtelTraces(), flushPostHogEvents()]);
};
