import { carPcIdSchema } from '@/domain/car-search.model';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { carThumbnailPath } from '@/play-connector/car-picture';
import { fetchPlayBinary } from '@/play-connector/client';
import { PlayConnectorError } from '@/play-connector/errors';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export type CarPicture = {
  body: ArrayBuffer;
  contentType: string;
};

export const getCarPicture = async (userId: string, pcId: number): Promise<CarPicture> => {
  const validatedPcId = carPcIdSchema.parse(pcId);
  const { cookieHeader } = await getPlaySessionCookie(userId);
  const { body, contentType } = await fetchPlayBinary(carThumbnailPath(validatedPcId), cookieHeader);
  const normalizedType = contentType.split(';')[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(normalizedType)) {
    throw new PlayConnectorError('fetch_failed', `Unexpected image content type: ${normalizedType}`);
  }
  return { body, contentType: normalizedType };
};
