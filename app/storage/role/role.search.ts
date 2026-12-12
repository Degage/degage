import { RoleFilter } from '@/domain/role.filter';
import { Role } from '@/domain/role.model';
import { Page } from '@/domain/page.model';
import { Prisma } from '@/storage/client/client';
import { getPrismaClient } from '@/storage/utils';
import { dbRoleToDomain, roleWithPermissionsInclude } from './role.mappers';

export const filterToQuery = (filter: RoleFilter): Prisma.RoleWhereInput => {
  if (!filter.query) return {};
  const query = filter.query.trim();
  return {
    OR: [{ name: { contains: query, mode: 'insensitive' } }, { code: { contains: query, mode: 'insensitive' } }],
  };
};

export const dbRoleSearch = async (filter: RoleFilter): Promise<Page<Role>> => {
  const prisma = getPrismaClient();
  const where = filterToQuery(filter);
  const total = await prisma.role.count({ where });
  const roles = await prisma.role.findMany({
    where,
    include: roleWithPermissionsInclude,
    skip: filter.skip,
    take: filter.take,
    orderBy: { [filter.sortBy]: filter.sortOrder },
  });
  return {
    records: roles.map(dbRoleToDomain),
    total,
  };
};
