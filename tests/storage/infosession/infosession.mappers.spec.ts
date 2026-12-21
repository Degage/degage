import { describe, expect, it } from 'vitest';

import { InfosessionType, infosessionInputSchema } from '@/domain/infosession.model';
import { dbInfosessionToDomain, infosessionInputToDbCreate, infosessionInputToDbUpdate } from '@/storage/infosession/infosession.mappers';

const dbRow = {
  id: '660e8400-e29b-41d4-a716-446655440000',
  pcId: 1359,
  type: 'owner',
  typeDescription: null,
  status: 'scheduled',
  scheduledAt: new Date('2027-01-12T19:00:00.000Z'),
  durationMinutes: 90,
  maxParticipants: 25,
  comments: null,
  hostId: 'host-1',
  host: { id: 'host-1', name: 'Wim' },
  districtId: null,
  district: null,
  isOnline: false,
  meetingUrl: null,
  street: 'Sint-Widostraat',
  houseNumber: '11',
  postalCode: '9000',
  city: 'Gent',
  countryCode: 'BE',
  latitude: 51.05,
  longitude: 3.72,
  cancelledAt: null,
  cancellationReason: null,
  attendanceCompletedAt: null,
  attendanceCompletedById: null,
  reminderSentAt: null,
  createdById: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  _count: { enrollments: 10 },
};

describe('infosession mappers', () => {
  it('maps a row with the enrolled count', () => {
    const domain = dbInfosessionToDomain(dbRow as never);
    expect(domain.enrolledCount).toBe(10);
    expect(domain.host).toEqual({ id: 'host-1', name: 'Wim' });
    expect(domain.pcId).toBe(1359);
  });

  it('clears the address and keeps the link for an online session', () => {
    const input = infosessionInputSchema.parse({
      type: InfosessionType.BORROWER,
      scheduledAt: '2027-01-12T19:00:00.000Z',
      isOnline: true,
      meetingUrl: 'https://meet.google.com/abc',
      street: 'Ignored',
      hostId: 'host-1',
    });
    const create = infosessionInputToDbCreate(input, 'creator-1');
    expect(create.street).toBeNull();
    expect(create.meetingUrl).toBe('https://meet.google.com/abc');
    expect(create.host).toEqual({ connect: { id: 'host-1' } });
    expect(create.createdBy).toEqual({ connect: { id: 'creator-1' } });
  });

  it('drops the meeting link on location and disconnects an emptied district', () => {
    const input = infosessionInputSchema.parse({
      type: InfosessionType.OWNER,
      scheduledAt: '2027-01-12T19:00:00.000Z',
      meetingUrl: 'https://meet.google.com/abc',
      street: 'Sint-Widostraat',
      houseNumber: '11',
      postalCode: '9000',
      city: 'Gent',
    });
    const update = infosessionInputToDbUpdate(input);
    expect(update.meetingUrl).toBeNull();
    expect(update.district).toEqual({ disconnect: true });
    expect(update.countryCode).toBe('BE');
  });
});
