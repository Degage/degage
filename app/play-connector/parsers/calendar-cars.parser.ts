import * as cheerio from 'cheerio';

import { type PlayAvailableCar, detailsFromLabels } from '@/play-connector/parsers/calendar-list.parser';

export const CALENDAR_CARS_PATH = '/calendar/cars';

const DISTANCE_PATTERN = /^([\d.,]+)\s*km$/i;

const collapseText = (value: string): string => value.replace(/\s+/g, ' ').trim();

export const parseCalendarCars = (html: string): PlayAvailableCar[] => {
  const $ = cheerio.load(html);
  const cars: PlayAvailableCar[] = [];

  $('div[id="rij"]').each((_, row) => {
    const hidden = $(row)
      .find('a')
      .filter((__, anchor) => ($(anchor).attr('style') ?? '').includes('display: none'))
      .map((__, anchor) => collapseText($(anchor).text()))
      .get();

    // Hidden anchors end with the vehicle kind ('CAR' or 'BICYCLE').
    const kind = hidden[hidden.length - 1] ?? '';
    if (kind && kind !== 'CAR') return;

    const collapseLink = $(row).find('a[href^="#collapseExample-"], a[data-toggle="collapse"]').first();
    const collapseHref = collapseLink.attr('href') ?? '';
    const viewPath = hidden.find((value) => value.startsWith('/cars/view?id=')) ?? '';
    const idMatch = viewPath.match(/id=(\d+)/) ?? collapseHref.match(/collapseExample-(\d+)/);
    const name = collapseText(collapseLink.text());
    const distanceText = $(row)
      .find('div')
      .map((__, div) => collapseText($(div).text()))
      .get()
      .find((text) => DISTANCE_PATTERN.test(text));
    const distanceMatch = distanceText?.match(DISTANCE_PATTERN);
    if (!idMatch || !name || !distanceMatch) return;

    const pcId = Number(idMatch[1]);
    const distanceKm = Number(distanceMatch[1].replace(',', '.'));
    if (!Number.isInteger(pcId) || pcId <= 0 || Number.isNaN(distanceKm)) return;

    const brandModel = hidden.find((value) => value && !value.startsWith('/') && !value.startsWith('{') && value !== kind) ?? null;

    const labels = $(row)
      .find('span.label')
      .map((__, label) => collapseText($(label).text()))
      .get()
      .filter(Boolean);

    cars.push({ pcId, name, distanceKm, ...detailsFromLabels(labels), brandModel });
  });

  return cars;
};
