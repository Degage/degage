import { load } from 'cheerio';

import { PlayConnectorError } from '@/play-connector/errors';

const invalidPage = () => new PlayConnectorError('fetch_failed', 'Unexpected Degapp My cars page');

export function parseOwnedCars(html: string) {
  const $ = load(html);
  const table = $('#resultsTable #dataTables-cars');
  if (table.length !== 1) throw invalidPage();

  return table
    .find('tbody > tr')
    .not(':has(td.empty-row, td.dataTables_empty)')
    .toArray()
    .map((row) => {
      const dashboard = $(row).find('a[href^="/dashboard/mijn_auto/"]').first().attr('href');
      const id = /^\/dashboard\/mijn_auto\/([1-9]\d*)$/.exec(dashboard ?? '')?.[1];
      const name = id ? $(row).find(`a[href="/cars/view?id=${id}"]`).first().text().trim() : '';
      const pcId = Number(id);
      if (!name || !Number.isSafeInteger(pcId)) throw invalidPage();
      return { pcId, name };
    });
}
