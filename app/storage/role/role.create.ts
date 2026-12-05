import { Role, RoleCreate } from '@/domain/role.model';
import { getPrismaClient } from '@/storage/utils';
import { dbRoleToDomain, roleWithPermissionsInclude } from './role.mappers';

const slugCode = (name: string): string => {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || 'role';
};

export const dbRoleCreate = async (input: RoleCreate): Promise<Role> => {
  const prisma = getPrismaClient();
  const base = slugCode(input.name);
  let code = base;
  let suffix = 2;
  while (await prisma.role.findUnique({ where: { code }, select: { id: true } })) {
    const tail = `-${suffix}`;
    code = `${base.slice(0, 64 - tail.length)}${tail}`;
    suffix += 1;
  }

  const role = await prisma.role.create({
    data: {
      code,
      name: input.name.trim(),
      description: input.description,
      system: false,
      permissions: {
        create: input.permissions.map((permissionCode) => ({ permissionCode })),
      },
    },
    include: roleWithPermissionsInclude,
  });
  return dbRoleToDomain(role);
};
