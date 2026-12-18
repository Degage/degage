import { describe, expect, it } from 'vitest';

import { parseOwnedCars } from '@/play-connector/parsers/owned-cars.parser';
import { parseOwnerWeek } from '@/play-connector/parsers/owner-week.parser';

const listing = (rows: string) => `<div id="resultsTable"><table id="dataTables-cars"><tbody>${rows}</tbody></table></div>`;
const linkedCar = (id: number, name: string) =>
  `<tr><td><a href="/dashboard/mijn_auto/${id}">Dashboard</a></td><td><a href="/cars/view?id=${id}">${name}</a></td></tr>`;

describe('owner calendar sources', () => {
  it('recognizes the linked cars, a valid empty listing, and an unrelated page', () => {
    expect(parseOwnedCars(listing(linkedCar(7, 'Milo') + linkedCar(8, 'Pip')))).toEqual([
      { pcId: 7, name: 'Milo' },
      { pcId: 8, name: 'Pip' },
    ]);
    expect(parseOwnedCars(listing('<tr><td class="empty-row">No cars</td></tr>'))).toEqual([]);
    expect(() => parseOwnedCars('<h1>Sign in</h1>')).toThrow('Unexpected Degapp My cars page');
    expect(() => parseOwnedCars(listing('<tr><td><a href="/cars/view?id=7">Milo</a></td></tr>'))).toThrow('Unexpected Degapp My cars page');
  });

  it('groups the owner and borrower slots and rejects a response for a different week', () => {
    const hours = Array.from({ length: 17 }, (_, index) => `<th colspan="4">${index + 7}:00</th>`).join('');
    const cell = (status: string) => `<td class="res-${status}"></td>`;
    const occupied = ['owner-request', 'owner-request', 'owner-accepted', 'notowner-request', 'notowner-accepted'];
    const rows = Array.from({ length: 7 }, (_, index) => {
      const blocks = index === 0 ? occupied.map(cell).join('') + cell('free').repeat(63) : cell('free').repeat(68);
      return `<tr><th class="res-car">ma ${14 + index}/12</th>${blocks}</tr>`;
    }).join('');
    const html = `<table class="overview"><tr><td></td></tr><tr><th class="res-car"></th>${hours}</tr>${rows}</table>`;
    expect(parseOwnerWeek(html, '2026-12-14')).toEqual([
      [
        { status: 'ownPending', startSlot: 0, endSlot: 2 },
        { status: 'ownConfirmed', startSlot: 2, endSlot: 3 },
        { status: 'pending', startSlot: 3, endSlot: 4 },
        { status: 'confirmed', startSlot: 4, endSlot: 5 },
      ],
      [],
      [],
      [],
      [],
      [],
      [],
    ]);
    expect(() => parseOwnerWeek(html, '2026-12-21')).toThrow('Unexpected Degapp owner calendar');
  });
});
