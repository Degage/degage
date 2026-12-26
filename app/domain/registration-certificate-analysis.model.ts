import * as z from 'zod';

import { calendarDateSchema } from '@/domain/calendar-date';

export const registrationCertificateSideSchema = z.enum(['front', 'back']);

export type RegistrationCertificateSide = z.infer<typeof registrationCertificateSideSchema>;

export const registrationCertificateAnalysisSchema = z
  .object({
    isRegistrationDocument: z.boolean(),
    side: registrationCertificateSideSchema.nullable(),
    vin: z.string().nullable(),
    plate: z.string().nullable(),
    /** A date the model could not return as a calendar date is left open for the owner, instead of failing the upload. */
    firstRegisteredAt: calendarDateSchema.nullable().catch(null),
    ownerName: z.string().nullable(),
    ownerStreet: z.string().nullable(),
    ownerZip: z.number().int().nullable(),
    ownerCity: z.string().nullable(),
  })
  .strict();

export type RegistrationCertificateAnalysis = z.infer<typeof registrationCertificateAnalysisSchema>;
