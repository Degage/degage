import { Car, CarUpsert } from '@/domain/car.model';
import { getPrismaClient } from '@/storage/utils';
import { dbCarToDomain } from './car.mappers';

export const dbCarUpsertByPcId = async (car: CarUpsert): Promise<Car> => {
  const prisma = getPrismaClient();
  const saved = await prisma.car.upsert({
    where: { pcId: car.pcId },
    create: {
      pcId: car.pcId,
      name: car.name,
      ownerUserId: car.ownerUserId,
      onboardingId: car.onboardingId,
    },
    update: {
      name: car.name,
      ownerUserId: car.ownerUserId,
      onboardingId: car.onboardingId,
    },
  });
  return dbCarToDomain(saved);
};
