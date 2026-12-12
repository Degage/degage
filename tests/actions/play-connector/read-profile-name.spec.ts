import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/play-connector/client', () => ({
  fetchPlay: vi.fn(),
}));

vi.mock('@/play-connector/parsers/profile-page.parser', () => ({
  parsePlayProfileNameFromHtml: vi.fn(),
}));

import { readPlayProfileName } from '@/actions/play-connector/read-profile-name';
import { fetchPlay } from '@/play-connector/client';
import { parsePlayProfileNameFromHtml } from '@/play-connector/parsers/profile-page.parser';

describe('readPlayProfileName', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns first and last name from the Play profile', async () => {
    vi.mocked(fetchPlay).mockResolvedValueOnce({ html: '<html />', status: 200 });
    vi.mocked(parsePlayProfileNameFromHtml).mockReturnValueOnce({ firstName: 'Jan', lastName: 'Peeters' });

    await expect(readPlayProfileName('PLAY_SESSION=abc', 'jan@example.com')).resolves.toBe('Jan Peeters');
    expect(fetchPlay).toHaveBeenCalledWith('/profile', 'PLAY_SESSION=abc');
  });

  it('falls back to the email name when the profile has no name', async () => {
    vi.mocked(fetchPlay).mockResolvedValueOnce({ html: '<html />', status: 200 });
    vi.mocked(parsePlayProfileNameFromHtml).mockReturnValueOnce(null);

    await expect(readPlayProfileName('PLAY_SESSION=abc', 'jan@example.com')).resolves.toBe('jan');
  });

  it('falls back to the email name when Play cannot be read', async () => {
    vi.mocked(fetchPlay).mockRejectedValueOnce(new Error('offline'));

    await expect(readPlayProfileName('PLAY_SESSION=abc', 'jan@example.com')).resolves.toBe('jan');
  });
});
