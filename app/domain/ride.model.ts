import * as z from 'zod';
import { carPcIdSchema } from './car-search.model';

export const rideStatusValues = ['requested', 'confirmed', 'declined'] as const;

export const rideStatusSchema = z.enum(rideStatusValues);

export type RideStatus = z.infer<typeof rideStatusSchema>;

const reservationPcIdSchema = z.number().int().positive();

export const rideSchema = z
  .object({
    id: z.uuid().nullable(),
    carId: z.uuid(),
    borrowerId: z.uuid().nullable().default(null),
    status: rideStatusSchema,
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    reservationPcId: reservationPcIdSchema.nullable().default(null),
    lastSyncedAt: z.coerce.date().nullable().default(null),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type Ride = z.infer<typeof rideSchema>;

export const rideSyncSchema = rideSchema.pick({
  carId: true,
  borrowerId: true,
  status: true,
  startsAt: true,
  endsAt: true,
  reservationPcId: true,
});

export type RideSync = z.infer<typeof rideSyncSchema>;

export const upcomingRideSchema = rideSchema.pick({ startsAt: true, endsAt: true }).extend({
  status: rideStatusSchema.extract(['requested', 'confirmed']),
  reservationPcId: reservationPcIdSchema,
  carName: z.string().min(1),
  carPcId: carPcIdSchema.nullable().default(null),
  details: z
    .object({ ownerName: z.string(), ownerPhone: z.string(), remarks: z.array(z.string()) })
    .nullable()
    .optional(),
});

export type UpcomingRide = z.infer<typeof upcomingRideSchema>;
