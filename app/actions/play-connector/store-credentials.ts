import type { PlayConnectorLinkInput } from '@/domain/play-connector.model';
import { encryptPlayConnectorSecret } from '@/play-connector/crypto';
import type { PlayLoginResult } from '@/play-connector/login';
import type { DbPlayConnector } from '@/storage/play-connector/play-connector.mappers';
import { dbPlayConnectorUpsert } from '@/storage/play-connector/play-connector.upsert';

export const storePlayConnectorCredentials = async (
  userId: string,
  credentials: PlayConnectorLinkInput,
  login: PlayLoginResult,
): Promise<DbPlayConnector> =>
  dbPlayConnectorUpsert({
    userId,
    email: credentials.email,
    encryptedPassword: encryptPlayConnectorSecret(credentials.password),
    encryptedSessionCookie: encryptPlayConnectorSecret(login.cookieHeader),
    sessionExpiresAt: login.expiresAt,
  });
