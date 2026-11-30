import { getPrismaClient } from '@/storage/utils';

export type UserPcLink = {
  id: string;
  pcId: string;
};

export const dbUserFindIdsByPcIds = async (pcIds: string[]): Promise<UserPcLink[]> => {
  if (pcIds.length === 0) return [];
  const prisma = getPrismaClient();
  const rows = await prisma.user.findMany({
    where: { pcId: { in: pcIds } },
    select: { id: true, pcId: true },
  });
  return rows.flatMap((row) => (row.pcId == null ? [] : [{ id: row.id, pcId: row.pcId }]));
};
