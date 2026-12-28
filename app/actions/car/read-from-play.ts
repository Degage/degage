import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { RESERVATION_TIMEOUT_MS } from '@/domain/ride.model';
import { isPlaySessionExpired } from '@/play-connector/errors';

export async function readFromPlay<T>(
  userId: string,
  requestSignal: AbortSignal | undefined,
  read: (cookieHeader: string, signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const deadline = AbortSignal.timeout(RESERVATION_TIMEOUT_MS);
  const signal = requestSignal ? AbortSignal.any([requestSignal, deadline]) : deadline;
  const session = await getPlaySessionCookie(userId);
  try {
    return await read(session.cookieHeader, signal);
  } catch (error) {
    if (isPlaySessionExpired(error)) await session.expire?.();
    throw error;
  }
}
