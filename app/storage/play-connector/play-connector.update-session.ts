import { getPrismaClient } from '@/storage/utils';
import type { DbPlayConnector } from './play-connector.mappers';

export async function dbPlayConnectorExpireSession(id: string, encryptedSessionCookie: string) {
  await getPrismaClient().playConnector.updateMany({
    where: { id, encryptedSessionCookie },
    data: { encryptedSessionCookie: null, sessionExpiresAt: null },
  });
}

type SessionUpdate = Pick<DbPlayConnector, 'id' | 'encryptedPassword' | 'encryptedSessionCookie' | 'sessionExpiresAt'>;

export const dbPlayConnectorUpdateSession = async (data: SessionUpdate): Promise<boolean> => {
  const prisma = getPrismaClient();

  // Relinking always re-encrypts the password. Parallel refreshes of the same link keep that value.
  const result = await prisma.playConnector.updateMany({
    where: { id: data.id, encryptedPassword: data.encryptedPassword },
    data: {
      encryptedSessionCookie: data.encryptedSessionCookie,
      sessionExpiresAt: data.sessionExpiresAt,
      credentialsInvalid: false,
      failedLoginCount: 0,
      loginBlockedUntil: null,
    },
  });
  return result.count === 1;
};
