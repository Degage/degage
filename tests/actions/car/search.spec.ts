import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn(),
}));

import { searchAvailableCars } from '@/actions/car/search';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';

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
  let availability: string;
  beforeEach(() => {
    availability = calendarListHtml + '<p id="pagination" name="1,1"></p>';
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
    vi.stubGlobal('fetch', async (url: string) => {
      const path = new URL(url).pathname;
      if (path === '/calendar/cars') return new Response(calendarCarsHtml);
      if (path === '/calendar/list') return new Response(availability);
      if (path === '/carprefs') return new Response(carPrefsHtml);
      throw new Error(`Unexpected path: ${path}`);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('expires only the session used by a search that returned to login', async () => {
    const expire = vi.fn();
    vi.mocked(getPlaySessionCookie).mockResolvedValueOnce({ cookieHeader: 'expired', expire });
    vi.stubGlobal('fetch', async () => new Response('<form action="/login" method="POST"></form>'));
    await expect(searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00' })).rejects.toMatchObject({ status: 401 });
    expect(expire).toHaveBeenCalledOnce();
  });

  it('combines nearby cars, availability, and favourites', async () => {
    const results = await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00' });

    expect(results).toMatchObject([
      { pcId: 2670, name: 'Passata', distanceKm: 0, isAvailable: false, isFavourite: true },
      { pcId: 1793, name: 'Near car', distanceKm: 1.7, isAvailable: true, isFavourite: false },
    ]);
  });

  it('keeps a favourite bookable beyond the display limit but leaves its availability unknown beyond the Degapp page', async () => {
    const period = { from: '2026-12-02T10:00', until: '2026-12-03T18:00', limit: 1 };
    availability = calendarListHtml + '<p id="pagination" name="2,2"></p>';
    const [unknown] = await searchAvailableCars('user-1', period);
    expect(unknown).toMatchObject({ pcId: 2670, isAvailable: null });

    availability =
      calendarListHtml + '<div id="rij"><a href="#collapse-car-2670">Passata</a><div>0 km</div></div><p id="pagination" name="2,1"></p>';
    const [available] = await searchAvailableCars('user-1', period);
    expect(available).toMatchObject({ pcId: 2670, isAvailable: true });
  });

  it('keeps the nearest cars and still returns up to limit available cars', async () => {
    const results = await searchAvailableCars('user-1', { from: '2026-12-02T10:00', until: '2026-12-03T18:00', limit: 1 });

    expect(results.map((car) => ({ pcId: car.pcId, isAvailable: car.isAvailable, isFavourite: car.isFavourite }))).toEqual([
      { pcId: 2670, isAvailable: false, isFavourite: true },
      { pcId: 1793, isAvailable: true, isFavourite: false },
    ]);
  });
});
