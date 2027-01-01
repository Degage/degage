import { load } from 'cheerio';
import { tz } from '@date-fns/tz';
import { isValid, parse } from 'date-fns';
import { enGB, fr, nl } from 'date-fns/locale';

import { type AttentionRide, type RecordedRide, type UpcomingRide, reservationRowSchema } from '@/domain/ride.model';
import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';
import { PlayConnectorError } from '@/play-connector/errors';

const invalidPage = () => new PlayConnectorError('fetch_failed', 'Unexpected Degapp trips table');

function tripDate(text: string): Date {
  const civil = text.trim().replace(/^\S+\s+/, '');
  for (const [locale, localized] of [
    [nl, civil],
    [nl, civil.replace(/^(\d+ \p{L}+)(?= )/u, '$1.')],
    [fr, civil],
    [enGB, civil],
  ] as const) {
    const date = parse(localized, 'dd MMM yyyy HH:mm', new Date(), { locale, in: tz(PLAY_TIME_ZONE) });
    if (isValid(date)) return new Date(date.getTime());
  }
  throw invalidPage();
}

type ReservationPageStatus = UpcomingRide['status'] | AttentionRide['status'] | RecordedRide['status'] | 'editableKilometers';

export function parseReservationsPage<Status extends ReservationPageStatus>(
  html: string,
  status: Status,
  {
    borrowerPcId,
    reviewableCarIds,
    ownedCarIds,
  }: { borrowerPcId?: string; reviewableCarIds?: ReadonlySet<number>; ownedCarIds?: ReadonlySet<number> } = {},
) {
  const $ = load(html);
  const table = $('#dataTables-trips tbody');
  const pagination = /^(\d+),(\d+)$/.exec($('#pagination').attr('name') ?? '');
  if (!table.length || !pagination) throw invalidPage();
  const reservations = table
    .children('tr')
    .not(':has(td.empty-row)')
    .filter((_, row) => {
      if (!borrowerPcId) return true;
      const borrowerLink = $(row).children('td').eq(3).find('a[href^="/profile/byid?"]').first().attr('href');
      return borrowerLink === `/profile/byid?userId=${borrowerPcId}`;
    })
    .toArray()
    .flatMap((row) => {
      const cells = $(row).children('td');
      const href = $(row).find('a[href^="/trip?id="]').first().attr('href');
      const id = /^\/trip\?id=(\d+)$/.exec(href ?? '')?.[1];
      const carLink = cells.first().find('a[href^="/cars/view?"]').first();
      const car = carLink.text().trim();
      const carQuery = carLink.attr('href')?.split('?')[1];
      const carId = new URLSearchParams(carQuery).get('id');
      const carPcId = carId && /^[1-9]\d*$/.test(carId) ? Number(carId) : null;
      if (reviewableCarIds && (!carPcId || !reviewableCarIds.has(carPcId) || !id || !$(row).find(`a[href="/reservation/aor?id=${id}"]`).length))
        return [];
      if (ownedCarIds && (!carPcId || !ownedCarIds.has(carPcId))) return [];
      if (!id || !car) throw invalidPage();
      return [
        {
          ...reservationRowSchema.parse({
            reservationPcId: Number(id),
            carName: car,
            carPcId,
            startsAt: tripDate(cells.eq(1).text()),
            endsAt: tripDate(cells.eq(2).text()),
          }),
          status,
          ...((reviewableCarIds || ownedCarIds) && { borrowerName: cells.eq(3).find('a[href^="/profile/byid?"]').first().text().trim() }),
          ...((status === 'awaitingDetails' || status === 'detailsRejected' || status === 'editableKilometers') &&
            $(row).find(`a[href="/trip/edit?id=${id}"]`).length > 0 && { canEnterKilometers: true }),
        },
      ];
    });
  return { reservations, pages: Number(pagination[2]) };
}
