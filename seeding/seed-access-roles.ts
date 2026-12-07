import { ADMINISTRATOR_ROLE_CODE, VOLUNTEER_ROLE_CODE } from '@/domain/role.model';
import { Permission, permissionValues } from '@/domain/permission.model';
import { PrismaClient } from '@/storage/client/client';

const grantAdministratorRole = async (prisma: PrismaClient, userId: string, roleId: string): Promise<void> => {
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId, roleId } },
    create: { userId, roleId },
    update: {},
  });
};

export const assignAdministratorRole = async (prisma: PrismaClient, userId: string): Promise<void> => {
  const administrator = await prisma.role.findUnique({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    select: { id: true },
  });
  if (!administrator) return;
  await grantAdministratorRole(prisma, userId, administrator.id);
};

export const seedAccessRoles = async (prisma: PrismaClient): Promise<void> => {
  const existingAdministrator = await prisma.role.findUnique({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    select: { id: true },
  });

  for (const code of permissionValues) {
    await prisma.permission.upsert({
      where: { code },
      create: { code },
      update: {},
    });
  }

  const administrator = await prisma.role.upsert({
    where: { code: ADMINISTRATOR_ROLE_CODE },
    create: {
      code: ADMINISTRATOR_ROLE_CODE,
      name: 'Administrator',
      description: 'Full access to the admin area.',
      system: true,
    },
    update: { system: true },
  });

  await prisma.rolePermission.upsert({
    where: { roleId_permissionCode: { roleId: administrator.id, permissionCode: Permission.ADMIN } },
    create: { roleId: administrator.id, permissionCode: Permission.ADMIN },
    update: {},
  });

  const volunteer = await prisma.role.upsert({
    where: { code: VOLUNTEER_ROLE_CODE },
    create: {
      code: VOLUNTEER_ROLE_CODE,
      name: 'Volunteer',
      description: 'Sees the volunteer area in the app menu.',
      system: true,
    },
    update: { system: true },
  });

  await prisma.rolePermission.upsert({
    where: { roleId_permissionCode: { roleId: volunteer.id, permissionCode: Permission.VOLUNTEER } },
    create: { roleId: volunteer.id, permissionCode: Permission.VOLUNTEER },
    update: {},
  });

  if (existingAdministrator) return;

  const betterAuthAdmins = await prisma.user.findMany({
    where: {
      role: 'admin',
      OR: [{ banned: false }, { banned: null }],
    },
    select: { id: true },
  });

  for (const admin of betterAuthAdmins) {
    await grantAdministratorRole(prisma, admin.id, administrator.id);
  }
};
