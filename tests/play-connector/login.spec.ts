import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loginToPlay } from '@/play-connector/login';

describe('loginToPlay', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns cookie header and expiry on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 302,
        headers: {
          getSetCookie: () => ['PLAY_SESSION=abc; Path=/; Max-Age=3600'],
        },
      }),
    );

    const result = await loginToPlay('user@example.com', 'password');
    expect(result.cookieHeader).toBe('PLAY_SESSION=abc');
    expect(result.expiresAt).not.toBeNull();
  });

  it('throws when login returns no cookies', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 401,
        headers: { getSetCookie: () => [] },
      }),
    );

    await expect(loginToPlay('user@example.com', 'wrong')).rejects.toMatchObject({ code: 'login_failed' });
  });

  it.each([429, 503, 200])('treats an unexpected login response (%i) as a service failure', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
    await expect(loginToPlay('user@example.com', 'password')).rejects.toMatchObject({ code: 'fetch_failed' });
  });

  it('throws a fetch_failed error when Play cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError')));

    await expect(loginToPlay('user@example.com', 'password')).rejects.toMatchObject({ code: 'fetch_failed' });
  });

  it('passes a timeout signal to the login request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 302,
      headers: { getSetCookie: () => ['PLAY_SESSION=abc; Path=/; Max-Age=3600'] },
    });
    vi.stubGlobal('fetch', fetchMock);

    await loginToPlay('user@example.com', 'password');
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});
