import * as z from 'zod';

export const carSchema = z
  .object({
    id: z.uuid().nullable(),
    pcId: z.number().int().positive(),
    name: z.string().min(1).max(100),
    ownerUserId: z.string().min(1).nullable().default(null),
    onboardingId: z.uuid().nullable().default(null),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type Car = z.infer<typeof carSchema>;

export const carUpsertSchema = carSchema.pick({
  pcId: true,
  name: true,
  ownerUserId: true,
  onboardingId: true,
});

export type CarUpsert = z.infer<typeof carUpsertSchema>;
