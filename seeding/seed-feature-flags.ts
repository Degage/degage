import { PrismaClient } from '@/storage/client/client';
import {
  CAR_ONBOARDING_FEATURE_FLAG,
  CAR_SHARING_FEATURE_FLAG,
  FAQ_ARTICLES_FEATURE_FLAG,
  NATIVE_INFOSESSIONS_FEATURE_FLAG,
  SUPPORT_CHAT_FEATURE_FLAG,
} from '@/domain/feature-flag.model';

const featureFlags = [
  {
    code: SUPPORT_CHAT_FEATURE_FLAG,
    description: 'Controls whether support chat is available to users.',
    enabled: true,
  },
  {
    code: FAQ_ARTICLES_FEATURE_FLAG,
    description: 'Controls whether the articles section is shown on the public FAQ hub.',
    enabled: false,
  },
  {
    code: CAR_SHARING_FEATURE_FLAG,
    description: 'Shows a car-sharing card on the dashboard after sign-in. Stays off until then.',
    enabled: false,
  },
  {
    code: CAR_ONBOARDING_FEATURE_FLAG,
    description: 'Lets a signed-in person start car onboarding from a qualifying simulation (category A or B). Stays off until then.',
    enabled: false,
  },
  {
    code: NATIVE_INFOSESSIONS_FEATURE_FLAG,
    description:
      'Runs infosessions in this app instead of Degapp: the member infosessions page, the volunteer tool and the car onboarding step. ' +
      'Turn on right after the import.',
    enabled: false,
  },
] as const;

export async function seedFeatureFlags(prisma: PrismaClient) {
  console.log('Seeding feature flags...');

  for (const flag of featureFlags) {
    await prisma.featureFlag.upsert({
      where: { code: flag.code },
      create: {
        code: flag.code,
        description: flag.description,
        enabled: flag.enabled,
      },
      update: {
        description: flag.description,
      },
    });
    console.log(`  Upserted: ${flag.code}`);
  }

  console.log('Feature flag seeding complete.');
}
