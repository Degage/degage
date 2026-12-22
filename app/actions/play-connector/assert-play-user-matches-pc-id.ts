import { logger } from '@/lib/logger';
import { PlayConnectorActionError, playConnectorActionErrorCodes } from '@/domain/play-connector.errors';
import { readPlayUserId } from '@/play-connector/user-id';
import { dbUserRead, dbUserReadIdByPcId } from '@/storage/user/user.read';

// userId is null for a user that does not exist yet (Play sign-up).
export const playUserMatchesPcId = async (userId: string | null, cookieHeader: string): Promise<boolean> => {
  const playUserId = await readPlayUserId(cookieHeader);
  const ownerId = await dbUserReadIdByPcId(playUserId);
  const pcId = userId === null ? null : (await dbUserRead(userId)).pcId;

  if ((ownerId === null || ownerId === userId) && (pcId === null || pcId === playUserId)) return true;

  logger.error('[play-connector] Play account does not match user pcId', {
    code: playConnectorActionErrorCodes.pcIdMismatch,
    userId,
    ownedByOtherUser: ownerId !== null && ownerId !== userId,
  });
  return false;
};

export const assertPlayUserMatchesPcId = async (userId: string, cookieHeader: string): Promise<void> => {
  if (!(await playUserMatchesPcId(userId, cookieHeader))) {
    throw new PlayConnectorActionError(playConnectorActionErrorCodes.pcIdMismatch, 'Play account does not belong to this user');
  }
};
