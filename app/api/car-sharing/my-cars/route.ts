import { z } from 'zod';

import { readOwnedCars } from '@/actions/car/owned-cars';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { statusCodes } from '@/api/status-codes';
import { withAuth } from '@/api/with-context';

const mondaySchema = z.iso.date().refine((date) => new Date(`${date}T00:00:00Z`).getUTCDay() === 1);

export const GET = withAuth(async (request, _context, session) => {
  const monday = request.nextUrl.searchParams.get('week');
  if (monday !== null && !mondaySchema.safeParse(monday).success) {
    return Response.json({ code: 'validation_error' }, { status: statusCodes.BAD_REQUEST });
  }

  try {
    const cars = await readOwnedCars(session.user.id, monday ?? undefined, request.signal);
    return Response.json({ cars }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return carSharingErrorResponse(error, 'owned cars', 'GET /api/car-sharing/my-cars');
  }
});
