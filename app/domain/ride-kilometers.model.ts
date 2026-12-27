import * as z from 'zod';

export const odometerReadingSchema = z.int().min(0).max(2_147_483_647);
export const rideKilometersSchema = z
  .strictObject({ startKm: odometerReadingSchema, endKm: odometerReadingSchema })
  .refine(({ startKm, endKm }) => endKm >= startKm);

const kilometerWriteContextSchema = z.enum(['borrowed', 'owned']);
export const kilometerReadContextSchema = z.enum([...kilometerWriteContextSchema.options, 'recorded']);
export type KilometerReadContext = z.infer<typeof kilometerReadContextSchema>;

const initialReading = odometerReadingSchema.nullable();
const previousReadingFields = { startKm: initialReading, endKm: initialReading };
const editableModeSchema = z.enum(['new', 'edit']);
const editableFormSchema = z.object({ ...previousReadingFields, mode: editableModeSchema });
export type EditableRideKilometerForm = z.infer<typeof editableFormSchema>;

const cents = z.int().nonnegative();
const tariffSchema = z.tuple([cents, cents, cents]);
export type RideTariff = z.infer<typeof tariffSchema>;

export const rideKilometerFormSchema = editableFormSchema.extend({
  mode: z.enum([...editableModeSchema.options, 'recorded']),
  tariff: tariffSchema.nullable(),
});
export type RideKilometerForm = z.infer<typeof rideKilometerFormSchema>;

export const rideKilometerRequestSchema = z.strictObject({
  context: kilometerWriteContextSchema,
  mode: editableModeSchema,
  previous: z.strictObject(previousReadingFields),
  readings: rideKilometersSchema,
  noDamage: z.boolean(),
});
export type RideKilometerRequest = z.infer<typeof rideKilometerRequestSchema>;
