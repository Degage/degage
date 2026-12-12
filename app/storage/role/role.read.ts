import { Role } from '@/domain/role.model';
import { getPrismaClient } from '@/storage/utils';
import { dbRoleToDomain, roleWithPermissionsInclude } from './role.mappers';

export const dbRoleRead = async (id: string): Promise<Role> => {
  const prisma = getPrismaClient();
  const role = await prisma.role.findUniqueOrThrow({
    where: { id },
    include: roleWithPermissionsInclude,
  });
  return dbRoleToDomain(role);
};

export const dbRolesByIds = async (ids: string[]): Promise<Pick<Role, 'id' | 'code' | 'name'>[]> => {
  if (ids.length === 0) return [];
  const prisma = getPrismaClient();
  const roles = await prisma.role.findMany({
    where: { id: { in: ids } },
    select: { id: true, code: true, name: true },
  });
  return roles;
};

export const dbRoleReadByCode = async (code: string): Promise<Role | null> => {
  const prisma = getPrismaClient();
  const role = await prisma.role.findUnique({
    where: { code },
    include: roleWithPermissionsInclude,
  });
  return role ? dbRoleToDomain(role) : null;
};
