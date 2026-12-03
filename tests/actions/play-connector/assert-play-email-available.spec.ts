import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/play-connector/play-connector.read-by-email', () => ({
  dbPlayConnectorReadByEmail: vi.fn(),
}));

vi.mock('@/storage/user/user.read', () => ({
  dbUserReadIdByEmail: vi.fn(),
}));

import { assertPlayEmailAvailable } from '@/actions/play-connector/assert-play-email-available';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';
import { playConnectorRecord } from '../../builders/play-connector.builder';

describe('assertPlayEmailAvailable', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('passes when no connector and no other user uses the email', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce(null);

    await expect(assertPlayEmailAvailable('member@example.com', 'user-1')).resolves.toBeUndefined();
  });

  it('passes when the same user already owns the email', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-1');

    await expect(assertPlayEmailAvailable('member@example.com', 'user-1')).resolves.toBeUndefined();
  });

  it('passes when the same user already linked the email', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({ userId: 'user-1' }));

    await expect(assertPlayEmailAvailable('member@example.com', 'user-1')).resolves.toBeUndefined();
  });

  it('throws when another user linked the email', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(playConnectorRecord({ userId: 'user-2' }));

    await expect(assertPlayEmailAvailable('member@example.com', 'user-1')).rejects.toMatchObject({ code: 'play_email_already_linked' });
    expect(dbUserReadIdByEmail).not.toHaveBeenCalled();
  });

  it('throws when another user already signs in with the email', async () => {
    vi.mocked(dbPlayConnectorReadByEmail).mockResolvedValueOnce(null);
    vi.mocked(dbUserReadIdByEmail).mockResolvedValueOnce('user-2');

    await expect(assertPlayEmailAvailable('member@example.com', 'user-1')).rejects.toMatchObject({ code: 'play_email_already_linked' });
  });
});
