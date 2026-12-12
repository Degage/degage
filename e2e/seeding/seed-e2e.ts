import { auth } from '@/auth';
import { getPrismaClient } from '@/storage/utils';
import { assignAdministratorRole, seedAccessRoles } from '../../seeding/seed-access-roles';

import { seedE2eSimulationData } from './seed-e2e-simulation-data';
import { seedE2eCarOnboarding } from './seed-e2e-car-onboarding';

const E2E_PASSWORD = process.env.E2E_PASSWORD ?? 'password';

type E2eAccount = {
  email: string;
  role: 'admin' | 'user';
};

const accounts: E2eAccount[] = [
  { email: process.env.E2E_ADMIN_EMAIL ?? 'delivered+e2e-admin@resend.dev', role: 'admin' },
  { email: process.env.E2E_USER_EMAIL ?? 'delivered+e2e-user@resend.dev', role: 'user' },
];

async function ensureE2eAccount({ email, role }: E2eAccount): Promise<boolean> {
  const prisma = getPrismaClient();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`E2E account already exists: ${email}`);
    return false;
  }

  const localPart = email.split('@')[0] ?? role;
  const name = localPart.split('+').pop() || localPart;

  await auth.api.createUser({
    body: {
      email,
      password: E2E_PASSWORD,
      name,
      role,
    },
  });

  await prisma.user.update({
    where: { email },
    data: { emailVerified: true },
  });

  console.log(`E2E account created: ${email} (role: ${role})`);
  return true;
}

async function seedE2e() {
  const created: E2eAccount[] = [];
  for (const account of accounts) {
    if (await ensureE2eAccount(account)) created.push(account);
  }
  const prisma = getPrismaClient();
  await seedAccessRoles(prisma);
  for (const account of created) {
    if (account.role !== 'admin') continue;
    const user = await prisma.user.findUnique({ where: { email: account.email }, select: { id: true } });
    if (user) await assignAdministratorRole(prisma, user.id);
  }
  await seedE2eSimulationData();
  await seedE2eCarOnboarding();
  await getPrismaClient().$disconnect();
}

seedE2e().catch((error) => {
  console.error('E2E seed failed:', error);
  process.exit(1);
});
