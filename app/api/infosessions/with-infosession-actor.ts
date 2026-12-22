import type { NextRequest } from 'next/server';

import { type InfosessionActor, resolveInfosessionActor } from '@/actions/infosession/actor';
import { responseFromCaughtError } from '@/api/utils';
import { statusCodes } from '@/api/status-codes';
import { withAuth } from '@/api/with-context';
import { logger } from '@/lib/logger';

type RouteContext = { params: Promise<Record<string, string>> } | undefined;

export type InfosessionRouteHandler = (request: NextRequest, params: Record<string, string>, actor: InfosessionActor) => Promise<Response>;

// Every infosession route needs the caller's infosession rights; the actions decide what those allow.
export const withInfosessionActor = (handler: InfosessionRouteHandler) =>
  withAuth(async (request: NextRequest, context: RouteContext, session) => {
    try {
      const params = (await context?.params) ?? {};
      const actor = await resolveInfosessionActor(session.user.id);
      return await handler(request, params, actor);
    } catch (error) {
      const response = responseFromCaughtError(error);
      if (response) return response;
      logger.exception(error, { route: request.nextUrl.pathname });
      return Response.json(
        { code: 'internal_error', errors: [{ message: 'An unexpected error occurred' }] },
        { status: statusCodes.INTERNAL_SERVER_ERROR },
      );
    }
  });

export const readJsonBody = async (request: NextRequest): Promise<unknown> => {
  const text = await request.text();
  if (text.trim() === '') return {};
  return JSON.parse(text);
};
