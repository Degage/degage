import { getPrismaClient } from '@/storage/utils';

export const dbDistrictDelete = async (id: string): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.district.delete({
    where: { id },
  });
};
