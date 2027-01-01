import { logger } from '@/lib/logger';
import { getPlayConnectorBaseUrl } from '@/play-connector/config';
import { buildCookieHeader, computeSessionExpiry, parseSetCookieHeaders } from '@/play-connector/cookie';
import { PlayConnectorError } from '@/play-connector/errors';

export type PlayLoginResult = {
  cookieHeader: string;
  expiresAt: Date | null;
};

const LOGIN_TIMEOUT_MS = 8000;

export const loginToPlay = async (email: string, password: string): Promise<PlayLoginResult> => {
  const baseUrl = getPlayConnectorBaseUrl();
  const formBody = new URLSearchParams({ email, password }).toString();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody,
      redirect: 'manual',
      signal: AbortSignal.timeout(LOGIN_TIMEOUT_MS),
    });
  } catch (error) {
    logger.error('[play-connector] login request failed', {
      code: 'fetch_failed',
      reason: error instanceof Error ? error.name : 'unknown',
    });
    throw new PlayConnectorError('fetch_failed', 'Play login request failed');
  }

  const setCookieHeaders = response.headers.getSetCookie?.() ?? [];
  const parsedCookies = parseSetCookieHeaders(setCookieHeaders);

  if ([400, 401, 403, 422].includes(response.status)) {
    logger.error('[play-connector] login failed', {
      code: 'login_failed',
      status: response.status,
      hasCookies: parsedCookies.length > 0,
    });
    throw new PlayConnectorError('login_failed', 'Play login failed');
  }

  const session = parsedCookies.find((cookie) => cookie.name === 'PLAY_SESSION');
  if (response.status < 300 || response.status >= 400 || !session?.value) {
    throw new PlayConnectorError('fetch_failed', 'Unexpected Play login response', response.status);
  }

  return {
    cookieHeader: buildCookieHeader(parsedCookies),
    expiresAt: computeSessionExpiry(parsedCookies),
  };
};
