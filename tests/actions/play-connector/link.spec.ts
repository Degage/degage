import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/assert-play-user-matches-pc-id', () => ({
  assertPlayUserMatchesPcId: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/play-connector/login', () => ({
  loginToPlay: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.upsert', () => ({
  dbPlayConnectorUpsert: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read-by-email', () => ({
  dbPlayConnectorReadByEmail: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/storage/user/user.read', () => ({
  dbUserReadIdByEmail: vi.fn().mockResolvedValue(null),
}));

import { assertPlayUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { linkPlayConnector } from '@/actions/play-connector/link';
import { PlayConnectorActionError } from '@/domain/play-connector.errors';
import { loginToPlay } from '@/play-connector/login';
import { PlayConnectorError } from '@/play-connector/errors';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';
import { dbPlayConnectorUpsert } from '@/storage/play-connector/play-connector.upsert';
import { playConnectorRecord } from '../../builders/play-connector.builder';

const TEST_KEY = randomBytes(32).toString('base64');

describe('linkPlayConnector', () => {
  beforeEach(() => {
    process.env.PLAY_CONNECTOR_ENCRYPTION_KEY = TEST_KEY;
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.PLAY_CONNECTOR_ENCRYPTION_KEY;
  });

  it('validates login before storing encrypted credentials', async () => {
    vi.mocked(loginToPlay).mockResolvedValueOnce({
      cookieHeader: 'PLAY_SESSION=abc',
      expiresAt: new Date('2026-06-20T09:00:00.000Z'),
    });
    vi.mocked(dbPlayConnectorUpsert).mockResolvedValueOnce(
      playConnectorRecord({
        email: 'user@example.com',
        sessionExpiresAt: new Date('2026-06-20T09:00:00.000Z'),
      }),
    );

    const status = await linkPlayConnector('user-1', {
      email: 'user@example.com',
      password: 'secret',
    });

    expect(loginToPlay).toHaveBeenCalledWith('user@example.com', 'secret');
    expect(dbPlayConnectorUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        email: 'user@example.com',
        encryptedPassword: expect.any(String),
        encryptedSessionCookie: expect.any(String),
      }),
    );
    expect(status.status).toBe('success');
  });

  it('refuses a Play account that does not match the user pcId', async () => {
    vi.mocked(loginToPlay).mockResolvedValueOnce({ cookieHeader: 'PLAY_SESSION=abc', expiresAt: null });
    vi.mocked(assertPlayUserMatchesPcId).mockRejectedValueOnce(new PlayConnectorActionError('pc_id_mismatch', 'mismatch'));

    await expect(linkPlayConnector('user-1', { email: 'user@example.com', password: 'secret' })).rejects.toMatchObject({
      code: 'pc_id_mismatch',
    });

    expect(assertPlayUserMatchesPcId).toHaveBeenCalledWith('user-1', 'PLAY_SESSION=abc');
    expect(dbPlayConnectorUpsert).not.toHaveBeenCalled();
  });

  it('does not store credentials when login fails', async () => {
    vi.mocked(loginToPlay).mockRejectedValueOnce(new PlayConnectorError('login_failed', 'Play login failed'));

    await expect(
      linkPlayConnector('user-1', {
        email: 'user@example.com',
        password: 'wrong',
      }),
    ).rejects.toMatchObject({ code: 'link_failed' });

    expect(dbPlayConnectorUpsert).not.toHaveBeenCalled();
  });

  it('refuses a Play email that another user already linked', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({ userId: 'user-2' }));

    await expect(
      linkPlayConnector('user-1', {
        email: 'user@example.com',
        password: 'secret',
      }),
    ).rejects.toMatchObject({ code: 'play_email_already_linked' });

    expect(loginToPlay).not.toHaveBeenCalled();
    expect(dbPlayConnectorUpsert).not.toHaveBeenCalled();
  });

  it('refuses a Degapp email that another user already signs in with', async () => {
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-2');

    await expect(
      linkPlayConnector('user-1', {
        email: 'user@example.com',
        password: 'secret',
      }),
    ).rejects.toMatchObject({ code: 'play_email_already_linked' });

    expect(loginToPlay).not.toHaveBeenCalled();
    expect(dbPlayConnectorUpsert).not.toHaveBeenCalled();
  });
});
