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

    expect(screen.getByText('Near car')).toBeTruthy();
    expect(screen.queryByText('10:00–12:00')).toBeNull();

    // Dec 1 (day before) through Dec 4 (day after) for period Dec 2–Dec 3.
    const headerRow = screen.getAllByRole('row')[0];
    const dayHeaders = Array.from(headerRow?.querySelectorAll('th') ?? []).slice(1);
    expect(dayHeaders.map((th) => th.textContent)).toEqual(['Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec']);

    const reserved = screen.getByRole('button', { name: '10:00–12:00' });
    expect(reserved.className).toContain('bg-stone-900');
    const reservedWidth = Number.parseFloat(reserved.style.width);
    expect(Number.parseFloat(reserved.style.left)).toBeGreaterThan(0);
    expect(reservedWidth).toBeGreaterThan(0);
    expect(reservedWidth).toBeLessThan(100);
    expect(screen.queryByRole('button', { name: '13:00–14:00' })).toBeNull();

    const searched = screen.getAllByRole('button').filter((node) => node.className.includes('bg-[var(--public-brand)]'));
    expect(searched.map((node) => node.getAttribute('aria-label'))).toEqual(['10:00–23:00', '07:00–18:00']);
    expect(reservedWidth).toBeLessThan(Number.parseFloat(searched[0]?.style.width ?? '0'));
  });
});
