import { getCarPicture } from '@/actions/car/picture';
import { carSharingErrorResponse } from '@/api/car-sharing/errors';
import { statusCodes } from '@/api/status-codes';
import { withAuth } from '@/api/with-context';
import { carPcIdSchema } from '@/domain/car-search.model';

export const GET = withAuth(async (_request, context, session) => {
  const params = context ? await context.params : {};
  const parsedPcId = carPcIdSchema.safeParse(params.pcId);
  if (!parsedPcId.success) {
    return Response.json({ code: 'validation_error', errors: parsedPcId.error.issues }, { status: statusCodes.BAD_REQUEST });
  }

  try {
    const picture = await getCarPicture(session.user.id, parsedPcId.data);
    return new Response(picture.body, {
      status: statusCodes.OK,
      headers: {
        'Content-Type': picture.contentType,
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    return carSharingErrorResponse(error, 'picture', 'GET /api/car-sharing/cars/[pcId]/picture');
  }
});
