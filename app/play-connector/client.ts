import { logger } from '@/lib/logger';
import { getPlayConnectorBaseUrl } from '@/play-connector/config';
import { PlayConnectorError } from '@/play-connector/errors';

export type PlayFetchResult = {
  html: string;
  status: number;
};

export type PlayBinaryResult = {
  body: ArrayBuffer;
  contentType: string;
  status: number;
};

export type PlayPostJsonResult = {
  text: string;
  status: number;
};

const resolvePlayUrl = (path: string): string => {
  const baseUrl = getPlayConnectorBaseUrl();
  return path.startsWith('http') ? path : `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
};

export const fetchPlay = async (
  path: string,
  cookieHeader: string,
  options?: Pick<RequestInit, 'redirect' | 'signal'>,
): Promise<PlayFetchResult> => {
  const response = await fetch(resolvePlayUrl(path), {
    method: 'GET',
    headers: { Cookie: cookieHeader },
    ...options,
  });

  const html = await response.text();
  if ((response.redirected && new URL(response.url).pathname === '/login') || /<form\b[^>]*\baction=["']\/login["']/i.test(html)) {
    throw new PlayConnectorError('fetch_failed', 'Degapp session expired', 401);
  }

  if (!response.ok) {
    logger.error('[play-connector] fetch failed', { code: 'fetch_failed', path, status: response.status });
    throw new PlayConnectorError('fetch_failed', `Play fetch failed with status ${response.status}`, response.status);
  }

  return { html, status: response.status };
};

export const fetchPlayBinary = async (path: string, cookieHeader: string): Promise<PlayBinaryResult> => {
  const response = await fetch(resolvePlayUrl(path), {
    method: 'GET',
    headers: { Cookie: cookieHeader },
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    logger.error('[play-connector] binary fetch failed', { code: 'fetch_failed', path, status: response.status });
    throw new PlayConnectorError('fetch_failed', `Play fetch failed with status ${response.status}`);
  }

  const contentType = response.headers.get('content-type') ?? 'application/octet-stream';
  const body = await response.arrayBuffer();
  return { body, contentType, status: response.status };
};

export const postPlayJson = async (path: string, cookieHeader: string, body: unknown): Promise<PlayPostJsonResult> => {
  const response = await fetch(resolvePlayUrl(path), {
    method: 'POST',
    headers: {
      Cookie: cookieHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();

  if (!response.ok) {
    logger.error('[play-connector] post failed', { code: 'fetch_failed', path, status: response.status });
    throw new PlayConnectorError('fetch_failed', `Play post failed with status ${response.status}`);
  }

  return { text, status: response.status };
};

export type PlayPostFormResult = {
  status: number;
  location: string | null;
};

export const postPlayForm = async (path: string, cookieHeader: string, fields: Record<string, string>): Promise<PlayPostFormResult> => {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    body.append(name, value);
  }

  const result = await postForm(path, cookieHeader, body);
  if (result.status < 300 || result.status >= 400) {
    logger.error('[play-connector] post failed', { code: 'fetch_failed', path, status: result.status });
    throw new PlayConnectorError('fetch_failed', `Play post failed with status ${result.status}`, result.status);
  }
  return result;
};

export const postPlayUrlEncodedForm = (
  path: string,
  cookieHeader: string,
  fields: Record<string, string>,
  signal: AbortSignal,
): Promise<PlayPostFormResult> => postForm(path, cookieHeader, new URLSearchParams(fields), signal);

async function postForm(
  path: string,
  cookieHeader: string,
  body: FormData | URLSearchParams,
  signal?: AbortSignal,
): Promise<PlayPostFormResult> {
  const response = await fetch(resolvePlayUrl(path), {
    method: 'POST',
    headers: { Cookie: cookieHeader },
    body,
    redirect: 'manual',
    signal,
  });
  return { status: response.status, location: response.headers.get('location') };
}
