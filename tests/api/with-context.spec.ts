import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { AuthedRouteHandler, PermissionRouteHandler, PublicRouteHandler } from '@/api/with-context';

// Like Next: after() binds the callback to the current async context and runs it once the response is done.
const afterCallbacks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock('next/server', async () => {
  const actual = await vi.importActual<typeof import('next/server')>('next/server');
  const { AsyncLocalStorage } = await import('node:async_hooks');
  return {
    ...actual,
    after: (callback: () => unknown) => {
      afterCallbacks.push(AsyncLocalStorage.bind(callback));
    },
  };
});
const runAfterCallbacks = async () => {
  for (const callback of afterCallbacks.splice(0)) await callback();
};

vi.mock('@/auth', () => ({
  auth: { api: { getSession: vi.fn() } },
}));

vi.mock('next/headers', () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
  cookies: vi.fn().mockResolvedValue({ get: () => undefined }),
}));

vi.mock('@/lib/posthog-otel-logs', () => ({
  flushPostHogOtelLogs: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/posthog-otel-traces', () => ({
  flushPostHogOtelTraces: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/integrations/posthog', () => ({
  flushPostHogEvents: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/logger', () => ({
  logger: { exception: vi.fn(), error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

import { withAuth, withCron, withPermission, withPublic, withWebhook } from '@/api/with-context';
import { Permission } from '@/domain/permission.model';
import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { getRequestContentLocale, getRequestId, getRequestLocale, getRequestUserId } from '@/context/request-context';
import { defaultUILocale, getContentLocale } from '@/i18n/locales';
import { logger } from '@/lib/logger';
import { flushPostHogEvents } from '@/integrations/posthog';
import { flushPostHogOtelLogs } from '@/lib/posthog-otel-logs';
import { flushPostHogOtelTraces } from '@/lib/posthog-otel-traces';

const mockAdmin = { id: 'admin-id', name: 'Admin', email: 'admin@example.com', role: 'admin', banned: false };
const mockUser = { id: 'user-id', name: 'User', email: 'user@example.com', role: 'user', banned: false };

const makeRequest = (url = 'http://localhost/api/test') => new NextRequest(url);

const publicHandler = () => vi.fn<PublicRouteHandler>(async () => Response.json({ ok: true }));
const authedHandler = () => vi.fn<AuthedRouteHandler>(async () => Response.json({ ok: true }));

describe('API auth wrappers', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('withPublic', () => {
    it('invokes the handler with a null session when unauthenticated', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
      const handler = publicHandler();

      const response = await withPublic(handler)(makeRequest(), undefined);

      expect(response.status).toBe(200);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][2]).toBeNull();
    });

    it('forwards the session to the handler when authenticated', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser } as any);
      const handler = publicHandler();

      await withPublic(handler)(makeRequest(), undefined);

      expect(handler.mock.calls[0][2]).toEqual({ user: mockUser });
    });

    it('flushes PostHog OTLP logs, traces, and events after the handler completes', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
      const handler = publicHandler();

      await withPublic(handler)(makeRequest(), undefined);

      expect(flushPostHogOtelLogs).toHaveBeenCalledTimes(1);
      expect(flushPostHogOtelTraces).toHaveBeenCalledTimes(1);
      expect(flushPostHogEvents).toHaveBeenCalledTimes(1);
    });

    it('flushes PostHog OTLP logs, traces, and events when the handler throws', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
      const handler = vi.fn<PublicRouteHandler>(async () => {
        throw new Error('boom');
      });

      await expect(withPublic(handler)(makeRequest(), undefined)).rejects.toThrow('boom');

      expect(flushPostHogOtelLogs).toHaveBeenCalledTimes(1);
      expect(flushPostHogOtelTraces).toHaveBeenCalledTimes(1);
      expect(flushPostHogEvents).toHaveBeenCalledTimes(1);
    });
  });

  describe('withAuth', () => {
    it('returns 401 with unauthorized code when no session', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
      const handler = authedHandler();

      const response = await withAuth(handler)(makeRequest(), undefined);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(handler).not.toHaveBeenCalled();
    });

    it('returns 401 when session has no user', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: null } as any);
      const handler = authedHandler();

      const response = await withAuth(handler)(makeRequest(), undefined);

      expect(response.status).toBe(401);
      expect(handler).not.toHaveBeenCalled();
    });

    it('invokes the handler with a non-null session for a regular user', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser } as any);
      const handler = authedHandler();

      const response = await withAuth(handler)(makeRequest(), undefined);

      expect(response.status).toBe(200);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][2]).toEqual({ user: mockUser });
    });

    it('invokes the handler for an admin user', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockAdmin } as any);
      const handler = authedHandler();

      const response = await withAuth(handler)(makeRequest(), undefined);

      expect(response.status).toBe(200);
      expect(handler).toHaveBeenCalledTimes(1);
    });
  });

  describe('withPermission', () => {
    it('returns 401 when unauthenticated', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce(null);
      const handler = authedHandler();

      const response = await withPermission(Permission.ADMIN, handler)(makeRequest(), undefined);
      const json = await response.json();

      expect(response.status).toBe(401);
      expect(json.code).toBe('unauthorized');
      expect(handler).not.toHaveBeenCalled();
    });

    it('returns 403 when authenticated but not staff', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockUser } as any);
      const handler = authedHandler();

      const response = await withPermission(Permission.ADMIN, handler)(makeRequest(), undefined);
      const json = await response.json();

      expect(response.status).toBe(403);
      expect(json.code).toBe('forbidden');
      expect(handler).not.toHaveBeenCalled();
    });

    it('returns 403 when the staff account is banned', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: { ...mockAdmin, banned: true } } as any);
      const handler = authedHandler();

      const response = await withPermission(Permission.ADMIN, handler)(makeRequest(), undefined);

      expect(response.status).toBe(403);
      expect(handler).not.toHaveBeenCalled();
    });

    it('invokes the handler for a user who has the permission', async () => {
      vi.mocked(auth.api.getSession).mockResolvedValueOnce({ user: mockAdmin } as any);
      const handler = vi.fn<PermissionRouteHandler>(async () => Response.json({ ok: true }));

      const response = await withPermission(Permission.ADMIN, handler)(makeRequest(), undefined);

      expect(response.status).toBe(200);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler.mock.calls[0][3]?.permissions).toContain(Permission.ADMIN);
    });
  });

  describe('request context propagation', () => {
    beforeEach(() => {
      vi.mocked(auth.api.getSession).mockResolvedValue({ user: mockUser } as any);
    });

    it('exposes the authenticated user id in the AsyncLocalStorage context', async () => {
      let observedUserId: string | undefined;
      await withAuth(async () => {
        observedUserId = getRequestUserId();
        return Response.json({});
      })(makeRequest(), undefined);

      expect(observedUserId).toBe(mockUser.id);
    });

    it('reads the locale from the cookie when present and valid', async () => {
      vi.mocked(cookies).mockResolvedValueOnce({ get: () => ({ value: 'fr' }) } as any);

      let observedLocale: string | undefined;
      let observedContentLocale: string | undefined;
      await withPublic(async () => {
        observedLocale = getRequestLocale();
        observedContentLocale = getRequestContentLocale();
        return Response.json({});
      })(makeRequest(), undefined);

      expect(observedLocale).toBe('fr');
      expect(observedContentLocale).toBeDefined();
    });

    it('falls back to the default locale when cookie is missing', async () => {
      let observedLocale: string | undefined;
      await withPublic(async () => {
        observedLocale = getRequestLocale();
        return Response.json({});
      })(makeRequest(), undefined);

      expect(observedLocale).toBeDefined();
    });

    it('ignores an invalid cookie locale value', async () => {
      vi.mocked(cookies).mockResolvedValueOnce({ get: () => ({ value: 'xx' }) } as any);

      let observedLocale: string | undefined;
      await withPublic(async () => {
        observedLocale = getRequestLocale();
        return Response.json({});
      })(makeRequest(), undefined);

      expect(observedLocale).not.toBe('xx');
    });
  });
});

describe('withCron', () => {
  const originalCronSecret = process.env.CRON_SECRET;
  const cronRequest = (authorization?: string) =>
    new NextRequest('http://localhost/api/cron/test', authorization ? { headers: { authorization } } : undefined);

  beforeEach(() => {
    process.env.CRON_SECRET = 'cron-test-secret';
  });

  afterEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = originalCronSecret;
  });

  it.each([
    ['the bearer token is missing', undefined],
    ['the bearer token is wrong', 'Bearer wrong'],
  ])('returns 401 without running the job when %s', async (_label, authorization) => {
    const job = vi.fn(async () => ({}));
    const response = await withCron('test', job)(cronRequest(authorization));
    expect(response.status).toBe(401);
    expect(job).not.toHaveBeenCalled();
  });

  it('returns 401 without running the job when CRON_SECRET is unset', async () => {
    delete process.env.CRON_SECRET;
    const job = vi.fn(async () => ({}));
    const response = await withCron('test', job)(cronRequest('Bearer cron-test-secret'));
    expect(response.status).toBe(401);
    expect(job).not.toHaveBeenCalled();
  });

  it('runs the job in a system request context and returns its result as JSON', async () => {
    let observed: Record<string, unknown> = {};
    const response = await withCron('test', async () => {
      observed = {
        userId: getRequestUserId(),
        requestId: getRequestId(),
        locale: getRequestLocale(),
        contentLocale: getRequestContentLocale(),
      };
      return { sent: 3 };
    })(cronRequest('Bearer cron-test-secret'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sent: 3 });
    expect(observed).toEqual({
      userId: undefined,
      requestId: expect.any(String),
      locale: defaultUILocale,
      contentLocale: getContentLocale(defaultUILocale),
    });
    expect(auth.api.getSession).not.toHaveBeenCalled();
    expect(flushPostHogEvents).toHaveBeenCalledTimes(1);
  });

  it('logs the error and returns 500 when the job throws', async () => {
    const failure = new Error('boom');
    const response = await withCron('test', async () => {
      throw failure;
    })(cronRequest('Bearer cron-test-secret'));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] });
    expect(logger.exception).toHaveBeenCalledWith(failure, { route: 'cron-test' });
    expect(flushPostHogOtelLogs).toHaveBeenCalledTimes(1);
    expect(flushPostHogOtelTraces).toHaveBeenCalledTimes(1);
    expect(flushPostHogEvents).toHaveBeenCalledTimes(1);
  });
});

describe('withWebhook', () => {
  const webhookRequest = () => new NextRequest('http://localhost/api/webhooks/test', { method: 'POST' });

  afterEach(() => {
    afterCallbacks.length = 0;
    vi.clearAllMocks();
  });

  it('runs the handler in a system request context without a session lookup', async () => {
    let observed: Record<string, unknown> = {};
    const response = await withWebhook('test', async () => {
      observed = { userId: getRequestUserId(), requestId: getRequestId(), locale: getRequestLocale() };
      return new Response(null, { status: 200 });
    })(webhookRequest());

    expect(response.status).toBe(200);
    expect(observed).toEqual({ userId: undefined, requestId: expect.any(String), locale: defaultUILocale });
    expect(auth.api.getSession).not.toHaveBeenCalled();
    expect(flushPostHogEvents).toHaveBeenCalledTimes(1);
  });

  it('runs deferred work after the response, in the same request context', async () => {
    let handlerRequestId: string | undefined;
    let taskRequestId: string | undefined;
    const task = vi.fn(async () => {
      taskRequestId = getRequestId();
    });

    await withWebhook('test', async (_request, { defer }) => {
      handlerRequestId = getRequestId();
      defer('process', task);
      return new Response(null, { status: 200 });
    })(webhookRequest());

    expect(task).not.toHaveBeenCalled();
    expect(getRequestId()).toBeUndefined();
    await runAfterCallbacks();
    expect(task).toHaveBeenCalledTimes(1);
    expect(taskRequestId).toBe(handlerRequestId);
  });

  it('logs a failed deferred task and flushes telemetry when it ends', async () => {
    const failure = new Error('boom');

    await withWebhook('test', async (_request, { defer }) => {
      defer('process', async () => {
        throw failure;
      });
      return new Response(null, { status: 200 });
    })(webhookRequest());
    expect(flushPostHogOtelLogs).toHaveBeenCalledTimes(1);

    await runAfterCallbacks();
    expect(logger.exception).toHaveBeenCalledWith(failure, { webhook: 'test', phase: 'process' });
    expect(flushPostHogOtelLogs).toHaveBeenCalledTimes(2);
    expect(flushPostHogOtelTraces).toHaveBeenCalledTimes(2);
    expect(flushPostHogEvents).toHaveBeenCalledTimes(2);
  });
});
