import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock('@/actions/car/search', () => ({
  searchAvailableCars: vi.fn(),
}));
vi.mock('@/integrations/posthog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/integrations/posthog')>()),
  captureEvent: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: vi.fn(),
}));

import { after } from 'next/server';
import { POST } from '@/api/car-sharing/search/route';
import { auth } from '@/auth';
import { AppError } from '@/actions/app.error';
import { searchAvailableCars } from '@/actions/car/search';
import { captureEvent } from '@/integrations/posthog';

const mockUser = {
  id: 'user-id',
  name: 'User',
  email: 'user@example.com',
  role: 'user',
  banned: false,
};

const request = (body: unknown) =>
  new Request('http://localhost/api/car-sharing/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('POST /api/car-sharing/search', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);

    const response = await POST(request({ from: '2026-12-02T10:00', until: '2026-12-03T18:00' }) as never, {} as never);

    expect(response.status).toBe(401);
  });

  it('returns 400 when the period ends first', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser, session: {} } as never);

    const response = await POST(request({ from: '2026-12-03T18:00', until: '2026-12-02T10:00' }) as never, {} as never);

    expect(response.status).toBe(400);
    expect(searchAvailableCars).not.toHaveBeenCalled();
  });

  it('returns a search ID linking the results to the PostHog event', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser, session: {} } as never);
    vi.mocked(searchAvailableCars).mockResolvedValueOnce([
      {
        pcId: 1793,
        name: 'Near car',
        distanceKm: 1.7,
        isAvailable: true,
        isFavourite: false,
        brandModel: null,
        category: null,
        vehicleKind: null,
        seats: null,
        doors: null,
        year: null,
        fuel: null,
        features: [],
      },
    ]);

    const response = await POST(request({ from: '2026-12-02T10:00', until: '2026-12-03T18:00' }) as never, {} as never);

    expect(response.status).toBe(200);
    expect(after).toHaveBeenCalledWith(expect.any(Function));
    const body = await response.json();
    expect(body).toEqual({
      searchId: expect.any(String),
      cars: [
        {
          pcId: 1793,
          name: 'Near car',
          distanceKm: 1.7,
          isAvailable: true,
          isFavourite: false,
          brandModel: null,
          category: null,
          vehicleKind: null,
          seats: null,
          doors: null,
          year: null,
          fuel: null,
          features: [],
        },
      ],
    });
    expect(captureEvent).toHaveBeenCalledWith('car_sharing_search', {
      search_id: body.searchId,
      from_local: '2026-12-02T10:00',
      until_local: '2026-12-03T18:00',
      time_zone: 'Europe/Brussels',
      result_limit: 10,
      outcome: 'succeeded',
      available_result_count: 1,
      nearest_available_km_floor: 1,
    });
  });

  it('distinguishes zero available cars from a failed search', async () => {
    const session = { user: mockUser, session: {} } as never;
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(session).mockResolvedValueOnce(session);
    vi.mocked(searchAvailableCars)
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new AppError('unavailable', 'Degapp unavailable', 502));
    const search = () => POST(request({ from: '2026-12-02T10:00', until: '2026-12-03T18:00' }) as never, {} as never);

    expect((await search()).status).toBe(200);
    expect((await search()).status).toBe(502);
    expect(captureEvent).toHaveBeenNthCalledWith(
      1,
      'car_sharing_search',
      expect.objectContaining({ outcome: 'succeeded', available_result_count: 0, nearest_available_km_floor: null }),
    );
    expect(captureEvent).toHaveBeenNthCalledWith(2, 'car_sharing_search', expect.objectContaining({ outcome: 'failed' }));
    expect(vi.mocked(captureEvent).mock.calls[1][1]).not.toHaveProperty('available_result_count');
  });
});
