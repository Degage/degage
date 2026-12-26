import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/auth', () => ({
  auth: { api: { getSession: vi.fn().mockResolvedValue(null) } },
}));

vi.mock('@/actions/infosession/scheduled', () => ({
  runInfosessionScheduledJobs: vi.fn(),
}));

import { GET } from '@/api/cron/infosessions/route';
import { runInfosessionScheduledJobs } from '@/actions/infosession/scheduled';

describe('GET /api/cron/infosessions', () => {
  const originalCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = 'cron-test-secret';
  });

  afterEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = originalCronSecret;
  });

  it('returns 401 when the bearer token is missing', async () => {
    const response = await GET(new NextRequest('http://localhost/api/cron/infosessions'));
    expect(response.status).toBe(401);
    expect(runInfosessionScheduledJobs).not.toHaveBeenCalled();
  });

  it('runs the scheduled infosession jobs when authorized', async () => {
    const result = { reminders: { sessions: 1, sent: 4 }, followUps: { sent: 2 } };
    vi.mocked(runInfosessionScheduledJobs).mockResolvedValueOnce(result);
    const response = await GET(
      new NextRequest('http://localhost/api/cron/infosessions', { headers: { authorization: 'Bearer cron-test-secret' } }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
    expect(runInfosessionScheduledJobs).toHaveBeenCalledTimes(1);
  });

  it('returns 500 when the jobs fail', async () => {
    vi.mocked(runInfosessionScheduledJobs).mockRejectedValueOnce(new Error('database down'));
    const response = await GET(
      new NextRequest('http://localhost/api/cron/infosessions', { headers: { authorization: 'Bearer cron-test-secret' } }),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] });
  });
});
