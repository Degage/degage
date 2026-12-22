import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/user/user.read', () => ({
  dbUserRead: vi.fn(),
  dbUserReadIdByPcId: vi.fn(),
}));

vi.mock('@/play-connector/user-id', () => ({
  readPlayUserId: vi.fn(),
}));

import { assertPlayUserMatchesPcId, playUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { readPlayUserId } from '@/play-connector/user-id';
import { dbUserRead, dbUserReadIdByPcId } from '@/storage/user/user.read';
import { user } from '../../builders/user.builder';

const givenPlay = ({ playUserId, ownerId, pcId }: { playUserId: number; ownerId: string | null; pcId: number | null }) => {
  vi.mocked(readPlayUserId).mockResolvedValueOnce(playUserId);
  vi.mocked(dbUserReadIdByPcId).mockResolvedValueOnce(ownerId);
  vi.mocked(dbUserRead).mockResolvedValueOnce(user({ pcId }));
};

describe('playUserMatchesPcId', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('accepts a Play account nobody owns for a user without pcId', async () => {
    givenPlay({ playUserId: 9999, ownerId: null, pcId: null });

    await expect(playUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).resolves.toBe(true);
    expect(readPlayUserId).toHaveBeenCalledWith('PLAY_SESSION=abc');
    expect(dbUserReadIdByPcId).toHaveBeenCalledWith(9999);
  });

  it('accepts the Play account whose id equals the user pcId', async () => {
    givenPlay({ playUserId: 9999, ownerId: 'user-1', pcId: 9999 });

    await expect(playUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).resolves.toBe(true);
  });

  it('rejects a Play account with another id than the user pcId', async () => {
    givenPlay({ playUserId: 1234, ownerId: null, pcId: 9999 });

    await expect(playUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).resolves.toBe(false);
  });

  it('rejects a Play account whose id belongs to another user', async () => {
    givenPlay({ playUserId: 9999, ownerId: 'user-2', pcId: null });

    await expect(playUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).resolves.toBe(false);
  });

  it('accepts an unowned Play account for a user that does not exist yet', async () => {
    vi.mocked(readPlayUserId).mockResolvedValueOnce(9999);
    vi.mocked(dbUserReadIdByPcId).mockResolvedValueOnce(null);

    await expect(playUserMatchesPcId(null, 'PLAY_SESSION=abc')).resolves.toBe(true);
    expect(dbUserRead).not.toHaveBeenCalled();
  });

  it('rejects an owned Play account for a user that does not exist yet', async () => {
    vi.mocked(readPlayUserId).mockResolvedValueOnce(9999);
    vi.mocked(dbUserReadIdByPcId).mockResolvedValueOnce('user-2');

    await expect(playUserMatchesPcId(null, 'PLAY_SESSION=abc')).resolves.toBe(false);
  });
});

describe('assertPlayUserMatchesPcId', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('throws pc_id_mismatch when the Play account belongs to another user', async () => {
    givenPlay({ playUserId: 9999, ownerId: 'user-2', pcId: null });

    await expect(assertPlayUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).rejects.toMatchObject({ code: 'pc_id_mismatch' });
  });

  it('passes when the ids match', async () => {
    givenPlay({ playUserId: 9999, ownerId: 'user-1', pcId: 9999 });

    await expect(assertPlayUserMatchesPcId('user-1', 'PLAY_SESSION=abc')).resolves.toBeUndefined();
  });
});
