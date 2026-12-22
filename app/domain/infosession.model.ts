import * as z from 'zod';

import { idNameSchema, userReferenceSchema } from '@/domain/id-name.model';

export const INFOSESSION_TIME_ZONE = 'Europe/Brussels';
export const INFOSESSION_DEFAULT_DURATION_MINUTES = 90;
export const INFOSESSION_TYPE_DESCRIPTION_MAX_LENGTH = 100;
export const INFOSESSION_COMMENTS_MAX_LENGTH = 4096;
export const INFOSESSION_CANCELLATION_REASON_MAX_LENGTH = 1000;

export enum InfosessionType {
  BORROWER = 'borrower',
  OWNER = 'owner',
  BICYCLE = 'bicycle',
  OTHER = 'other',
}

export enum InfosessionStatus {
  SCHEDULED = 'scheduled',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

export const infosessionTypeValues = Object.values(InfosessionType) as [InfosessionType, ...InfosessionType[]];
export const infosessionStatusValues = Object.values(InfosessionStatus) as [InfosessionStatus, ...InfosessionStatus[]];

// Legacy-only type: imported history, never creatable or listed for enrollment.
export const LEGACY_ONLY_INFOSESSION_TYPES: readonly InfosessionType[] = [InfosessionType.BICYCLE];

const nullableTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .default(null)
    .transform((value) => (value == null || value === '' ? null : value));

export const infosessionAddressSchema = z.object({
  street: nullableTrimmed(200),
  houseNumber: nullableTrimmed(20),
  postalCode: nullableTrimmed(12),
  city: nullableTrimmed(100),
  countryCode: nullableTrimmed(2),
  latitude: z.number().min(-90).max(90).nullable().default(null),
  longitude: z.number().min(-180).max(180).nullable().default(null),
});

export type InfosessionAddress = z.infer<typeof infosessionAddressSchema>;

export const infosessionSchema = z
  .object({
    id: z.uuid().nullable(),
    pcId: z.number().int().positive().nullable().default(null),
    type: z.enum(InfosessionType),
    typeDescription: z.string().max(INFOSESSION_TYPE_DESCRIPTION_MAX_LENGTH).nullable().default(null),
    status: z.enum(InfosessionStatus).default(InfosessionStatus.SCHEDULED),
    scheduledAt: z.coerce.date(),
    durationMinutes: z.number().int().min(15).max(600).default(INFOSESSION_DEFAULT_DURATION_MINUTES),
    maxParticipants: z.number().int().positive().nullable().default(null),
    comments: z.string().max(INFOSESSION_COMMENTS_MAX_LENGTH).nullable().default(null),
    host: userReferenceSchema.nullable().default(null),
    district: idNameSchema.nullable().default(null),
    isOnline: z.boolean().default(false),
    meetingUrl: z.url().nullable().default(null),
    street: z.string().nullable().default(null),
    houseNumber: z.string().nullable().default(null),
    postalCode: z.string().nullable().default(null),
    city: z.string().nullable().default(null),
    countryCode: z.string().nullable().default(null),
    latitude: z.number().nullable().default(null),
    longitude: z.number().nullable().default(null),
    cancelledAt: z.coerce.date().nullable().default(null),
    cancellationReason: z.string().nullable().default(null),
    attendanceCompletedAt: z.coerce.date().nullable().default(null),
    reminderSentAt: z.coerce.date().nullable().default(null),
    enrolledCount: z.number().int().min(0).default(0),
    createdAt: z.coerce.date().nullable().default(null),
    updatedAt: z.coerce.date().nullable().default(null),
  })
  .strict();

export type Infosession = z.infer<typeof infosessionSchema>;

export const infosessionInputSchema = z
  .object({
    type: z.enum(InfosessionType).refine((type) => !LEGACY_ONLY_INFOSESSION_TYPES.includes(type), { message: 'type_not_creatable' }),
    typeDescription: nullableTrimmed(INFOSESSION_TYPE_DESCRIPTION_MAX_LENGTH),
    scheduledAt: z.coerce.date(),
    durationMinutes: z.coerce.number().int().min(15).max(600).default(INFOSESSION_DEFAULT_DURATION_MINUTES),
    maxParticipants: z.coerce.number().int().positive().nullable().default(null),
    comments: nullableTrimmed(INFOSESSION_COMMENTS_MAX_LENGTH),
    hostId: z.string().min(1).nullable().default(null),
    districtId: z.uuid().nullable().default(null),
    isOnline: z.boolean().default(false),
    meetingUrl: z
      .string()
      .trim()
      .nullable()
      .default(null)
      .transform((value) => (value == null || value === '' ? null : value))
      .pipe(z.url().nullable()),
  })
  .extend(infosessionAddressSchema.shape)
  .superRefine((input, ctx) => {
    if (input.type === InfosessionType.OTHER && input.typeDescription == null) {
      ctx.addIssue({ code: 'custom', path: ['typeDescription'], message: 'type_description_required' });
    }
    if (!input.isOnline) {
      for (const field of ['street', 'houseNumber', 'postalCode', 'city'] as const) {
        if (input[field] == null) {
          ctx.addIssue({ code: 'custom', path: [field], message: 'address_required' });
        }
      }
    }
  });

export type InfosessionInput = z.input<typeof infosessionInputSchema>;
export type InfosessionInputParsed = z.output<typeof infosessionInputSchema>;

export const infosessionCancelInputSchema = z.object({
  reason: nullableTrimmed(INFOSESSION_CANCELLATION_REASON_MAX_LENGTH),
});

export type InfosessionCancelInput = z.output<typeof infosessionCancelInputSchema>;

export const infosessionListItemSchema = z.object({
  id: z.uuid(),
  type: z.enum(InfosessionType),
  typeDescription: z.string().nullable(),
  status: z.enum(InfosessionStatus),
  scheduledAt: z.coerce.date(),
  durationMinutes: z.number().int(),
  district: idNameSchema.nullable(),
  hostName: z.string().nullable(),
  isOnline: z.boolean(),
  maxParticipants: z.number().int().nullable(),
  enrolledCount: z.number().int(),
  freePlaces: z.number().int().nullable(),
  isFull: z.boolean(),
});

export type InfosessionListItem = z.infer<typeof infosessionListItemSchema>;

export const infosessionForEnrolleeSchema = infosessionListItemSchema.extend({
  comments: z.string().nullable(),
  meetingUrl: z.string().nullable(),
  street: z.string().nullable(),
  houseNumber: z.string().nullable(),
  postalCode: z.string().nullable(),
  city: z.string().nullable(),
  countryCode: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});

export type InfosessionForEnrollee = z.infer<typeof infosessionForEnrolleeSchema>;

export const freePlaces = (maxParticipants: number | null, enrolledCount: number): number | null => {
  if (maxParticipants == null) return null;
  return Math.max(0, maxParticipants - enrolledCount);
};

export const isFull = (maxParticipants: number | null, enrolledCount: number): boolean => {
  return maxParticipants != null && enrolledCount >= maxParticipants;
};

// Rules also run in the browser on JSON, where dates arrive as ISO strings.
type DateLike = Date | string;
const timeOf = (value: DateLike): number => new Date(value).getTime();

export const isUpcoming = (session: { scheduledAt: DateLike }, now: Date): boolean => {
  return timeOf(session.scheduledAt) > now.getTime();
};

export const isEnrollable = (
  session: Pick<Infosession, 'status' | 'type' | 'maxParticipants' | 'enrolledCount'> & { scheduledAt: DateLike },
  now: Date,
): boolean => {
  return (
    session.status === InfosessionStatus.SCHEDULED &&
    isUpcoming(session, now) &&
    !LEGACY_ONLY_INFOSESSION_TYPES.includes(session.type) &&
    !isFull(session.maxParticipants, session.enrolledCount)
  );
};

export const canEditInfosession = (session: Pick<Infosession, 'status'> & { scheduledAt: DateLike }, now: Date, isAdmin: boolean): boolean => {
  if (session.status === InfosessionStatus.CANCELLED) return false;
  if (isAdmin) return true;
  return session.status === InfosessionStatus.SCHEDULED && isUpcoming(session, now);
};

export const isAttendanceOpen = (session: Pick<Infosession, 'status'> & { scheduledAt: DateLike }, now: Date, isAdmin: boolean): boolean => {
  if (session.status === InfosessionStatus.CANCELLED) return false;
  if (isUpcoming(session, now)) return false;
  return isAdmin || session.status === InfosessionStatus.SCHEDULED;
};

export const needsAttendance = (session: Pick<Infosession, 'status'> & { scheduledAt: DateLike }, now: Date): boolean => {
  return session.status === InfosessionStatus.SCHEDULED && !isUpcoming(session, now);
};

export const creatableInfosessionTypes = (isAdmin: boolean): InfosessionType[] => {
  return isAdmin ? [InfosessionType.BORROWER, InfosessionType.OWNER, InfosessionType.OTHER] : [InfosessionType.BORROWER, InfosessionType.OWNER];
};

export const infosessionEndsAt = (session: { scheduledAt: DateLike; durationMinutes: number }): Date => {
  return new Date(timeOf(session.scheduledAt) + session.durationMinutes * 60_000);
};

export const hasEnded = (session: { scheduledAt: DateLike; durationMinutes: number }, now: Date): boolean => {
  return infosessionEndsAt(session).getTime() <= now.getTime();
};

// Started but not yet over: members still need the address or meeting link.
export const isInProgress = (session: { scheduledAt: DateLike; durationMinutes: number }, now: Date): boolean => {
  return !isUpcoming(session, now) && !hasEnded(session, now);
};

export const infosessionsOverlap = (
  a: Pick<Infosession, 'scheduledAt' | 'durationMinutes'>,
  b: Pick<Infosession, 'scheduledAt' | 'durationMinutes'>,
): boolean => {
  return timeOf(a.scheduledAt) < infosessionEndsAt(b).getTime() && timeOf(b.scheduledAt) < infosessionEndsAt(a).getTime();
};

const MATERIAL_FIELDS = [
  'scheduledAt',
  'durationMinutes',
  'isOnline',
  'meetingUrl',
  'street',
  'houseNumber',
  'postalCode',
  'city',
  'countryCode',
] as const satisfies readonly (keyof Infosession)[];

// A material change is one an enrollee has to be told about (when or where the session takes place).
export const hasMaterialChange = (before: Infosession, after: Infosession): boolean => {
  return MATERIAL_FIELDS.some((field) => {
    const a = before[field];
    const b = after[field];
    if (field === 'scheduledAt') return timeOf(a as DateLike) !== timeOf(b as DateLike);
    return (a ?? null) !== (b ?? null);
  });
};

export const toInfosessionListItem = (session: Infosession): InfosessionListItem => ({
  id: session.id!,
  type: session.type,
  typeDescription: session.typeDescription,
  status: session.status,
  scheduledAt: session.scheduledAt,
  durationMinutes: session.durationMinutes,
  district: session.district,
  hostName: session.host?.name ?? null,
  isOnline: session.isOnline,
  maxParticipants: session.maxParticipants,
  enrolledCount: session.enrolledCount,
  freePlaces: freePlaces(session.maxParticipants, session.enrolledCount),
  isFull: isFull(session.maxParticipants, session.enrolledCount),
});

export const toInfosessionForEnrollee = (session: Infosession): InfosessionForEnrollee => ({
  ...toInfosessionListItem(session),
  comments: session.comments,
  meetingUrl: session.meetingUrl,
  street: session.street,
  houseNumber: session.houseNumber,
  postalCode: session.postalCode,
  city: session.city,
  countryCode: session.countryCode,
  latitude: session.latitude,
  longitude: session.longitude,
});

export const formatInfosessionAddress = (
  session: Pick<Infosession, 'isOnline' | 'street' | 'houseNumber' | 'postalCode' | 'city'>,
): string | null => {
  if (session.isOnline) return null;
  const line1 = [session.street, session.houseNumber].filter(Boolean).join(' ');
  const line2 = [session.postalCode, session.city].filter(Boolean).join(' ');
  const full = [line1, line2].filter((part) => part !== '').join(', ');
  return full === '' ? null : full;
};
