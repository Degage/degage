import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/play-connector/login', () => ({
  loginToPlay: vi.fn(),
}));

import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import { PlayConnectorError } from '@/play-connector/errors';
import { loginToPlay } from '@/play-connector/login';

describe('validatePlayCredentials', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns the login result when Play accepts the credentials', async () => {
    const login = { cookieHeader: 'PLAY_SESSION=abc', expiresAt: null };
    vi.mocked(loginToPlay).mockResolvedValueOnce(login);

    await expect(validatePlayCredentials('member@example.com', 'secret')).resolves.toBe(login);
  });

  it.each(['login_failed', 'fetch_failed'] as const)('returns null on a %s Play error', async (code) => {
    vi.mocked(loginToPlay).mockRejectedValueOnce(new PlayConnectorError(code, 'nope'));

    await expect(validatePlayCredentials('member@example.com', 'secret')).resolves.toBeNull();
  });

  it('rethrows unexpected errors', async () => {
    vi.mocked(loginToPlay).mockRejectedValueOnce(new Error('boom'));

    await expect(validatePlayCredentials('member@example.com', 'secret')).rejects.toThrow('boom');
  });
});
