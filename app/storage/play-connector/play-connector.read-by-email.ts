import { getPrismaClient } from '@/storage/utils';
import type { DbPlayConnector } from './play-connector.mappers';

export const dbPlayConnectorReadByEmail = async (email: string): Promise<DbPlayConnector | null> => {
  const prisma = getPrismaClient();
  return prisma.playConnector.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
};
