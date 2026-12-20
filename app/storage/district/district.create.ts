import { District } from '@/domain/district.model';
import { getPrismaClient } from '@/storage/utils';
import { dbDistrictToDomain, districtInclude, districtToDbCreate } from './district.mappers';

export const dbDistrictCreate = async (district: District): Promise<District> => {
  const prisma = getPrismaClient();
  const created = await prisma.district.create({
    data: districtToDbCreate(district),
    include: districtInclude,
  });
  return dbDistrictToDomain(created);
};
