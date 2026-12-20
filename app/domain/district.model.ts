import * as z from 'zod';

import { idNameSchema, userReferenceSchema } from '@/domain/id-name.model';

export const DISTRICT_NAME_MAX_LENGTH = 200;
export const DISTRICT_DESCRIPTION_MAX_LENGTH = 4096;

export const districtSchema = z
  .object({
    id: z.uuid().nullable(),
    pcId: z.number().int().positive().nullable().default(null),
    name: z.string().trim().min(1).max(DISTRICT_NAME_MAX_LENGTH),
    description: z.string().max(DISTRICT_DESCRIPTION_MAX_LENGTH).nullable().default(null),
    email: z.email().nullable().default(null),
    hub: idNameSchema.nullable().default(null),
    antenna: userReferenceSchema.nullable().default(null),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type District = z.infer<typeof districtSchema>;
