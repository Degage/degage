import { getPrismaClient } from '@/storage/utils';

export const dbRoleDelete = async (id: string): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.role.delete({ where: { id } });
};
