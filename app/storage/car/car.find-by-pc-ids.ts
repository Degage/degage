import { getPrismaClient } from '@/storage/utils';

export type CarIdentity = {
  id: string;
  pcId: number;
  name: string;
};

export const dbCarFindByPcIds = async (pcIds: number[]): Promise<CarIdentity[]> => {
  if (pcIds.length === 0) return [];
  const prisma = getPrismaClient();
  return prisma.car.findMany({
    where: { pcId: { in: pcIds } },
    select: { id: true, pcId: true, name: true },
  });
};
