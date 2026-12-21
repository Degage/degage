import { type Infosession, InfosessionStatus, InfosessionType } from '@/domain/infosession.model';

export const infosession = (data: Partial<Infosession> = {}): Infosession => {
  return {
    id: data.id === undefined ? '660e8400-e29b-41d4-a716-446655440000' : data.id,
    pcId: data.pcId ?? null,
    type: data.type ?? InfosessionType.OWNER,
    typeDescription: data.typeDescription ?? null,
    status: data.status ?? InfosessionStatus.SCHEDULED,
    scheduledAt: data.scheduledAt ?? new Date('2027-01-12T19:00:00.000Z'),
    durationMinutes: data.durationMinutes ?? 90,
    maxParticipants: data.maxParticipants === undefined ? 25 : data.maxParticipants,
    comments: data.comments ?? null,
    host: data.host === undefined ? { id: 'host-1', name: 'Wim Host' } : data.host,
    district: data.district ?? null,
    isOnline: data.isOnline ?? false,
    meetingUrl: data.meetingUrl ?? null,
    street: data.street === undefined ? 'Sint-Widostraat' : data.street,
    houseNumber: data.houseNumber === undefined ? '11' : data.houseNumber,
    postalCode: data.postalCode === undefined ? '9000' : data.postalCode,
    city: data.city === undefined ? 'Gent' : data.city,
    countryCode: data.countryCode === undefined ? 'BE' : data.countryCode,
    latitude: data.latitude ?? null,
    longitude: data.longitude ?? null,
    cancelledAt: data.cancelledAt ?? null,
    cancellationReason: data.cancellationReason ?? null,
    attendanceCompletedAt: data.attendanceCompletedAt ?? null,
    reminderSentAt: data.reminderSentAt ?? null,
    enrolledCount: data.enrolledCount ?? 0,
    createdAt: data.createdAt ?? new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: data.updatedAt ?? new Date('2026-12-01T10:00:00.000Z'),
  };
};
