import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn(),
}));
vi.mock('@/play-connector/client', () => ({
  fetchPlay: vi.fn(),
}));

import { syncCarCalendar } from '@/actions/car/calendar';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';

describe('syncCarCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
  });

  it('returns the reservation intervals for each requested car', async () => {
    vi.mocked(fetchPlay).mockResolvedValue({
      html: JSON.stringify([{ id: 123, start: '2026-12-02 10:00', end: '2026-12-02 12:00', status: 'ACCEPTED', userId: '42' }]),
      status: 200,
    });

    const calendar = await syncCarCalendar('user-1', { pcIds: [1793] });

    expect(fetchPlay).toHaveBeenCalledTimes(1);
    expect(fetchPlay).toHaveBeenCalledWith('/calendarevents/car?id=1793&separator=', 'PLAY_SESSION=1', expect.anything());
    expect(calendar.available).toBe(true);
    expect(calendar.rides).toHaveLength(1);
    expect(calendar.rides[0]).toMatchObject({ carPcId: 1793, status: 'confirmed' });
    const ride = calendar.rides[0];
    expect(ride !== undefined && ride.startsAt < ride.endsAt).toBe(true);
  });

  it('stops after one unrecognized body', async () => {
    vi.mocked(fetchPlay).mockResolvedValue({ html: '<div>not intervals</div>', status: 200 });

    const calendar = await syncCarCalendar('user-1', { pcIds: [1793, 1401] });

    expect(fetchPlay).toHaveBeenCalledTimes(1);
    expect(calendar).toEqual({ available: false, rides: [] });
  });
});
