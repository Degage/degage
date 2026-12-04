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

const calendarCarsHtml = `
<div id="rij">
  <a data-toggle="collapse" href="#collapseExample-2670">Passata</a>
  <a style="display: none">/cars/view?id=2670</a>
  <a style="display: none">Volkswagen Passat</a>
  <a style="display: none">CAR</a>
  <div>0.0 km</div>
</div>
<div id="rij">
  <a data-toggle="collapse" href="#collapseExample-1793">Near car</a>
  <a style="display: none">/cars/view?id=1793</a>
  <a style="display: none">Renault Captur</a>
  <a style="display: none">CAR</a>
  <div>1.7 km</div>
</div>
`;

const calendarListHtml = `
<div id="rij">
  <a href="#collapse-car-1793">Near car</a>
  <div>1.7 km</div>
</div>
`;

const carPrefsHtml = `
<form action="/carprefs" method="POST">
  <input type="checkbox" value="true" name="included[2670]" checked="">
  <input type="checkbox" value="true" name="included[1793]">
</form>
`;

describe('searchAvailableCars', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
    vi.mocked(fetchPlay).mockImplementation(async (path: string) => {
      if (path === '/calendar/cars') return { html: calendarCarsHtml, status: 200 };
      if (path.startsWith('/calendar/list?')) return { html: calendarListHtml, status: 200 };
      if (path === '/carprefs') return { html: carPrefsHtml, status: 200 };
      throw new Error(`Unexpected path: ${path}`);
    });
  });

  it('combines nearby cars, availability, and favourites without storing them', async () => {
    const results = await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00' });

    expect(fetchPlay).toHaveBeenCalledTimes(3);
    const listCall = vi.mocked(fetchPlay).mock.calls.find(([path]) => path.startsWith('/calendar/list?'));
    expect(listCall?.[0]).toContain('pageSize=10');
    expect(results).toMatchObject([
      { pcId: 2670, name: 'Passata', distanceKm: 0, isAvailable: false, isFavorite: true },
      { pcId: 1793, name: 'Near car', distanceKm: 1.7, isAvailable: true, isFavorite: false },
    ]);
  });

  it('keeps the nearest cars and still returns up to limit available cars', async () => {
    const results = await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00', limit: 1 });

    const listCall = vi.mocked(fetchPlay).mock.calls.find(([path]) => path.startsWith('/calendar/list?'));
    expect(listCall?.[0]).toContain('pageSize=1');
    expect(results.map((car) => ({ pcId: car.pcId, isAvailable: car.isAvailable, isFavorite: car.isFavorite }))).toEqual([
      { pcId: 2670, isAvailable: false, isFavorite: true },
      { pcId: 1793, isAvailable: true, isFavorite: false },
    ]);
  });
});
