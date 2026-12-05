import { Role, RoleUpdate } from '@/domain/role.model';
import { getPrismaClient } from '@/storage/utils';
import { dbRoleToDomain, roleWithPermissionsInclude } from './role.mappers';

export const dbRoleUpdate = async (input: RoleUpdate): Promise<Role> => {
  const prisma = getPrismaClient();
  const role = await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: input.id } });
    return tx.role.update({
      where: { id: input.id },
      data: {
        name: input.name.trim(),
        description: input.description,
        permissions: {
          create: input.permissions.map((permissionCode) => ({ permissionCode })),
        },
      },
      include: roleWithPermissionsInclude,
    });
  });
  return dbRoleToDomain(role);
};
