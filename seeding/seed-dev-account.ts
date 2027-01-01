import { pathToFileURL } from 'node:url';

import { auth } from '@/auth';
import { getPrismaClient } from '@/storage/utils';
import { devAccountEmail } from './dev-account-email';
import { assignAdministratorRole, seedAccessRoles } from './seed-access-roles';

const DEV_PASSWORD = 'password';

export type SeedDevAccountResult = 'created' | 'exists' | 'missing-email';

export async function seedDevAccount(): Promise<SeedDevAccountResult> {
  const email = devAccountEmail(process.env.DEV_ACCOUNT_EMAIL);
  if (!email) {
    return 'missing-email';
  }

  const prisma = getPrismaClient();
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`Dev account already exists: ${email}`);
      await seedAccessRoles(prisma);
      return 'exists';
    }

    const localPart = email.split('@')[0] ?? 'dev';
    const name = localPart.split('+').pop() || localPart;

    await auth.api.createUser({
      body: {
        email,
        password: DEV_PASSWORD,
        name,
        role: 'admin',
      },
    });

    await prisma.user.update({
      where: { email },
      data: { emailVerified: true },
    });

    console.log(`Dev account created: ${email} (password: ${DEV_PASSWORD})`);
    await seedAccessRoles(prisma);
    const created = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (created) await assignAdministratorRole(prisma, created.id);
    return 'created';
  } finally {
    await prisma.$disconnect();
  }
}

const ranAsCli = process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;

if (ranAsCli) {
  seedDevAccount()
    .then((result) => {
      if (result === 'missing-email') {
        console.error('DEV_ACCOUNT_EMAIL is not set. Skipping dev account seed.');
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('Dev account seed failed:', error);
      process.exit(1);
    });
}
