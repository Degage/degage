import { CarOnboardingInfoSessionStatus } from '@/domain/car-onboarding.model';
import { getPrismaClient } from '@/storage/utils';

export type CarOnboardingInfoSessionLink = {
  id: string;
  ownerId: string | null;
  infoSessionStatus: CarOnboardingInfoSessionStatus;
  infoSessionEnrollmentId: string | null;
  infoSessionPcId: string | null;
  infoSessionDate: Date | null;
};

const linkSelect = {
  id: true,
  ownerId: true,
  infoSessionStatus: true,
  infoSessionEnrollmentId: true,
  infoSessionPcId: true,
  infoSessionDate: true,
} as const;

const toLink = (row: {
  id: string;
  ownerId: string | null;
  infoSessionStatus: string;
  infoSessionEnrollmentId: string | null;
  infoSessionPcId: string | null;
  infoSessionDate: Date | null;
}): CarOnboardingInfoSessionLink => ({
  ...row,
  infoSessionStatus: row.infoSessionStatus as CarOnboardingInfoSessionStatus,
});

export const dbCarOnboardingInfoSessionLinksForOwner = async (ownerId: string): Promise<CarOnboardingInfoSessionLink[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.carOnboarding.findMany({ where: { ownerId }, select: linkSelect, orderBy: { createdAt: 'asc' } });
  return rows.map(toLink);
};

export const dbCarOnboardingInfoSessionLinksForEnrollments = async (enrollmentIds: string[]): Promise<CarOnboardingInfoSessionLink[]> => {
  if (enrollmentIds.length === 0) return [];
  const prisma = getPrismaClient();
  const rows = await prisma.carOnboarding.findMany({ where: { infoSessionEnrollmentId: { in: enrollmentIds } }, select: linkSelect });
  return rows.map(toLink);
};

export const dbCarOnboardingInfoSessionLinksWithPcId = async (): Promise<CarOnboardingInfoSessionLink[]> => {
  const prisma = getPrismaClient();
  const rows = await prisma.carOnboarding.findMany({
    where: { infoSessionPcId: { not: null }, infoSessionEnrollmentId: null },
    select: linkSelect,
  });
  return rows.map(toLink);
};

export const dbCarOnboardingSetInfoSessionEnrollment = async (id: string, enrollmentId: string | null): Promise<void> => {
  const prisma = getPrismaClient();
  await prisma.carOnboarding.update({ where: { id }, data: { infoSessionEnrollmentId: enrollmentId } });
};

export const dbCarOnboardingReadInfoSessionEnrollmentId = async (id: string): Promise<string | null> => {
  const prisma = getPrismaClient();
  const row = await prisma.carOnboarding.findUniqueOrThrow({ where: { id }, select: { infoSessionEnrollmentId: true } });
  return row.infoSessionEnrollmentId;
};
