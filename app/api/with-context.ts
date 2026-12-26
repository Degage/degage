import { type NextRequest, after } from 'next/server';
import { cookies, headers } from 'next/headers';
import { auth } from '@/auth';
import { withRequestContext } from '@/context/request-context';
import { flushTelemetry } from '@/lib/flush-telemetry';
import { type UILocale, defaultUILocale, getContentLocale, uiLocales } from '@/i18n/locales';
import { forbiddenResponse, unauthorizedResponse } from '@/api/utils';
import { unauthorizedCronResponse } from '@/api/cron/authorize';
import { statusCodes } from '@/api/status-codes';
import { logger } from '@/lib/logger';
import { Permission, type UserAccess } from '@/domain/permission.model';
import { hasAnyPermission } from '@/domain/permission.utils';
import { dbUserReadAccess } from '@/storage/user/access';

type RouteContext = { params: Promise<Record<string, string>> } | undefined;

export type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export type PublicRouteHandler = (request: NextRequest, context: RouteContext, session: Session | null) => Promise<Response>;

export type AuthedRouteHandler = (request: NextRequest, context: RouteContext, session: Session) => Promise<Response>;

type NextRouteHandler = (request: NextRequest, context?: RouteContext) => Promise<Response>;

const systemContext = () => ({ locale: defaultUILocale, contentLocale: getContentLocale(defaultUILocale) });

const runWithContext = async (
  request: NextRequest,
  context: RouteContext,
  step: (session: Session | null) => Promise<Response>,
  flushTelemetryAfterResponse = false,
): Promise<Response> => {
  const session = await auth.api.getSession({ headers: await headers() });

  // Keep locale in sync with cookie (mirrors authenticated user's preference).
  let locale = defaultUILocale;
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get('locale')?.value;
  if (cookieLocale && uiLocales.includes(cookieLocale as UILocale)) {
    locale = cookieLocale as UILocale;
  }

  return withRequestContext(
    {
      locale,
      contentLocale: getContentLocale(locale),
      userId: session?.user?.id,
    },
    async () => {
      try {
        return await step(session);
      } finally {
        if (flushTelemetryAfterResponse) after(flushTelemetry);
        else await flushTelemetry();
      }
    },
  );
};

/**
 * Wrap a route handler that must be reachable without authentication
 * (public wizards, guest chat, etc.). Cron jobs use `withCron`, webhooks `withWebhook`. The session is still fetched
 * and forwarded (nullable) so handlers can opportunistically personalise.
 */
export const withPublic = (handler: PublicRouteHandler): NextRouteHandler => {
  return (request, context) => runWithContext(request, context, (session) => handler(request, context, session));
};

/**
 * Wrap a route handler that requires any authenticated user.
 * Returns 401 automatically when no session is present.
 */
export const withAuth = (handler: AuthedRouteHandler, { flushTelemetryAfterResponse = false } = {}): NextRouteHandler => {
  return (request, context) =>
    runWithContext(
      request,
      context,
      (session) => {
        if (!session?.user) return Promise.resolve(unauthorizedResponse());
        return handler(request, context, session);
      },
      flushTelemetryAfterResponse,
    );
};

export type PermissionRouteHandler = (request: NextRequest, context: RouteContext, session: Session, access: UserAccess) => Promise<Response>;

const withPermissions = (permissions: readonly Permission[], handler: PermissionRouteHandler): NextRouteHandler => {
  return (request, context) =>
    runWithContext(request, context, async (session) => {
      if (!session?.user) return unauthorizedResponse();
      const access = await dbUserReadAccess(session.user.id);
      if (!access || !hasAnyPermission(access, permissions)) return forbiddenResponse();
      return handler(request, context, session, access);
    });
};

/** Returns 401 when signed out and 403 when the user lacks the permission. */
export const withPermission = (permission: Permission, handler: PermissionRouteHandler): NextRouteHandler => {
  return withPermissions([permission], handler);
};

/** Returns 401 when signed out and 403 when the user has none of the permissions. */
export const withAnyPermission = (permissions: readonly Permission[], handler: PermissionRouteHandler): NextRouteHandler => {
  return withPermissions(permissions, handler);
};

/**
 * Wrap a scheduled job. Checks CRON_SECRET, runs the job without a session lookup,
 * and returns its result as JSON, or a 500 when it throws.
 */
export const withCron = (name: string, job: () => Promise<unknown>): NextRouteHandler => {
  return (request) =>
    withRequestContext(systemContext(), async () => {
      try {
        const unauthorized = unauthorizedCronResponse(request);
        if (unauthorized) return unauthorized;
        return Response.json(await job());
      } catch (error) {
        logger.exception(error, { route: `cron-${name}` });
        return Response.json(
          { code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] },
          { status: statusCodes.INTERNAL_SERVER_ERROR },
        );
      } finally {
        await flushTelemetry();
      }
    });
};

export type WebhookTools = {
  /** Runs work after the response, in the same request context; logs a failure and flushes telemetry when it ends. */
  defer: (phase: string, task: () => Promise<unknown>) => void;
};

export type WebhookRouteHandler = (request: NextRequest, tools: WebhookTools) => Promise<Response>;

/**
 * Wrap an inbound webhook. Runs without a session lookup; the handler verifies the caller.
 * Work deferred with `defer` flushes its own telemetry, because Next runs `after()` callbacks
 * after this handler's flush and concurrently with each other.
 */
export const withWebhook = (name: string, handler: WebhookRouteHandler): NextRouteHandler => {
  return (request) =>
    withRequestContext(systemContext(), async () => {
      const defer: WebhookTools['defer'] = (phase, task) =>
        after(async () => {
          try {
            await task();
          } catch (error) {
            logger.exception(error, { webhook: name, phase });
          } finally {
            await flushTelemetry();
          }
        });
      try {
        return await handler(request, { defer });
      } finally {
        await flushTelemetry();
      }
    });
};
