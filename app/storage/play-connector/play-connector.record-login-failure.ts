import { getPrismaClient } from '@/storage/utils';
import type { DbPlayConnector } from './play-connector.mappers';

const LOGIN_BLOCK_SECONDS = 5;

export const dbPlayConnectorRecordLoginFailure = async (row: Pick<DbPlayConnector, 'id' | 'updatedAt'>): Promise<void> => {
  const prisma = getPrismaClient();
  const blockedUntil = new Date(Date.now() + LOGIN_BLOCK_SECONDS * 1000);

  await prisma.playConnector.updateMany({
    where: { id: row.id, updatedAt: row.updatedAt },
    data: {
      failedLoginCount: { increment: 1 },
      credentialsInvalid: true,
      loginBlockedUntil: blockedUntil,
    },
  });
};
