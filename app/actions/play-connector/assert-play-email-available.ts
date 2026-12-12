import { PlayConnectorActionError, playConnectorActionErrorCodes } from '@/domain/play-connector.errors';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';

const alreadyLinked = () =>
  new PlayConnectorActionError(playConnectorActionErrorCodes.playEmailAlreadyLinked, 'Play account is already linked to another user');

export const assertPlayEmailAvailable = async (email: string, userId: string | null): Promise<void> => {
  const row = await dbPlayConnectorReadByEmail(email);
  if (row && row.userId !== userId) throw alreadyLinked();

  const ownerId = await dbUserReadIdByEmail(email);
  if (ownerId && ownerId !== userId) throw alreadyLinked();
};
