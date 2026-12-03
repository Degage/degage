import * as z from 'zod';

import { rideStatusSchema } from '@/domain/ride.model';

export const CAR_WEEK_LIMIT = 10;

export const carCalendarRequestSchema = z
  .object({
    pcIds: z.array(z.number().int().positive()).min(1).max(CAR_WEEK_LIMIT),
  })
  .strict();

export type CarCalendarRequest = z.infer<typeof carCalendarRequestSchema>;

export const carCalendarRideSchema = z
  .object({
    carPcId: z.number().int().positive(),
    status: rideStatusSchema,
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
  })
  .strict();

export type CarCalendarRide = z.infer<typeof carCalendarRideSchema>;
