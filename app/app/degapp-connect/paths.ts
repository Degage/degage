import { LEGACY_BASE_URL } from '@/domain/legacy-url';

export const DEGAPP_CONNECT_PATH = '/app/degapp-connect';
export const DEGAPP_NO_ACCOUNT_PATH = '/app/degapp-connect/no-account';
export const DEGAPP_URL = `${LEGACY_BASE_URL}/`;

const withRedirect = (path: string, returnPath: string | null | undefined): string =>
  returnPath ? `${path}?redirectTo=${encodeURIComponent(returnPath)}` : path;

export const degappConnectHref = (returnPath?: string | null): string => withRedirect(DEGAPP_CONNECT_PATH, returnPath);

export const degappNoAccountHref = (returnPath?: string | null): string => withRedirect(DEGAPP_NO_ACCOUNT_PATH, returnPath);
