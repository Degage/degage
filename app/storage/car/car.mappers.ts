import { Car } from '@/domain/car.model';
import { Prisma } from '@/storage/client/client';

export const dbCarToDomain = (car: Prisma.CarGetPayload<object>): Car => {
  return {
    id: car.id,
    pcId: car.pcId,
    name: car.name,
    ownerUserId: car.ownerUserId,
    onboardingId: car.onboardingId,
    createdAt: car.createdAt,
    updatedAt: car.updatedAt,
  };
};
