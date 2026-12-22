import { District } from '@/domain/district.model';
import { DistrictFilter } from '@/domain/district.filter';
import { Page } from '@/domain/page.model';
import { Prisma } from '@/storage/client/client';
import { getPrismaClient } from '@/storage/utils';
import { dbDistrictToDomain, districtInclude } from './district.mappers';

export const filterToQuery = (filter: DistrictFilter): Prisma.DistrictWhereInput => {
  const q = filter.query?.trim();
  return {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { antenna: { is: { name: { contains: q, mode: 'insensitive' } } } },
          ],
        }
      : {}),
    hubId: filter.hubId ?? undefined,
    antennaId: filter.antennaId ?? undefined,
  };
};

export const dbDistrictSearch = async (filter: DistrictFilter): Promise<Page<District>> => {
  const prisma = getPrismaClient();
  const where = filterToQuery(filter);
  const [total, districts] = await Promise.all([
    prisma.district.count({ where }),
    prisma.district.findMany({
      where,
      include: districtInclude,
      skip: filter.skip,
      take: filter.take,
      orderBy: { [filter.sortBy]: filter.sortOrder },
    }),
  ]);
  return {
    records: districts.map(dbDistrictToDomain),
    total,
  };
};
