import { PlayConnectorActionError, playConnectorActionErrorCodes } from '@/domain/play-connector.errors';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';

export const assertPlayEmailAvailable = async (email: string, userId: string | null): Promise<void> => {
  const row = await dbPlayConnectorReadByEmail(email);
  if (row && row.userId !== userId) {
    throw new PlayConnectorActionError(playConnectorActionErrorCodes.playEmailAlreadyLinked, 'Play account is already linked to another user');
  }
};
