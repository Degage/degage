import * as z from 'zod';

import { calendarDateSchema } from '@/domain/calendar-date';

export const euroNormSchema = z
  .object({
    id: z.uuid().nullable(),
    code: z
      .string()
      .min(1)
      .max(50)
      .transform((s) => s.toLowerCase().replace(/\s+/g, '-')),
    name: z.string().min(1).max(100),
    group: z.number().int().min(0),
    isActive: z.boolean().default(true),
    start: calendarDateSchema,
    end: calendarDateSchema.nullable().default(null),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type EuroNorm = z.infer<typeof euroNormSchema>;
