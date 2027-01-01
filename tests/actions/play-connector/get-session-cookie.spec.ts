import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/play-connector/login', () => ({
  loginToPlay: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read', () => ({
  dbPlayConnectorReadByUserId: vi.fn(),
}));

vi.mock('@/storage/utils', () => ({ getPrismaClient: vi.fn() }));

import { readOwnedCars } from '@/actions/car/owned-cars';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { loginToPlay } from '@/play-connector/login';
import { PlayConnectorError } from '@/play-connector/errors';
import { encryptPlayConnectorSecret } from '@/play-connector/crypto';
import { dbPlayConnectorReadByUserId } from '@/storage/play-connector/play-connector.read';
import { getPrismaClient } from '@/storage/utils';
import { playConnectorRecord } from '../../builders/play-connector.builder';

const TEST_KEY = randomBytes(32).toString('base64');

describe('getPlaySessionCookie', () => {
  const updateMany = vi.fn();
  beforeEach(() => {
    vi.mocked(getPrismaClient).mockReturnValue({ playConnector: { updateMany } } as never);
    process.env.PLAY_CONNECTOR_ENCRYPTION_KEY = TEST_KEY;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete process.env.PLAY_CONNECTOR_ENCRYPTION_KEY;
  });

  it('throws when connector is not configured', async () => {
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(null);

    await expect(getPlaySessionCookie('user-1')).rejects.toMatchObject({ code: 'not_configured' });
  });

  it('returns cached cookie when session is still valid', async () => {
    vi.setSystemTime(new Date('2026-06-18T12:00:00.000Z'));
    const cookieHeader = 'PLAY_SESSION=cached';
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({
        encryptedSessionCookie: encryptPlayConnectorSecret(cookieHeader),
        sessionExpiresAt: new Date('2026-06-18T13:00:00.000Z'),
      }),
    );

    const result = await getPlaySessionCookie('user-1');
    expect(result.cookieHeader).toBe(cookieHeader);
    expect(loginToPlay).not.toHaveBeenCalled();
  });

  it('expires only the rejected owner session so My cars can retry with a new login', async () => {
    const row = playConnectorRecord({
      encryptedSessionCookie: encryptPlayConnectorSecret('PLAY_SESSION=cached'),
      sessionExpiresAt: new Date(Date.now() + 60_000),
    });
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(row);
    vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }));

    await expect(readOwnedCars(row.userId)).rejects.toMatchObject({ status: 401 });
    expect(updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: row.id, encryptedSessionCookie: row.encryptedSessionCookie },
      data: { encryptedSessionCookie: null, sessionExpiresAt: null },
    });
  });

  it('blocks login attempts during backoff', async () => {
    vi.setSystemTime(new Date('2026-06-18T12:00:00.000Z'));
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({
        loginBlockedUntil: new Date('2026-06-18T12:00:05.000Z'),
      }),
    );

    await expect(getPlaySessionCookie('user-1')).rejects.toMatchObject({ code: 'credentials_invalid' });
    expect(loginToPlay).not.toHaveBeenCalled();
  });

  it('retries login twice and records failure', async () => {
    vi.setSystemTime(new Date('2026-06-18T12:00:00.000Z'));
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({
        encryptedPassword: encryptPlayConnectorSecret('secret'),
        encryptedSessionCookie: null,
        sessionExpiresAt: null,
      }),
    );
    vi.mocked(loginToPlay).mockRejectedValue(new PlayConnectorError('login_failed', 'Play login failed'));

    const promise = getPlaySessionCookie('user-1').catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(2000);
    const error = await promise;

    expect(error).toMatchObject({ code: 'login_failed' });
    expect(loginToPlay).toHaveBeenCalledTimes(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: playConnectorRecord().id, updatedAt: playConnectorRecord().updatedAt },
      data: expect.objectContaining({ credentialsInvalid: true }),
    });
  });

  it('keeps the link usable after a temporary outage', async () => {
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({ encryptedPassword: encryptPlayConnectorSecret('secret') }),
    );
    vi.mocked(loginToPlay).mockRejectedValue(new PlayConnectorError('fetch_failed', 'Timeout'));

    const result = expect(getPlaySessionCookie('user-1')).rejects.toMatchObject({ code: 'fetch_failed' });
    await vi.advanceTimersByTimeAsync(2000);
    await result;
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('refreshes session and clears failure state on successful login', async () => {
    vi.setSystemTime(new Date('2026-06-18T12:00:00.000Z'));
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({
        encryptedPassword: encryptPlayConnectorSecret('secret'),
        encryptedSessionCookie: null,
        sessionExpiresAt: null,
      }),
    );
    vi.mocked(loginToPlay).mockResolvedValueOnce({
      cookieHeader: 'PLAY_SESSION=fresh',
      expiresAt: new Date('2026-06-18T13:00:00.000Z'),
    });
    updateMany.mockResolvedValueOnce({ count: 1 });

    const result = await getPlaySessionCookie('user-1');
    expect(result.cookieHeader).toBe('PLAY_SESSION=fresh');
    expect(updateMany.mock.calls[0][0].data.credentialsInvalid).toBe(false);
  });

  it('discards the previous account session if the link changed during login', async () => {
    const row = playConnectorRecord({ encryptedPassword: encryptPlayConnectorSecret('secret') });
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(row);
    vi.mocked(loginToPlay).mockResolvedValueOnce({ cookieHeader: 'PLAY_SESSION=old', expiresAt: null });
    updateMany.mockResolvedValueOnce({ count: 0 });

    await expect(getPlaySessionCookie('user-1')).rejects.toMatchObject({ code: 'not_configured' });
    expect(updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: row.id, encryptedPassword: row.encryptedPassword },
      data: expect.anything(),
    });
  });

  it('falls back to a default TTL when Play returns a session cookie without expiry', async () => {
    vi.setSystemTime(new Date('2026-06-18T12:00:00.000Z'));
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(
      playConnectorRecord({
        encryptedPassword: encryptPlayConnectorSecret('secret'),
        encryptedSessionCookie: null,
        sessionExpiresAt: null,
      }),
    );
    vi.mocked(loginToPlay).mockResolvedValueOnce({
      cookieHeader: 'PLAY_SESSION=session-only',
      expiresAt: null,
    });
    updateMany.mockResolvedValueOnce({ count: 1 });

    await getPlaySessionCookie('user-1');

    expect(updateMany.mock.calls[0][0].data.sessionExpiresAt).toEqual(new Date('2026-06-18T12:15:00.000Z'));
  });
});
