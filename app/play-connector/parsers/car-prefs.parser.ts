import * as cheerio from 'cheerio';
import { PlayConnectorError } from '@/play-connector/errors';

export const CAR_PREFS_PATH = '/carprefs';

const INCLUDED_NAME_PATTERN = /^included\[(\d+)\]$/;

export const parseCarPrefs = (html: string): number[] => {
  const $ = cheerio.load(html);
  if (!$('form[action="/carprefs"], input[name^="included["]').length) {
    throw new PlayConnectorError('fetch_failed', 'Unexpected Degapp favourites page');
  }
  const favouritePcIds: number[] = [];
  const seen = new Set<number>();

  $('input[type="checkbox"][checked]').each((_, input) => {
    const name = $(input).attr('name') ?? '';
    const match = name.match(INCLUDED_NAME_PATTERN);
    if (!match) return;
    const pcId = Number(match[1]);
    if (!Number.isInteger(pcId) || pcId <= 0 || seen.has(pcId)) return;
    seen.add(pcId);
    favouritePcIds.push(pcId);
  });

  return favouritePcIds;
};
