import { load } from 'cheerio';

import { type RideKilometerForm, odometerReadingSchema, rideKilometersSchema } from '@/domain/ride.model';

type EditableRideKilometers = Pick<RideKilometerForm, 'startKm' | 'endKm'> & { mode: 'new' | 'edit' };

export function parseRideKilometerForm(html: string, id: number): EditableRideKilometers | null {
  const $ = load(html);
  const forms = $(`form[action="/trip/new?id=${id}"], form[action="/trip/edit?id=${id}"]`);
  if (forms.length !== 1 || forms.attr('method')?.toLowerCase() !== 'post' || forms.find('input[type="hidden"]').length) return null;
  const mode = forms.attr('action') === `/trip/new?id=${id}` ? 'new' : 'edit';
  const start = forms.find('input[type="number"][name="startKm"]').not(':disabled, [readonly]');
  const end = forms.find('input[type="number"][name="endKm"]').not(':disabled, [readonly]');
  if (start.length !== 1 || end.length !== 1) return null;
  if (
    mode === 'new' &&
    (forms.attr('enctype') !== 'multipart/form-data' ||
      forms.find('input[type="radio"][name="damaged"][value="false"]').not(':disabled').length !== 1)
  )
    return null;
  function reading(value: string | undefined) {
    if (!value || !/^\d{1,10}$/.test(value)) return null;
    const reading = odometerReadingSchema.safeParse(Number(value));
    if (!reading.success || (mode === 'new' && reading.data === 0)) return null;
    return reading.data;
  }
  return { mode, startKm: reading(start.attr('value')), endKm: reading(end.attr('value')) };
}

export function parseRecordedKilometers(html: string) {
  const $ = load(html);
  const getField = (label: RegExp) =>
    $('dt')
      .filter((_, el) => label.test($(el).text().trim()))
      .first()
      .next('dd')
      .text()
      .trim();
  const status = getField(/^(?:status|statut|état)\s*:?$/i);
  const readings = /^(\d+)\s*[—–-]\s*(\d+)(?:\s*\(\d+\s*km\))?$/i.exec(
    getField(/^(?:kilometerstanden|odometer readings?|mileage readings?|relevés? kilométriques?|kilométrage)\s*:?$/i),
  );
  const result = readings && rideKilometersSchema.safeParse({ startKm: Number(readings[1]), endKm: Number(readings[2]) });
  return { status, readings: result && result.success ? result.data : null };
}

export function parseBorrowerTariff(html: string): RideKilometerForm['tariff'] {
  const $ = load(html);
  const tables = $('table').toArray();
  for (const table of tables) {
    const rows = $(table).find('tr').toArray();
    const first = tariffRate(rows[0], /^1\s*[-–]\s*100\s*km\s*:?$/i);
    const second = tariffRate(rows[1], /^101\s*[-–]\s*200\s*km\s*:?$/i);
    const remaining = tariffRate(rows[2], /^201\s*\+\s*km\s*:?$/i);
    if (rows.length === 3 && first !== null && second !== null && remaining !== null) return [first, second, remaining];
  }
  return null;

  function tariffRate(row: (typeof tables)[number] | undefined, tier: RegExp) {
    if (!row) return null;
    const cells = $(row).children('td');
    if (cells.length !== 2 || !tier.test(cells.first().text().trim())) return null;
    const price = /^(\d{1,2})[.,](\d{2})\s*€\s*\/\s*km$/i.exec(cells.last().text().trim());
    return price ? Number(price[1]) * 100 + Number(price[2]) : null;
  }
}
