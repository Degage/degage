import { type Infosession, InfosessionStatus, InfosessionType } from '@/domain/infosession.model';
import type { InfosessionInputParsed } from '@/domain/infosession.model';
import { Prisma } from '@/storage/client/client';

export const infosessionInclude = {
  host: { select: { id: true, name: true } },
  district: { select: { id: true, name: true } },
  _count: { select: { enrollments: { where: { status: { not: 'cancelled' } } } } },
} satisfies Prisma.InfosessionInclude;

export type InfosessionWithRelations = Prisma.InfosessionGetPayload<{ include: typeof infosessionInclude }>;

export const dbInfosessionToDomain = (db: InfosessionWithRelations): Infosession => ({
  id: db.id,
  pcId: db.pcId,
  type: db.type as InfosessionType,
  typeDescription: db.typeDescription,
  status: db.status as InfosessionStatus,
  scheduledAt: db.scheduledAt,
  durationMinutes: db.durationMinutes,
  maxParticipants: db.maxParticipants,
  comments: db.comments,
  host: db.host ? { id: db.host.id, name: db.host.name } : null,
  district: db.district ? { id: db.district.id, name: db.district.name } : null,
  isOnline: db.isOnline,
  meetingUrl: db.meetingUrl,
  street: db.street,
  houseNumber: db.houseNumber,
  postalCode: db.postalCode,
  city: db.city,
  countryCode: db.countryCode,
  latitude: db.latitude,
  longitude: db.longitude,
  cancelledAt: db.cancelledAt,
  cancellationReason: db.cancellationReason,
  attendanceCompletedAt: db.attendanceCompletedAt,
  reminderSentAt: db.reminderSentAt,
  enrolledCount: db._count.enrollments,
  createdAt: db.createdAt,
  updatedAt: db.updatedAt,
});

const addressData = (input: InfosessionInputParsed) => {
  if (input.isOnline) {
    return { street: null, houseNumber: null, postalCode: null, city: null, countryCode: null, latitude: null, longitude: null };
  }
  return {
    street: input.street,
    houseNumber: input.houseNumber,
    postalCode: input.postalCode,
    city: input.city,
    countryCode: input.countryCode ?? 'BE',
    latitude: input.latitude,
    longitude: input.longitude,
  };
};

export const infosessionInputToDbCreate = (input: InfosessionInputParsed, createdById: string): Prisma.InfosessionCreateInput => ({
  type: input.type,
  typeDescription: input.typeDescription,
  scheduledAt: input.scheduledAt,
  durationMinutes: input.durationMinutes,
  maxParticipants: input.maxParticipants,
  comments: input.comments,
  host: input.hostId ? { connect: { id: input.hostId } } : undefined,
  district: input.districtId ? { connect: { id: input.districtId } } : undefined,
  isOnline: input.isOnline,
  meetingUrl: input.isOnline ? input.meetingUrl : null,
  ...addressData(input),
  createdBy: { connect: { id: createdById } },
});

export const infosessionInputToDbUpdate = (input: InfosessionInputParsed): Prisma.InfosessionUpdateInput => ({
  type: input.type,
  typeDescription: input.typeDescription,
  scheduledAt: input.scheduledAt,
  durationMinutes: input.durationMinutes,
  maxParticipants: input.maxParticipants,
  comments: input.comments,
  host: input.hostId ? { connect: { id: input.hostId } } : { disconnect: true },
  district: input.districtId ? { connect: { id: input.districtId } } : { disconnect: true },
  isOnline: input.isOnline,
  meetingUrl: input.isOnline ? input.meetingUrl : null,
  ...addressData(input),
});
