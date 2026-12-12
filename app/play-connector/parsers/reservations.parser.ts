import { load } from 'cheerio';
import { tz } from '@date-fns/tz';
import { isValid, parse } from 'date-fns';
import { enGB, fr, nl } from 'date-fns/locale';

import { type UpcomingRide, upcomingRideSchema } from '@/domain/ride.model';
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

export function parseReservationsPage(html: string, status: UpcomingRide['status']) {
  const $ = load(html);
  const table = $('#dataTables-trips tbody');
  const pagination = /^(\d+),(\d+)$/.exec($('#pagination').attr('name') ?? '');
  if (!table.length || !pagination) throw invalidPage();
  const reservations: UpcomingRide[] = [];
  for (const row of table.children('tr').toArray()) {
    const cells = $(row).children('td');
    if (cells.first().hasClass('empty-row')) continue;
    const href = $(row).find('a[href^="/trip?id="]').first().attr('href');
    const id = /^\/trip\?id=(\d+)$/.exec(href ?? '')?.[1];
    const carLink = cells.first().find('a[href^="/cars/view?"]').first();
    const car = carLink.text().trim();
    const carQuery = carLink.attr('href')?.split('?')[1];
    const carId = new URLSearchParams(carQuery).get('id');
    if (!id || !car) throw invalidPage();
    reservations.push(
      upcomingRideSchema.parse({
        reservationPcId: Number(id),
        carName: car,
        carPcId: carId && /^[1-9]\d*$/.test(carId) ? Number(carId) : null,
        startsAt: tripDate(cells.eq(1).text()),
        endsAt: tripDate(cells.eq(2).text()),
        status,
      }),
    );
  }
  return { reservations, pages: Number(pagination[2]) };
}
