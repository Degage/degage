import { District } from '@/domain/district.model';
import { getPrismaClient } from '@/storage/utils';
import { dbDistrictToDomain, districtInclude } from './district.mappers';

export const dbDistrictRead = async (id: string): Promise<District> => {
  const prisma = getPrismaClient();
  const district = await prisma.district.findUniqueOrThrow({
    where: { id },
    include: districtInclude,
  });
  return dbDistrictToDomain(district);
};
