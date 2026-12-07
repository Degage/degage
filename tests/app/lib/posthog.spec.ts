import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('posthog-js', () => ({
  default: {
    init: vi.fn(),
    capture: vi.fn(),
    identify: vi.fn(),
    reset: vi.fn(),
  },
}));

import posthog from 'posthog-js';
import { capture, identifyPostHogUser, resetPostHog } from '@/app/lib/posthog';
import { AnalyticsEvent } from '@/domain/analytics-event.model';

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

const enablePostHog = () => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', 'https://eu.i.posthog.com');
};

it('omits reservation network entries from session replay while allowing unrelated requests', async () => {
  enablePostHog();
  await import('../../../instrumentation-client');
  const mask = vi.mocked(posthog.init).mock.calls[0]?.[1]?.session_recording?.maskCapturedNetworkRequestFn;
  const entry = {
    entryType: 'resource',
    startTime: 0,
    duration: 100,
    name: 'https://app.example.test/api/car-sharing/reservations?page=2',
    requestBody: '{"message":"Pickup instructions"}',
    responseBody: '{"remarks":["Pickup instructions"]}',
  };
  expect(mask?.(entry)).toBeNull();
  const other = { ...entry, name: '/api/car-sharing/search' };
  expect(mask?.(other)).toEqual(other);
});

describe('capture', () => {
  it('delegates to posthog.capture when enabled', () => {
    enablePostHog();
    capture(AnalyticsEvent.SIMULATION, { key: 'value' });
    expect(posthog.capture).toHaveBeenCalledWith(AnalyticsEvent.SIMULATION, { key: 'value' });
  });

  it('does nothing when env vars are missing', () => {
    capture(AnalyticsEvent.SIMULATION);
    expect(posthog.capture).not.toHaveBeenCalled();
  });
});

describe('identifyPostHogUser', () => {
  it('calls posthog.identify with user properties when enabled', () => {
    enablePostHog();
    identifyPostHogUser('user-123', 'a@b.com', 'admin', 'Alice');
    expect(posthog.identify).toHaveBeenCalledWith('user-123', {
      email: 'a@b.com',
      role: 'admin',
      name: 'Alice',
    });
  });

  it('sets name to empty string when null', () => {
    enablePostHog();
    identifyPostHogUser('user-123', 'a@b.com', 'user', null);
    expect(posthog.identify).toHaveBeenCalledWith('user-123', {
      email: 'a@b.com',
      role: 'user',
      name: '',
    });
  });

  it('does nothing when env vars are missing', () => {
    identifyPostHogUser('user-123', 'a@b.com', 'user', 'Alice');
    expect(posthog.identify).not.toHaveBeenCalled();
  });
});

describe('resetPostHog', () => {
  it('calls posthog.reset when enabled', () => {
    enablePostHog();
    resetPostHog();
    expect(posthog.reset).toHaveBeenCalled();
  });

  it('does nothing when env vars are missing', () => {
    resetPostHog();
    expect(posthog.reset).not.toHaveBeenCalled();
  });
});
