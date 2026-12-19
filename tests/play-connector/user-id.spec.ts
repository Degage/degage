import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/play-connector/client', () => ({
  fetchPlay: vi.fn(),
}));

import { fetchPlay } from '@/play-connector/client';
import { readPlayUserId } from '@/play-connector/user-id';

describe('readPlayUserId', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('reads the Play user id from the profile edit link', async () => {
    vi.mocked(fetchPlay).mockResolvedValueOnce({ html: '<a href="/profile/edit?userId=9999">Edit</a>', status: 200 });

    await expect(readPlayUserId('PLAY_SESSION=abc')).resolves.toBe(9999);
    expect(fetchPlay).toHaveBeenCalledWith('/profile', 'PLAY_SESSION=abc');
  });

  it('throws when the profile page has no user id', async () => {
    vi.mocked(fetchPlay).mockResolvedValueOnce({ html: '<p>login</p>', status: 200 });

    await expect(readPlayUserId('PLAY_SESSION=abc')).rejects.toMatchObject({ code: 'fetch_failed' });
  });
});
