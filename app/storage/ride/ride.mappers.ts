import { Ride } from '@/domain/ride.model';
import { Prisma } from '@/storage/client/client';

export const dbRideToDomain = (ride: Prisma.RideGetPayload<object>): Ride => {
  return {
    id: ride.id,
    carId: ride.carId,
    borrowerId: ride.borrowerId,
    status: ride.status,
    startsAt: ride.startsAt,
    endsAt: ride.endsAt,
    reservationPcId: ride.reservationPcId,
    lastSyncedAt: ride.lastSyncedAt,
    createdAt: ride.createdAt,
    updatedAt: ride.updatedAt,
  };
};
