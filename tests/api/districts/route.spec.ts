import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock('@/actions/district/search', () => ({
  searchDistricts: vi.fn(),
}));

vi.mock('@/actions/district/create', () => ({
  createDistrict: vi.fn(),
}));

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));

import { GET, POST } from '@/api/districts/route';
import { auth } from '@/auth';
import { searchDistricts } from '@/actions/district/search';
import { createDistrict } from '@/actions/district/create';
import { district } from '../../builders/district.builder';

describe('API Route - GET /api/districts', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const mockAdminUser = {
    id: 'admin-id',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    banned: false,
  };

  const mockRegularUser = {
    id: 'user-id',
    name: 'User',
    email: 'user@example.com',
    role: 'user',
    banned: false,
  };

  describe('authentication', () => {
    it('returns 401 when no session exists', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
      } as any;

      const response = await GET(request);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(searchDistricts).not.toHaveBeenCalled();
    });

    it('returns 401 when session has no user', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: null } as any);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
      } as any;

      const response = await GET(request);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(searchDistricts).not.toHaveBeenCalled();
    });
  });

  describe('GET returns list for authenticated users', () => {
    it('returns 200 when regular user requests list', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockRegularUser } as any);
      vi.mocked(searchDistricts).mockResolvedValueOnce({
        records: [district({ name: 'Gent - Binnenstad' })],
        total: 1,
      });

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
      } as any;

      const response = await GET(request);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.records).toHaveLength(1);
      expect(json.total).toBe(1);
      expect(searchDistricts).toHaveBeenCalledTimes(1);
    });

    it('returns 200 when admin requests list', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockAdminUser } as any);
      vi.mocked(searchDistricts).mockResolvedValueOnce({
        records: [district({ name: 'Mechelen' })],
        total: 1,
      });

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
      } as any;

      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(searchDistricts).toHaveBeenCalledTimes(1);
    });
  });
});

describe('API Route - POST /api/districts', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const mockAdminUser = {
    id: 'admin-id',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
    banned: false,
  };

  const mockRegularUser = {
    id: 'user-id',
    name: 'User',
    email: 'user@example.com',
    role: 'user',
    banned: false,
  };

  const validDistrictBody = {
    id: null,
    name: 'Gent - Binnenstad',
    createdAt: null,
    updatedAt: null,
  };

  describe('authentication', () => {
    it('returns 401 when no session exists', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
        json: vi.fn().mockResolvedValue(validDistrictBody),
      } as any;

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(createDistrict).not.toHaveBeenCalled();
    });

    it('returns 401 when session has no user', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: null } as any);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
        json: vi.fn().mockResolvedValue(validDistrictBody),
      } as any;

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(createDistrict).not.toHaveBeenCalled();
    });
  });

  describe('authorization - POST admin only', () => {
    it('returns 403 when regular user attempts to create', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockRegularUser } as any);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
        json: vi.fn().mockResolvedValue(validDistrictBody),
      } as any;

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(403);
      expect(json.code).toBe('forbidden');
      expect(json.errors[0].message).toBe('Access denied');
      expect(createDistrict).not.toHaveBeenCalled();
    });

    it('returns 201 when admin creates district', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockAdminUser } as any);
      const created = district({ id: 'new-id', name: 'Gent - Binnenstad' });
      vi.mocked(createDistrict).mockResolvedValueOnce(created);

      const request = {
        nextUrl: new URL('http://localhost/api/districts'),
        json: vi.fn().mockResolvedValue(validDistrictBody),
      } as any;

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(201);
      expect(json.name).toBe('Gent - Binnenstad');
      expect(createDistrict).toHaveBeenCalledTimes(1);
    });
  });
});
