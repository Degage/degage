import { fetchPlay } from '@/play-connector/client';
import { PlayConnectorError } from '@/play-connector/errors';
import { parsePlayProfileUserId } from '@/play-connector/parsers/profile-page.parser';

export const readPlayUserId = async (cookieHeader: string): Promise<number> => {
  const { html } = await fetchPlay('/profile', cookieHeader);
  const userId = parsePlayProfileUserId(html);
  if (!userId) throw new PlayConnectorError('fetch_failed', 'Unexpected Degapp profile page');
  return Number(userId);
};
