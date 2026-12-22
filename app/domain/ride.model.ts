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

export const reservationRowSchema = rideSchema.pick({ startsAt: true, endsAt: true }).extend({
  reservationPcId: reservationPcIdSchema,
  carName: z.string().min(1),
  carPcId: carPcIdSchema.nullable().default(null),
});

export const upcomingRideSchema = reservationRowSchema.extend({
  status: rideStatusSchema.extract(['requested', 'confirmed']),
  canCancel: z.boolean().optional(),
  details: z
    .object({ ownerName: z.string(), ownerPhone: z.string(), remarks: z.array(z.string()) })
    .nullable()
    .optional(),
});

export type UpcomingRide = z.infer<typeof upcomingRideSchema>;

export const incomingRideSchema = reservationRowSchema.extend({
  status: z.literal('requested'),
  borrowerName: z.string(),
});

export type IncomingRide = z.infer<typeof incomingRideSchema>;

export const attentionRideSchema = reservationRowSchema.extend({
  status: z.enum(['awaitingDetails', 'detailsRejected']),
  canEnterKilometers: z.boolean().optional(),
  borrowerName: z.string().optional(),
});

export type AttentionRide = z.infer<typeof attentionRideSchema>;

export const recordedRideSchema = reservationRowSchema.extend({ status: z.literal('readingsRecorded') });
export type RecordedRide = z.infer<typeof recordedRideSchema>;

export const odometerReadingSchema = z.int().min(0).max(2_147_483_647);
export const rideKilometersSchema = z
  .strictObject({ startKm: odometerReadingSchema, endKm: odometerReadingSchema })
  .refine(({ startKm, endKm }) => endKm >= startKm);
export type RideKilometers = z.infer<typeof rideKilometersSchema>;

export const kilometerEntryContextSchema = z.enum(['borrowed', 'owned', 'recorded']);
export type KilometerEntryContext = z.infer<typeof kilometerEntryContextSchema>;

const initialReadingSchema = odometerReadingSchema.nullable();
const kilometerFormFields = { startKm: initialReadingSchema, endKm: initialReadingSchema };

export const rideKilometerFormSchema = z.object({
  mode: z.enum(['new', 'edit', 'recorded']),
  ...kilometerFormFields,
  tariff: z.tuple([z.int().nonnegative(), z.int().nonnegative(), z.int().nonnegative()]).nullable(),
});
export type RideKilometerForm = z.infer<typeof rideKilometerFormSchema>;

export const rideKilometerRequestSchema = z.strictObject({
  context: kilometerEntryContextSchema.exclude(['recorded']),
  mode: z.enum(['new', 'edit']),
  previous: z.strictObject(kilometerFormFields),
  readings: rideKilometersSchema,
  noDamage: z.boolean(),
});
export type RideKilometerRequest = z.infer<typeof rideKilometerRequestSchema>;

export const RESERVATION_TIMEOUT_MS = 20_000;

export const cancellationReasons = [
  'SUSTAINABLE_ALTERNATIVE',
  'CARPOOLING_WITH_OTHERS',
  'TRIP_NO_LONGER_NECESSARY',
  'RESERVED_OTHER_SHARED_CAR',
  'AGREED_WITH_OWNER',
  'OTHER',
] as const;

const bookingTime = z.iso.datetime({ local: true, precision: -1 }).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

export const reservationRequestSchema = z
  .object({
    carPcId: z.number().int().positive(),
    from: bookingTime,
    until: bookingTime,
    message: z.string().trim().min(1),
    searchId: z.nanoid().optional(),
  })
  .refine(({ from, until }) => from < until);

export const reservationCancellationSchema = z
  .object({
    reservationPcId: reservationPcIdSchema,
    reason: z.enum(cancellationReasons),
    remarks: z.string().trim(),
  })
  .refine(({ reason, remarks }) => reason !== 'OTHER' || remarks.length > 0);

export const reservationDeclineReasons = [
  'OWNER_REFUSED_CAR_FAILURE',
  'OWNER_REFUSED_RESERVATION_TOO_FAR_IN_TIME',
  'OWNER_REFUSED_RESERVATION_TOO_LONG',
  'OWNER_REFUSED_CAR_KEY_NOT_DELIVERABLE',
  'OWNER_REFUSED_CAR_ALREADY_PROMISED_TO_OTHER',
  'OWNER_REFUSED_CAR_USER_HAS_PROVISIONAL_DRIVING_LICENCE',
  'OWNER_REFUSED_CAR_OWNER_NEEDS_CAR_UNEXPECTEDLY',
  'OWNER_REFUSED_OTHER',
] as const;

const reservationDecisionFields = {
  reservationPcId: reservationPcIdSchema,
  remarks: z.string().trim(),
};

export const reservationDecisionSchema = z
  .discriminatedUnion('decision', [
    z.strictObject({ ...reservationDecisionFields, decision: z.literal('accepted') }),
    z.strictObject({ ...reservationDecisionFields, decision: z.literal('declined'), reason: z.enum(reservationDeclineReasons) }),
  ])
  .refine((input) => input.decision === 'accepted' || input.reason !== 'OWNER_REFUSED_OTHER' || input.remarks.length > 0);
