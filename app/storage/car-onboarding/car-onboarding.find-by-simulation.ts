import { getPrismaClient } from '@/storage/utils';

export type CarOnboardingSimulationLink = {
  id: string;
  ownerId: string | null;
};

export const dbCarOnboardingFindBySimulationId = async (simulationId: string): Promise<CarOnboardingSimulationLink[]> => {
  const prisma = getPrismaClient();
  return prisma.carOnboarding.findMany({
    where: { simulationId },
    select: { id: true, ownerId: true },
  });
};
