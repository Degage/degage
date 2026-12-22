import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));
vi.mock('@/actions/infosession/actor', () => ({ resolveInfosessionActor: vi.fn() }));
vi.mock('@/actions/infosession/manage', () => ({ createInfosession: vi.fn(), searchInfosessionsForActor: vi.fn() }));
vi.mock('@/actions/infosession/enrollment', () => ({ enrollSelf: vi.fn() }));

import { POST as ENROLL } from '@/api/infosessions/[id]/enroll/route';
import { GET, POST } from '@/api/infosessions/route';
import { resolveInfosessionActor } from '@/actions/infosession/actor';
import { enrollSelf } from '@/actions/infosession/enrollment';
import { InfosessionForbiddenError, InfosessionFullError } from '@/actions/infosession/infosession.errors';
import { createInfosession, searchInfosessionsForActor } from '@/actions/infosession/manage';
import { auth } from '@/auth';
import { infosession } from '../../builders/infosession.builder';

const session = { user: { id: 'host-1', name: 'Host', email: 'h@x.y', role: 'user', banned: false } };
const host = { id: 'host-1', isAdmin: false, isHost: true };
const request = (url: string, body?: unknown) =>
  ({ nextUrl: new URL(url), text: async () => (body === undefined ? '' : JSON.stringify(body)) }) as never;

describe('API /api/infosessions', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when signed out', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
    const response = await GET(request('http://localhost/api/infosessions'));
    expect(response.status).toBe(401);
  });

  it('searches with the parsed filter for the caller', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(session as never);
    vi.mocked(resolveInfosessionActor).mockResolvedValueOnce(host);
    vi.mocked(searchInfosessionsForActor).mockResolvedValueOnce({ records: [infosession()], total: 1 });

    const response = await GET(request('http://localhost/api/infosessions?when=upcoming&type=owner'));

    expect(response.status).toBe(200);
    expect(searchInfosessionsForActor).toHaveBeenCalledWith(host, expect.objectContaining({ when: 'upcoming', type: 'owner' }));
    expect((await response.json()).total).toBe(1);
  });

  it('rejects an invalid filter with 400', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValueOnce(session as never);
    vi.mocked(resolveInfosessionActor).mockResolvedValueOnce(host);
    const response = await GET(request('http://localhost/api/infosessions?when=tomorrow'));
    expect(response.status).toBe(400);
  });

  it('creates with 201 and maps action errors', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(session as never);
    vi.mocked(resolveInfosessionActor).mockResolvedValue(host);
    vi.mocked(createInfosession).mockResolvedValueOnce(infosession());
    expect((await POST(request('http://localhost/api/infosessions', { type: 'owner' }))).status).toBe(201);

    vi.mocked(createInfosession).mockRejectedValueOnce(new InfosessionForbiddenError());
    const forbidden = await POST(request('http://localhost/api/infosessions', {}));
    expect(forbidden.status).toBe(403);
    expect((await forbidden.json()).code).toBe('infosession_forbidden');
  });

  it('returns 409 when enrolling in a full session', async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(session as never);
    vi.mocked(resolveInfosessionActor).mockResolvedValue(host);
    vi.mocked(enrollSelf).mockRejectedValueOnce(new InfosessionFullError());
    const response = await ENROLL(request('http://localhost/api/infosessions/x/enroll'), {
      params: Promise.resolve({ id: '660e8400-e29b-41d4-a716-446655440000' }),
    });
    expect(response.status).toBe(409);
    expect((await response.json()).code).toBe('infosession_full');
  });
});
