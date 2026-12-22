import { District } from '@/domain/district.model';
import { getPrismaClient } from '@/storage/utils';
import { dbDistrictToDomain, districtInclude, districtToDbUpdate } from './district.mappers';

export const dbDistrictUpdate = async (district: District): Promise<District> => {
  const prisma = getPrismaClient();
  const updated = await prisma.district.update({
    where: { id: district.id! },
    data: districtToDbUpdate(district),
    include: districtInclude,
  });
  return dbDistrictToDomain(updated);
};
