import * as z from 'zod';

import { reservationsInWindow, upcomingReservations } from '@/actions/car/reservations';
import { withAuth } from '@/api/with-context';
import { responseFromCaughtError } from '@/api/utils';
import { logger } from '@/lib/logger';

const windowSchema = z
  .object({ from: z.iso.datetime(), until: z.iso.datetime() })
  .transform(({ from, until }) => ({ from: new Date(from), until: new Date(until) }))
  .refine(({ from, until }) => from < until);

export const GET = withAuth(async (request, _context, session) => {
  try {
    const query = new URL(request.url).searchParams;
    if (query.get('view') === 'calendar') {
      const window = windowSchema.safeParse(Object.fromEntries(query));
      if (!window.success) return Response.json({ code: 'validation_error' }, { status: 400 });
      const reservations = await reservationsInWindow(session.user.id, window.data.from, window.data.until);
      return Response.json({ reservations }, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const page = Number(query.get('page') ?? 1);
    if (!Number.isSafeInteger(page) || page < 1) return Response.json({ code: 'validation_error' }, { status: 400 });
    const result = await upcomingReservations(session.user.id, query.get('view') === 'next', page);
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const mapped = responseFromCaughtError(error);
    if (mapped) return mapped;
    logger.exception(error, { route: 'GET /api/car-sharing/reservations' });
    return Response.json({ code: 'reservations_unavailable' }, { status: 502 });
  }
});
