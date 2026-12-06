import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

import { CarSharingWeekGrid } from '@/app/car-sharing/week-grid';
import { degappDateTime } from '@/app/car-sharing/degapp-time';

const car = {
  pcId: 1793,
  name: 'Near car',
  distanceKm: 1.7,
  isAvailable: true,
  isFavourite: false,
  brandModel: null,
  category: null,
  vehicleKind: null,
  seats: null,
  doors: null,
  year: null,
  fuel: null,
  features: [],
};

const period = { from: '2026-12-02T10:00', until: '2026-12-03T18:00' };

describe('CarSharingWeekGrid', () => {
  afterEach(() => {
    cleanup();
  });

  it('groups personal reservations by car and keeps their status on each interval', () => {
    const ride = {
      carPcId: car.pcId,
      status: 'confirmed' as const,
      startsAt: degappDateTime('2026-12-02 10:00')!,
      endsAt: degappDateTime('2026-12-02 12:00')!,
    };
    const booking = { ...ride, carName: car.name, reservationPcId: 1 };
    const other = { ...booking, carPcId: 22, carName: 'Another car', reservationPcId: 2 };
    render(
      <CarSharingWeekGrid
        cars={[car]}
        rides={[ride]}
        period={period}
        reservations={[
          booking,
          other,
          {
            ...other,
            reservationPcId: 3,
            status: 'requested',
            startsAt: degappDateTime('2026-12-03 10:00')!,
            endsAt: degappDateTime('2026-12-03 11:00')!,
          },
        ]}
      />,
    );
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([car.name, 'Another car']);
    expect(screen.getAllByRole('button', { name: /reservations.accepted · 10:00–12:00/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /reservations.pending · 10:00–11:00/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '10:00–12:00' })).toBeNull();
  });

  it('places reserved time and the searched period on a 7:00–23:00 track', () => {
    render(
      <CarSharingWeekGrid
        cars={[car]}
        period={period}
        rides={[
          {
            carPcId: car.pcId,
            status: 'confirmed',
            startsAt: degappDateTime('2026-12-02 10:00')!,
            endsAt: degappDateTime('2026-12-02 12:00')!,
          },
          {
            carPcId: car.pcId,
            status: 'declined',
            startsAt: degappDateTime('2026-12-02 13:00')!,
            endsAt: degappDateTime('2026-12-02 14:00')!,
          },
        ]}
      />,
    );

    // Dec 1 (day before) through Dec 4 (day after) for period Dec 2–Dec 3.
    const headerRow = screen.getAllByRole('row')[0];
    const dayHeaders = Array.from(headerRow?.querySelectorAll('th') ?? []).slice(1);
    expect(dayHeaders.map((th) => th.textContent)).toEqual(['Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec']);

    const reserved = screen.getByRole('button', { name: '10:00–12:00' });
    expect(screen.queryByRole('button', { name: '13:00–14:00' })).toBeNull();

    const searched = screen.getByRole('button', { name: '10:00–23:00' });
    expect(screen.getByRole('button', { name: '07:00–18:00' })).toBeTruthy();
    expect(reserved.style.left).toBe(searched.style.left);
    expect(parseFloat(reserved.style.width)).toBeLessThan(parseFloat(searched.style.width));
  });
});
