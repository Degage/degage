import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn(),
}));
vi.mock('@/play-connector/client', () => ({
  fetchPlay: vi.fn(),
}));

import { searchAvailableCars } from '@/actions/car/search';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';

const html = `
<div id="rij">
  <a href="#collapse-car-1793">Near car</a>
  <div>1.7 km</div>
</div>
`;

describe('searchAvailableCars', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
    vi.mocked(fetchPlay).mockResolvedValue({ html, status: 200 });
  });

  it('returns the cars from one calendar list without storing them', async () => {
    const results = await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00' });

    expect(fetchPlay).toHaveBeenCalledTimes(1);
    const path = vi.mocked(fetchPlay).mock.calls[0]?.[0] ?? '';
    expect(path.startsWith('/calendar/list?')).toBe(true);
    expect(path).toContain('pageSize=10');
    expect(results).toMatchObject([{ pcId: 1793, name: 'Near car', distanceKm: 1.7 }]);
  });

  it('passes the requested limit through as the Play page size', async () => {
    await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00', limit: 4 });

    const path = vi.mocked(fetchPlay).mock.calls[0]?.[0] ?? '';
    expect(path).toContain('pageSize=4');
  });
});
