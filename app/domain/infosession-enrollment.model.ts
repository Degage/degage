import * as z from 'zod';

import { InfosessionType, infosessionForEnrolleeSchema } from '@/domain/infosession.model';

export const INFOSESSION_STAFF_NOTE_MAX_LENGTH = 2000;

export enum InfosessionEnrollmentStatus {
  ENROLLED = 'enrolled',
  CANCELLED = 'cancelled',
  PRESENT = 'present',
  ABSENT = 'absent',
}

export enum InfosessionEnrollmentSource {
  SELF = 'self',
  HOST = 'host',
  ADMIN = 'admin',
  IMPORT = 'import',
}

export const ACTIVE_ENROLLMENT_STATUSES: readonly InfosessionEnrollmentStatus[] = [
  InfosessionEnrollmentStatus.ENROLLED,
  InfosessionEnrollmentStatus.PRESENT,
  InfosessionEnrollmentStatus.ABSENT,
];

export const isActiveEnrollmentStatus = (status: InfosessionEnrollmentStatus): boolean => ACTIVE_ENROLLMENT_STATUSES.includes(status);

export const infosessionEnrolleeSchema = z.object({
  id: z.uuid(),
  infosessionId: z.uuid(),
  user: z.object({ id: z.string().min(1), name: z.string(), email: z.string() }),
  status: z.enum(InfosessionEnrollmentStatus),
  source: z.enum(InfosessionEnrollmentSource),
  staffNote: z.string().nullable(),
  enrolledAt: z.coerce.date(),
  cancelledAt: z.coerce.date().nullable(),
  attendanceMarkedAt: z.coerce.date().nullable(),
  followUpSentAt: z.coerce.date().nullable(),
  postalCode: z.string().nullable(),
  carOnboarding: z
    .object({
      id: z.uuid(),
      hasCarInfo: z.boolean(),
      simulationId: z.uuid().nullable(),
    })
    .nullable(),
});

export type InfosessionEnrollee = z.infer<typeof infosessionEnrolleeSchema>;

export const infosessionEnrollmentUpdateSchema = z
  .object({
    status: z.enum([InfosessionEnrollmentStatus.ENROLLED, InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT]).optional(),
    staffNote: z
      .string()
      .trim()
      .max(INFOSESSION_STAFF_NOTE_MAX_LENGTH)
      .nullable()
      .transform((value) => (value == null || value === '' ? null : value))
      .optional(),
  })
  .strict();

export type InfosessionEnrollmentUpdate = z.output<typeof infosessionEnrollmentUpdateSchema>;

export const infosessionAddEnrolleeSchema = z
  .object({
    userId: z.string().min(1),
    status: z
      .enum([InfosessionEnrollmentStatus.ENROLLED, InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT])
      .default(InfosessionEnrollmentStatus.ENROLLED),
    overrideCapacity: z.boolean().default(false),
  })
  .strict();

export type InfosessionAddEnrollee = z.output<typeof infosessionAddEnrolleeSchema>;

export const myInfosessionEnrollmentSchema = z.object({
  id: z.uuid(),
  status: z.enum(InfosessionEnrollmentStatus),
  enrolledAt: z.coerce.date(),
  infosession: infosessionForEnrolleeSchema,
});

export type MyInfosessionEnrollment = z.infer<typeof myInfosessionEnrollmentSchema>;

export const hasFollowedInfosession = (
  enrollments: ReadonlyArray<{ status: InfosessionEnrollmentStatus; infosession: { type: InfosessionType } }>,
  type: InfosessionType,
): boolean => {
  return enrollments.some((enrollment) => enrollment.status === InfosessionEnrollmentStatus.PRESENT && enrollment.infosession.type === type);
};

export const remainingEnrolledCount = (enrollees: ReadonlyArray<Pick<InfosessionEnrollee, 'status'>>): number => {
  return enrollees.filter((enrollee) => enrollee.status === InfosessionEnrollmentStatus.ENROLLED).length;
};
