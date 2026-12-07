import { parseReservationCarDetails, parseTripDetails } from '@/play-connector/parsers/trip-details.parser';
import { describe, expect, it } from 'vitest';
import { parseReservationsPage } from '@/play-connector/parsers/reservations.parser';

describe('Degapp trips page', () => {
  function page(row: string, pagination: string) {
    return `<table id="dataTables-trips"><tbody><tr>${row}</tr></tbody></table><p id="pagination" name="${pagination}"></p>`;
  }
  it('reads the trip from the actions column and interprets Dutch dates in Brussels', () => {
    const row =
      '<td><a href="/cars/view?id=4">Milo</a></td><td>zo 06 dec 2026 09:00</td><td>zo 06 dec 2026 12:00</td>' +
      '<td></td><td></td><td><a href="/trip?id=8">Details</a></td>';
    expect(parseReservationsPage(page(row, '138,3'), 'requested')).toEqual({
      pages: 3,
      reservations: [
        {
          reservationPcId: 8,
          carPcId: 4,
          carName: 'Milo',
          startsAt: new Date('2026-12-06T08:00:00.000Z'),
          endsAt: new Date('2026-12-06T11:00:00.000Z'),
          status: 'requested',
        },
      ],
    });
  });
  it('distinguishes an empty list from an expired session', () => {
    expect(parseReservationsPage(page('<td class="empty-row">Geen resultaten</td>', '0,0'), 'confirmed').reservations).toEqual([]);
    expect(() => parseReservationsPage('<form action="/login"></form>', 'confirmed')).toThrow();
  });
});

describe('trip contact details', () => {
  it('scopes contact fields to the owner, prefers mobile and preserves separate remarks', () => {
    const html =
      '<h4>Ontlener</h4><dl><dt>Naam</dt><dd>Borrower</dd></dl><h4>Eigenaar</h4><dl><dt>Naam</dt><dd>Owner</dd>' +
      '<dt>Tel</dt><dd>100</dd><dt>GSM</dt><dd><a href="tel:200">200</a></dd></dl>' +
      '<dl><dt>Opmerkingen</dt><dd><ul><li>Pickup<br>arrangement</li><li>Return</li></ul></dd></dl>';
    expect(parseTripDetails(html)).toEqual({
      carPath: null,
      ownerName: 'Owner',
      ownerPhone: '200',
      remarks: ['Pickup\narrangement', 'Return'],
    });
    expect(parseTripDetails(html.replace('<a href="tel:200">200</a>', '')).ownerPhone).toBe('100');
    expect(() => parseTripDetails('<form>Sign in</form>')).toThrow();
  });
});

it('extracts only owner contact fields from the car page', () => {
  const html =
    '<p><strong>Eigenaar:</strong> Owner<br><strong>E-mail:</strong>other<br><strong>Tel:</strong> 123</p>' +
    '<div><strong>Opmerkingen:</strong><br><p>Pickup</p><p>Return</p><strong>Other:</strong>skip</div>';
  expect(parseReservationCarDetails(html)).toEqual({ ownerName: 'Owner', ownerPhone: '123' });
});
