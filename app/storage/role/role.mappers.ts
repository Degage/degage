import { Role } from '@/domain/role.model';
import { isPermission } from '@/domain/permission.model';
import { Prisma } from '@/storage/client/client';

export const roleWithPermissionsInclude = {
  permissions: true,
} satisfies Prisma.RoleInclude;

export type DbRoleWithPermissions = Prisma.RoleGetPayload<{ include: typeof roleWithPermissionsInclude }>;

export const dbRoleToDomain = (role: DbRoleWithPermissions): Role => ({
  id: role.id,
  code: role.code,
  name: role.name,
  description: role.description,
  system: role.system,
  permissions: role.permissions.map((permission) => permission.permissionCode).filter(isPermission),
  createdAt: role.createdAt,
  updatedAt: role.updatedAt,
});
