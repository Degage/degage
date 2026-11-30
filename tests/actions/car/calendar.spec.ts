import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn(),
}));
vi.mock('@/play-connector/client', () => ({
  fetchPlay: vi.fn(),
}));
vi.mock('@/storage/car/car.find-by-pc-ids', () => ({
  dbCarFindByPcIds: vi.fn(),
}));
vi.mock('@/storage/user/user.find-by-pc-ids', () => ({
  dbUserFindIdsByPcIds: vi.fn(),
}));
vi.mock('@/storage/ride/ride.replace-for-car', () => ({
  dbRideReplaceForCar: vi.fn(),
}));

import { syncCarCalendar } from '@/actions/car/calendar';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';
import { dbCarFindByPcIds } from '@/storage/car/car.find-by-pc-ids';
import { dbUserFindIdsByPcIds } from '@/storage/user/user.find-by-pc-ids';
import { dbRideReplaceForCar } from '@/storage/ride/ride.replace-for-car';

const car = { id: '550e8400-e29b-41d4-a716-446655440010', pcId: 1793, name: 'Near car' };
const borrower = { id: '550e8400-e29b-41d4-a716-446655440011', pcId: '42' };

describe('syncCarCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
    vi.mocked(dbCarFindByPcIds).mockResolvedValue([car]);
    vi.mocked(dbUserFindIdsByPcIds).mockResolvedValue([borrower]);
    vi.mocked(dbRideReplaceForCar).mockImplementation(async (_carId, rides) =>
      rides.map((ride, index) => ({
        ...ride,
        id: `550e8400-e29b-41d4-a716-44665544001${index}`,
        lastSyncedAt: new Date('2026-12-01T00:00:00Z'),
        createdAt: new Date('2026-12-01T00:00:00Z'),
        updatedAt: new Date('2026-12-01T00:00:00Z'),
      })),
    );
  });

  it('stores one car calendar and links a borrower who already has an account', async () => {
    vi.mocked(fetchPlay).mockResolvedValue({
      html: JSON.stringify([{ id: 123, start: '2026-12-02 10:00', end: '2026-12-02 12:00', status: 'ACCEPTED', userId: '42' }]),
      status: 200,
    });

    const calendar = await syncCarCalendar('user-1', { pcIds: [1793] });

    expect(fetchPlay).toHaveBeenCalledTimes(1);
    expect(fetchPlay).toHaveBeenCalledWith('/calendarevents/car?id=1793&separator=', 'PLAY_SESSION=1');
    expect(dbRideReplaceForCar).toHaveBeenCalledWith(car.id, [
      expect.objectContaining({
        carId: car.id,
        borrowerId: borrower.id,
        status: 'confirmed',
        reservationPcId: 123,
      }),
    ]);
    const stored = vi.mocked(dbRideReplaceForCar).mock.calls[0]?.[1][0];
    expect(stored !== undefined && stored.startsAt < stored.endsAt).toBe(true);
    expect(calendar.available).toBe(true);
    expect(calendar.cars).toEqual([car]);
    expect(calendar.rides).toHaveLength(1);
  });

  it('stops after one unrecognized body and does not store rides', async () => {
    vi.mocked(dbCarFindByPcIds).mockResolvedValue([car, { id: '550e8400-e29b-41d4-a716-446655440012', pcId: 1401, name: 'Far car' }]);
    vi.mocked(fetchPlay).mockResolvedValue({ html: '<div>not intervals</div>', status: 200 });

    const calendar = await syncCarCalendar('user-1', { pcIds: [1793, 1401] });

    expect(fetchPlay).toHaveBeenCalledTimes(1);
    expect(dbRideReplaceForCar).not.toHaveBeenCalled();
    expect(calendar).toEqual({ available: false, cars: [], rides: [] });
  });
});
