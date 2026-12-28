import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/actions/play-connector/get-session-cookie', () => ({ getPlaySessionCookie: vi.fn() }));
vi.mock('@/play-connector/client', () => ({ fetchPlay: vi.fn() }));
vi.mock('@/storage/user/user.read', () => ({ dbUserReadPcId: vi.fn() }));
import { reservationsInWindow, upcomingReservations } from '@/actions/car/reservations';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlay } from '@/play-connector/client';
import { dbUserReadPcId } from '@/storage/user/user.read';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('finds the earliest current or upcoming trip across both statuses and reads later pages for the list', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-03-05T12:00:00Z'));
  vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'member-session' });
  vi.mocked(fetchPlay).mockImplementation(async (path, cookie) => {
    expect(cookie).toBe('member-session');
    if (path === '/profile') return { html: '<a href="/profile/edit?userId=42">Edit profile</a>', status: 200 };
    if (path.startsWith('/trip?')) {
      const note = path === '/trip?id=12' ? 'Pickup for this trip' : '';
      return { html: `<dl><dt>Auto</dt><dd><a href="/cars/view?id=3">Milo</a></dd><dt>Opmerkingen</dt><dd>${note}</dd></dl>`, status: 200 };
    }
    if (path === '/cars/view?id=3')
      return {
        html: '<p><strong>Eigenaar:</strong>Owner<br><strong>Tel:</strong>123</p><div><strong>Opmerkingen:</strong><p>Pickup note</p></div>',
        status: 200,
      };
    const query = new URL(path, 'https://example.test').searchParams;
    const pending = query.get('filter') === 'status=REQUEST';
    const page = Number(query.get('page'));
    const day = pending ? '05' : ['01', '06', '07'][page - 1];
    const id = pending ? '1' : String(10 + page);
    const html = `<table id="dataTables-trips"><tbody><tr>
      <td><a href="/cars/view?id=3">Milo</a></td><td>do ${day} mrt 2026 12:00</td><td>do ${day} mrt 2026 18:00</td>
      <td><a href="/profile/byid?userId=42">Borrower</a><a href="/trip?id=${id}">Trip</a></td></tr></tbody></table>
      <p id="pagination" name="${pending ? '1,1' : '101,3'}"></p>`;
    return { html, status: 200 };
  });
  const next = await upcomingReservations('member', true);
  expect(next.reservations.map((row) => row.reservationPcId)).toEqual([1]);
  expect(next.reservations[0].details).toEqual({ ownerName: 'Owner', ownerPhone: '123', remarks: [] });
  const { reservations } = await upcomingReservations('member', false);
  expect(reservations.map((row) => row.reservationPcId)).toEqual([1, 12, 13]);
  expect(reservations.map((row) => row.details?.remarks)).toEqual([[], ['Pickup for this trip'], []]);
});

it('includes rides spanning the window and excludes rides touching either boundary', async () => {
  vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'member-session' });
  vi.mocked(fetchPlay).mockImplementation(async (path) => {
    if (path === '/profile') return { html: '<a href="/profile/edit?userId=42">Edit profile</a>', status: 200 };
    const pending = new URL(path, 'https://example.test').searchParams.get('filter') === 'status=REQUEST';
    const rows = [
      ['01', '02'],
      ['01', '05'],
      ['03', '04'],
      ['04', '05'],
    ].map(
      ([from, until], i) =>
        `<tr><td><a href="/cars/view?id=3">Milo</a></td>
           <td>di ${from} mrt 2026 12:00</td><td>di ${until} mrt 2026 12:00</td>
           <td><a href="/profile/byid?userId=42">Borrower</a><a href="/trip?id=${(pending ? 10 : 20) + i}">Trip</a></td></tr>`,
    );
    return { html: `<table id="dataTables-trips"><tbody>${rows.join('')}</tbody></table><p id="pagination" name="101,3"></p>`, status: 200 };
  });
  const rides = await reservationsInWindow('member', new Date('2026-03-02T11:00:00Z'), new Date('2026-03-04T11:00:00Z'));
  expect(rides.map((ride) => ride.reservationPcId).sort()).toEqual([11, 12, 21, 22]);
  expect(fetchPlay).toHaveBeenCalledTimes(3);
});

it('stops pagination when the read deadline expires', async () => {
  const deadline = new AbortController();
  vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal);
  vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'member-session' });
  vi.mocked(dbUserReadPcId).mockResolvedValueOnce(42);
  vi.mocked(fetchPlay).mockImplementation(async (path, _cookie, options) => {
    const page = new URL(path, 'https://example.test').searchParams.get('page');
    if (page === '2') deadline.abort();
    options?.signal?.throwIfAborted();
    return { html: '<table id="dataTables-trips"><tbody></tbody></table><p id="pagination" name="101,3"></p>', status: 200 };
  });
  await expect(upcomingReservations('member', false)).rejects.toMatchObject({ name: 'AbortError' });
});

it('uses the stored pcId instead of reading the Degapp profile', async () => {
  vi.mocked(dbUserReadPcId).mockResolvedValue(42);
  vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'member-session' });
  vi.mocked(fetchPlay).mockResolvedValue({
    html: `<table id="dataTables-trips"><tbody><tr><td><a href="/cars/view?id=3">Milo</a></td>
      <td>di 03 mrt 2026 12:00</td><td>di 03 mrt 2026 18:00</td>
      <td><a href="/profile/byid?userId=42">Borrower</a><a href="/trip?id=7">Trip</a></td></tr></tbody></table>
      <p id="pagination" name="1,1"></p>`,
    status: 200,
  });
  const rides = await reservationsInWindow('member', new Date('2026-03-02T11:00:00Z'), new Date('2026-03-04T11:00:00Z'));
  expect(rides.map((ride) => ride.reservationPcId)).toEqual([7]);
  expect(dbUserReadPcId).toHaveBeenCalledWith('member');
  expect(fetchPlay).not.toHaveBeenCalledWith('/profile', expect.anything(), expect.anything());
  expect(fetchPlay).toHaveBeenCalledTimes(2);
});
