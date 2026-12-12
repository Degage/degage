import { logger } from '@/lib/logger';
import { fetchPlay } from '@/play-connector/client';
import { parsePlayProfileNameFromHtml } from '@/play-connector/parsers/profile-page.parser';

const nameFromEmail = (email: string): string => email.split('@')[0] || email;

export const readPlayProfileName = async (cookieHeader: string, email: string): Promise<string> => {
  try {
    const { html } = await fetchPlay('/profile', cookieHeader);
    const name = parsePlayProfileNameFromHtml(html);
    if (name) return `${name.firstName} ${name.lastName}`.trim();
  } catch (error) {
    logger.exception(error, { operation: 'readPlayProfileName' });
  }
  return nameFromEmail(email);
};
