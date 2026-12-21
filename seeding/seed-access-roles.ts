import { RoleCode } from '@/domain/role.model';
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
    where: { code: RoleCode.ADMINISTRATOR },
    select: { id: true },
  });
  if (!administrator) return;
  await grantAdministratorRole(prisma, userId, administrator.id);
};

export const seedAccessRoles = async (prisma: PrismaClient): Promise<void> => {
  const existingAdministrator = await prisma.role.findUnique({
    where: { code: RoleCode.ADMINISTRATOR },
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
    where: { code: RoleCode.ADMINISTRATOR },
    create: {
      code: RoleCode.ADMINISTRATOR,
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
    where: { code: RoleCode.VOLUNTEER },
    create: {
      code: RoleCode.VOLUNTEER,
      name: 'Volunteer',
      description: 'Opens the volunteer area.',
      system: true,
    },
    update: { system: true },
  });

  await prisma.rolePermission.upsert({
    where: { roleId_permissionCode: { roleId: volunteer.id, permissionCode: Permission.VOLUNTEER } },
    create: { roleId: volunteer.id, permissionCode: Permission.VOLUNTEER },
    update: {},
  });

  const infosessionHost = await prisma.role.upsert({
    where: { code: RoleCode.INFOSESSION_HOST },
    create: {
      code: RoleCode.INFOSESSION_HOST,
      name: 'Infosession host',
      description: 'Hosts infosessions (infosessiegever) in the volunteer area.',
      system: true,
    },
    update: { system: true },
  });

  for (const permissionCode of [Permission.VOLUNTEER, Permission.INFOSESSION_HOST]) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionCode: { roleId: infosessionHost.id, permissionCode } },
      create: { roleId: infosessionHost.id, permissionCode },
      update: {},
    });
  }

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
