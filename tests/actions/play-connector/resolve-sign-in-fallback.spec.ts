import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/assert-play-user-matches-pc-id', () => ({
  playUserMatchesPcId: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/actions/play-connector/validate-credentials', () => ({
  validatePlayCredentials: vi.fn(),
}));

vi.mock('@/actions/play-connector/read-profile-name', () => ({
  readPlayProfileName: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read-by-email', () => ({
  dbPlayConnectorReadByEmail: vi.fn(),
}));

vi.mock('@/storage/play-connector/play-connector.read', () => ({
  dbPlayConnectorReadByUserId: vi.fn(),
}));

vi.mock('@/storage/user/user.read', () => ({
  dbUserReadIdByEmail: vi.fn(),
}));

import { playUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { readPlayProfileName } from '@/actions/play-connector/read-profile-name';
import { resolvePlaySignInFallback } from '@/actions/play-connector/resolve-sign-in-fallback';
import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import { dbPlayConnectorReadByUserId } from '@/storage/play-connector/play-connector.read';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';
import { playConnectorRecord } from '../../builders/play-connector.builder';

const login = { cookieHeader: 'PLAY_SESSION=abc', expiresAt: null };

describe('resolvePlaySignInFallback', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when Play rejects the credentials or is unreachable', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(null);

    await expect(resolvePlaySignInFallback('member@example.com', 'wrong')).resolves.toBeNull();
    expect(dbPlayConnectorReadByEmail).not.toHaveBeenCalled();
    expect(dbUserReadIdByEmail).not.toHaveBeenCalled();
  });

  it('signs in as the owner of the linked Play account', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({ userId: 'owner-1' }));

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toEqual({ kind: 'existing', userId: 'owner-1', login });
    expect(dbUserReadIdByEmail).not.toHaveBeenCalled();
  });

  it('links Play to an existing user without a connector', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(null);

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toEqual({ kind: 'link', userId: 'user-1', login });
  });

  it('keeps the link of a user already linked to another Play account', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(playConnectorRecord({ userId: 'user-1', email: 'other@example.com' }));

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toEqual({ kind: 'verify', userId: 'user-1', login });
  });

  it('skips the fallback when the linked user has another pcId', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({ userId: 'owner-1' }));
    vi.mocked(playUserMatchesPcId).mockResolvedValueOnce(false);

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toBeNull();
    expect(playUserMatchesPcId).toHaveBeenCalledWith('owner-1', 'PLAY_SESSION=abc');
  });

  it('does not link Play to a user with another pcId', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');
    vi.mocked(dbPlayConnectorReadByUserId).mockResolvedValueOnce(null);
    vi.mocked(playUserMatchesPcId).mockResolvedValueOnce(false);

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toBeNull();
  });

  it('does not create a user for a Play account another user owns', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);
    vi.mocked(playUserMatchesPcId).mockResolvedValueOnce(false);

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toBeNull();
    expect(playUserMatchesPcId).toHaveBeenCalledWith(null, 'PLAY_SESSION=abc');
    expect(readPlayProfileName).not.toHaveBeenCalled();
  });

  it('creates a user named after the Play profile when nobody matches', async () => {
    vi.mocked(validatePlayCredentials).mockResolvedValueOnce(login);
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);
    vi.mocked(readPlayProfileName).mockResolvedValueOnce('Jan Peeters');

    await expect(resolvePlaySignInFallback('member@example.com', 'secret')).resolves.toEqual({ kind: 'create', name: 'Jan Peeters', login });
    expect(readPlayProfileName).toHaveBeenCalledWith('PLAY_SESSION=abc', 'member@example.com');
  });
});
