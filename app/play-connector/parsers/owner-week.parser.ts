import { load } from 'cheerio';

import { PlayConnectorError } from '@/play-connector/errors';

const statuses = {
  'res-owner-request': 'ownPending',
  'res-owner-accepted': 'ownConfirmed',
  'res-notowner-request': 'pending',
  'res-notowner-accepted': 'confirmed',
} as const;

export type OwnerWeekBlock = {
  status: (typeof statuses)[keyof typeof statuses];
  startSlot: number;
  endSlot: number;
};

const invalidWeek = () => new PlayConnectorError('fetch_failed', 'Unexpected Degapp owner calendar');

export function parseOwnerWeek(html: string, monday: string): OwnerWeekBlock[][] {
  const $ = load(html);
  const table = $('table.overview');
  const headers = table.find('tr').eq(1).children('th').slice(1);
  const rows = table.find('tr').slice(2, 9);
  if (
    table.length !== 1 ||
    rows.length !== 7 ||
    headers.length !== 17 ||
    headers.toArray().some((header, index) => $(header).text().trim() !== `${index + 7}:00` || $(header).attr('colspan') !== '4')
  ) {
    throw invalidWeek();
  }

  return rows.toArray().map((row, day) => {
    const date = new Date(`${monday}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + day);
    const [, month, dayOfMonth] = date.toISOString().slice(0, 10).split('-');
    const label = $(row).children('th.res-car').text().trim();
    if (!label.endsWith(` ${dayOfMonth}/${month}`)) throw invalidWeek();

    const blocks: OwnerWeekBlock[] = [];
    let slot = 0;
    for (const cell of $(row).children('td').toArray()) {
      const width = Number($(cell).attr('colspan') ?? 1);
      const status = Object.entries(statuses).find(([className]) => $(cell).hasClass(className))?.[1];
      if (!Number.isInteger(width) || width < 1 || (!status && !$(cell).hasClass('res-free'))) throw invalidWeek();
      if (status) {
        const previous = blocks.at(-1);
        if (previous?.status === status && previous.endSlot === slot) previous.endSlot += width;
        else blocks.push({ status, startSlot: slot, endSlot: slot + width });
      }
      slot += width;
    }
    if (slot !== 68) throw invalidWeek();
    return blocks;
  });
}
