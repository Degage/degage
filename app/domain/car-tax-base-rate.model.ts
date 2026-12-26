import * as z from 'zod';
import { calendarDateSchema } from '@/domain/calendar-date';
import { idNameSchema } from '@/domain/id-name.model';

export const carTaxBaseRateSchema = z
  .object({
    id: z.uuid().nullable(),
    fiscalRegion: idNameSchema,
    maxCc: z.number().int().min(0),
    fiscalPk: z.number().int().min(0),
    start: calendarDateSchema.nullable().default(null),
    end: calendarDateSchema.nullable().default(null),
    rate: z.number().min(0),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type CarTaxBaseRate = z.infer<typeof carTaxBaseRateSchema>;
