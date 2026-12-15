import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock('@/actions/car-onboarding/list-mine', () => ({
  listMyCarOnboardings: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));

import { GET } from '@/api/car-onboardings/mine/route';
import { auth } from '@/auth';
import { listMyCarOnboardings } from '@/actions/car-onboarding/list-mine';
import { carOnboarding } from '../../builders/car-onboarding.builder';

describe('GET /api/car-onboardings/mine', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const mockUser = { id: 'user-id', name: 'User', email: 'user@example.com', role: 'user', banned: false };

  it('returns 401 without a session', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(null as any);
    const response = await GET({} as any, { params: Promise.resolve({}) });
    expect(response.status).toBe(401);
    expect(listMyCarOnboardings).not.toHaveBeenCalled();
  });

  it('returns the signed-in user’s onboardings', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockUser } as any);
    vi.mocked(listMyCarOnboardings).mockResolvedValueOnce([carOnboarding({ owner: { id: mockUser.id } })]);
    const response = await GET({} as any, { params: Promise.resolve({}) });
    expect(response.status).toBe(200);
    expect((await response.json()).records).toHaveLength(1);
    expect(listMyCarOnboardings).toHaveBeenCalledWith(expect.objectContaining({ id: mockUser.id }));
  });
});
