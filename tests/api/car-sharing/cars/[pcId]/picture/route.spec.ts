import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock('@/actions/car/picture', () => ({
  getCarPicture: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));

import { GET } from '@/api/car-sharing/cars/[pcId]/picture/route';
import { getCarPicture } from '@/actions/car/picture';
import { auth } from '@/auth';

const mockUser = {
  id: 'user-id',
  name: 'User',
  email: 'user@example.com',
  role: 'user',
  banned: false,
};

const request = (pcId: string) => new Request(`http://localhost/api/car-sharing/cars/${pcId}/picture`);

describe('GET /api/car-sharing/cars/[pcId]/picture', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);

    const response = await GET(request('2670') as never, { params: Promise.resolve({ pcId: '2670' }) });

    expect(response.status).toBe(401);
  });

  it('returns 400 when pcId is not a positive integer', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser, session: {} } as never);

    const response = await GET(request('abc') as never, { params: Promise.resolve({ pcId: 'abc' }) });

    expect(response.status).toBe(400);
    expect(getCarPicture).not.toHaveBeenCalled();
  });

  it('returns the proxied image bytes with cache headers', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff]);
    vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser, session: {} } as never);
    vi.mocked(getCarPicture).mockResolvedValueOnce({ body: bytes.buffer, contentType: 'image/jpeg' });

    const response = await GET(request('2670') as never, { params: Promise.resolve({ pcId: '2670' }) });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/jpeg');
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=3600');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });
});
