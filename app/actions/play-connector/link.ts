import { logger } from '@/lib/logger';
import type { PlayConnectorLinkInput } from '@/domain/play-connector.model';
import { playConnectorLinkInputSchema } from '@/domain/play-connector.model';
import { PlayConnectorActionError, playConnectorActionErrorCodes } from '@/domain/play-connector.errors';
import { assertPlayUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { assertPlayEmailAvailable } from '@/actions/play-connector/assert-play-email-available';
import { storePlayConnectorCredentials } from '@/actions/play-connector/store-credentials';
import { loginToPlay } from '@/play-connector/login';
import { PlayConnectorError } from '@/play-connector/errors';
import { dbPlayConnectorToStatus } from '@/storage/play-connector/play-connector.mappers';

export const linkPlayConnector = async (userId: string, input: PlayConnectorLinkInput) => {
  const validated = playConnectorLinkInputSchema.parse(input);
  await assertPlayEmailAvailable(validated.email, userId);

  try {
    const login = await loginToPlay(validated.email, validated.password);
    await assertPlayUserMatchesPcId(userId, login.cookieHeader);
    const row = await storePlayConnectorCredentials(userId, validated, login);
    return dbPlayConnectorToStatus(row);
  } catch (error) {
    if (error instanceof PlayConnectorActionError) throw error;
    if (error instanceof PlayConnectorError) {
      logger.error('[play-connector] link failed', { code: playConnectorActionErrorCodes.linkFailed, userId, playCode: error.code });
      throw new PlayConnectorActionError(playConnectorActionErrorCodes.linkFailed, 'Play connector link failed');
    }
    logger.exception(error, { operation: 'linkPlayConnector', userId });
    throw error;
  }
};
