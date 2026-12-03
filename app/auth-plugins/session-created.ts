import type { setSessionCookie } from 'better-auth/cookies';

import { captureImmediate } from '@/integrations/posthog';
import { AnalyticsEvent } from '@/domain/analytics-event.model';
import { dbUserGetLocale } from '@/storage/user/user.read';

export type AuthEndpointContext = Parameters<typeof setSessionCookie>[0];

export type LoginSource = 'play_fallback' | 'play_signup';

export const trackUserLoggedIn = async (path: string, userId: string, source?: LoginSource): Promise<void> => {
  await captureImmediate(AnalyticsEvent.USER_LOGGED_IN, { path, ...(source ? { source } : {}) }, userId);
};

export const setLocaleCookie = async (ctx: Pick<AuthEndpointContext, 'setCookie'>, userId: string): Promise<void> => {
  const locale = await dbUserGetLocale(userId);
  if (!locale) return;
  ctx.setCookie('locale', locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
};
