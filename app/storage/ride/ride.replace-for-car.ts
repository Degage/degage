import { Ride, RideSync } from '@/domain/ride.model';
import { getPrismaClient } from '@/storage/utils';
import { dbRideToDomain } from './ride.mappers';

export const dbRideReplaceForCar = async (carId: string, rides: RideSync[]): Promise<Ride[]> => {
  const prisma = getPrismaClient();
  const syncedAt = new Date();
  const ids = rides.flatMap((ride) => (ride.reservationPcId == null ? [] : [ride.reservationPcId]));
  const stale = ids.length === 0 ? { carId } : { carId, OR: [{ reservationPcId: null }, { reservationPcId: { notIn: ids } }] };

  const saved = await prisma.$transaction(async (tx) => {
    await tx.ride.deleteMany({ where: stale });
    const rows = [];
    for (const ride of rides) {
      if (ride.reservationPcId == null) continue;
      rows.push(
        await tx.ride.upsert({
          where: { reservationPcId: ride.reservationPcId },
          create: { ...ride, carId, lastSyncedAt: syncedAt },
          update: { ...ride, carId, lastSyncedAt: syncedAt },
        }),
      );
    }
    return rows;
  });

  return saved.map(dbRideToDomain);
};
