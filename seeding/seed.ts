import { seedFuelTypes } from './seed-fuel-types';
import { seedCarBrands } from './seed-car-brands';
import { seedCarTypes } from './seed-car-types';
import { seedEuroNorms } from './seed-euro-norms';
import { seedFiscalRegions } from './seed-fiscal-regions';
import { seedProvinces } from './seed-provinces';
import { seedCarTaxBaseRates } from './seed-car-tax-base-rates';
import { seedCarTaxBaseRates202607 } from './seed-car-tax-base-rates-2026-07';
import { seedCarTaxEuroNormAdjustments } from './seed-car-tax-euro-norm-adjustments';
import { seedCarTaxFlatRates } from './seed-car-tax-flat-rates';
import { seedHubs } from './seed-hubs';
import { seedInsurancePriceBenchmarks } from './seed-insurance-price-benchmarks';
import { seedInsurers } from './seed-insurers';
import { migrateTowns2 } from './migrate-towns-2';
import { seedTowns } from './seed-towns';
import { seedDocumentationFromRepo } from './seed-documentation-from-repo';
import { seedDocumentationFromCsv, seedMissingLandingFaqFromCsv } from './seed-documentation-from-csv';
import { seedSupportAssistantPrompts } from './seed-support-assistant-prompts';
import { seedEmailTemplates } from './seed-email-templates';
import { seedFeatureFlags } from './seed-feature-flags';
import { seedContractTypes } from './seed-contract-types';
import { seedAccessRoles } from './seed-access-roles';
import { getPrismaClient } from '@/storage/utils';

const prisma = getPrismaClient();

async function seed() {
  await seedFuelTypes(prisma);
  await seedCarBrands(prisma);
  await seedEuroNorms(prisma);
  await seedFiscalRegions(prisma);
  await seedProvinces(prisma);
  await seedCarTaxBaseRates(prisma);
  await seedCarTaxBaseRates202607(prisma);
  await seedCarTaxEuroNormAdjustments(prisma);
  await seedCarTaxFlatRates(prisma);
  await seedHubs(prisma);
  await seedInsurers(prisma);
  await seedInsurancePriceBenchmarks(prisma);
  await seedTowns(prisma);
  await migrateTowns2(prisma);
  await seedCarTypes(prisma);
  await seedDocumentationFromRepo(prisma);
  await seedDocumentationFromCsv(prisma);
  await seedMissingLandingFaqFromCsv(prisma);
  await prisma.$executeRaw`
    UPDATE "Documentation"
    SET tags = ARRAY['public_faq']::"DocumentationTag"[]
    WHERE "isFaq" = true
      AND tags = '{}';
  `;
  await seedSupportAssistantPrompts(prisma);
  await seedEmailTemplates(prisma);
  await seedFeatureFlags(prisma);
  await seedContractTypes(prisma);
  await seedAccessRoles(prisma);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
