import { getPrismaClient } from '@/storage/utils';
import type { DbPlayConnector } from './play-connector.mappers';

export const dbPlayConnectorReadByEmail = async (email: string): Promise<DbPlayConnector | null> => {
  const prisma = getPrismaClient();
  return prisma.playConnector.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
    orderBy: { updatedAt: 'desc' },
  });
};
