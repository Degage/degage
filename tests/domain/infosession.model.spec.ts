import { describe, expect, it } from 'vitest';

import {
  InfosessionStatus,
  InfosessionType,
  canEditInfosession,
  creatableInfosessionTypes,
  formatInfosessionAddress,
  freePlaces,
  hasEnded,
  hasMaterialChange,
  infosessionInputSchema,
  infosessionsOverlap,
  isAttendanceOpen,
  isEnrollable,
  isInProgress,
  needsAttendance,
  toInfosessionForEnrollee,
  toInfosessionListItem,
} from '@/domain/infosession.model';
import { infosession } from '../builders/infosession.builder';

const now = new Date('2027-01-10T12:00:00.000Z');
const future = new Date('2027-01-12T19:00:00.000Z');
const past = new Date('2027-01-05T19:00:00.000Z');

const validInput = {
  type: InfosessionType.OWNER,
  scheduledAt: future.toISOString(),
  street: 'Sint-Widostraat',
  houseNumber: '11',
  postalCode: '9000',
  city: 'Gent',
};

describe('infosessionInputSchema', () => {
  it('accepts a session on location and defaults the duration', () => {
    const parsed = infosessionInputSchema.parse(validInput);
    expect(parsed.durationMinutes).toBe(90);
    expect(parsed.scheduledAt).toEqual(future);
  });

  it('requires the address for a session on location', () => {
    const result = infosessionInputSchema.safeParse({ ...validInput, street: '', city: null });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(expect.arrayContaining(['street', 'city']));
  });

  it('does not require an address online, and checks the meeting link', () => {
    expect(infosessionInputSchema.safeParse({ type: InfosessionType.BORROWER, scheduledAt: future, isOnline: true }).success).toBe(true);
    expect(
      infosessionInputSchema.safeParse({ type: InfosessionType.BORROWER, scheduledAt: future, isOnline: true, meetingUrl: 'not a url' })
        .success,
    ).toBe(false);
  });

  it('requires a description for type other', () => {
    expect(infosessionInputSchema.safeParse({ ...validInput, type: InfosessionType.OTHER }).success).toBe(false);
    expect(infosessionInputSchema.safeParse({ ...validInput, type: InfosessionType.OTHER, typeDescription: 'Fietsen' }).success).toBe(true);
  });

  it('refuses the legacy bicycle type', () => {
    expect(infosessionInputSchema.safeParse({ ...validInput, type: InfosessionType.BICYCLE }).success).toBe(false);
  });
});

describe('infosession rules', () => {
  it('is enrollable only when scheduled, upcoming, not legacy-only and not full', () => {
    expect(isEnrollable(infosession({ scheduledAt: future, enrolledCount: 3 }), now)).toBe(true);
    expect(isEnrollable(infosession({ scheduledAt: past }), now)).toBe(false);
    expect(isEnrollable(infosession({ scheduledAt: future, status: InfosessionStatus.CANCELLED }), now)).toBe(false);
    expect(isEnrollable(infosession({ scheduledAt: future, type: InfosessionType.BICYCLE }), now)).toBe(false);
    expect(isEnrollable(infosession({ scheduledAt: future, maxParticipants: 2, enrolledCount: 2 }), now)).toBe(false);
    expect(isEnrollable(infosession({ scheduledAt: future, maxParticipants: null, enrolledCount: 200 }), now)).toBe(true);
  });

  it('computes free places, unlimited as null', () => {
    expect(freePlaces(10, 4)).toBe(6);
    expect(freePlaces(3, 5)).toBe(0);
    expect(freePlaces(null, 5)).toBeNull();
  });

  it('lets hosts edit only upcoming scheduled sessions, admins anything but cancelled', () => {
    expect(canEditInfosession(infosession({ scheduledAt: future }), now, false)).toBe(true);
    expect(canEditInfosession(infosession({ scheduledAt: past }), now, false)).toBe(false);
    expect(canEditInfosession(infosession({ scheduledAt: past, status: InfosessionStatus.COMPLETED }), now, true)).toBe(true);
    expect(canEditInfosession(infosession({ status: InfosessionStatus.CANCELLED }), now, true)).toBe(false);
  });

  it('opens attendance once the session started', () => {
    expect(isAttendanceOpen(infosession({ scheduledAt: future }), now, true)).toBe(false);
    expect(isAttendanceOpen(infosession({ scheduledAt: past }), now, false)).toBe(true);
    expect(isAttendanceOpen(infosession({ scheduledAt: past, status: InfosessionStatus.COMPLETED }), now, false)).toBe(false);
    expect(isAttendanceOpen(infosession({ scheduledAt: past, status: InfosessionStatus.COMPLETED }), now, true)).toBe(true);
  });

  it('flags past scheduled sessions as needing attendance', () => {
    expect(needsAttendance(infosession({ scheduledAt: past }), now)).toBe(true);
    expect(needsAttendance(infosession({ scheduledAt: past, status: InfosessionStatus.COMPLETED }), now)).toBe(false);
    expect(needsAttendance(infosession({ scheduledAt: future }), now)).toBe(false);
  });

  it('lets only admins create type other', () => {
    expect(creatableInfosessionTypes(false)).toEqual([InfosessionType.BORROWER, InfosessionType.OWNER]);
    expect(creatableInfosessionTypes(true)).toContain(InfosessionType.OTHER);
    expect(creatableInfosessionTypes(true)).not.toContain(InfosessionType.BICYCLE);
  });

  it('detects overlapping sessions', () => {
    const a = infosession({ scheduledAt: new Date('2027-01-12T19:00:00Z'), durationMinutes: 90 });
    expect(infosessionsOverlap(a, infosession({ scheduledAt: new Date('2027-01-12T20:00:00Z') }))).toBe(true);
    expect(infosessionsOverlap(a, infosession({ scheduledAt: new Date('2027-01-12T20:30:00Z') }))).toBe(false);
  });

  it('treats time and place as material changes, not the comments', () => {
    const before = infosession();
    expect(hasMaterialChange(before, { ...before, comments: 'Bel aan' })).toBe(false);
    expect(hasMaterialChange(before, { ...before, scheduledAt: new Date('2027-01-13T19:00:00Z') })).toBe(true);
    expect(hasMaterialChange(before, { ...before, city: 'Mechelen' })).toBe(true);
  });
});

describe('member views', () => {
  it('hides the address and meeting link from the list item', () => {
    const item = toInfosessionListItem(infosession({ maxParticipants: 10, enrolledCount: 10, meetingUrl: 'https://meet.google.com/x' }));
    expect(item).not.toHaveProperty('street');
    expect(item).not.toHaveProperty('meetingUrl');
    expect(item.isFull).toBe(true);
    expect(item.hostName).toBe('Wim Host');
  });

  it('adds the address for enrolled people', () => {
    const view = toInfosessionForEnrollee(infosession());
    expect(formatInfosessionAddress(view)).toBe('Sint-Widostraat 11, 9000 Gent');
  });
});

describe('running sessions', () => {
  // Starts 19:00 UTC, 90 minutes: over at 20:30.
  const session = infosession({ scheduledAt: new Date('2027-01-12T19:00:00.000Z'), durationMinutes: 90 });

  it('is in progress from the start until the planned end', () => {
    expect(isInProgress(session, new Date('2027-01-12T18:59:00.000Z'))).toBe(false);
    expect(isInProgress(session, new Date('2027-01-12T19:05:00.000Z'))).toBe(true);
    expect(isInProgress(session, new Date('2027-01-12T20:29:00.000Z'))).toBe(true);
    expect(isInProgress(session, new Date('2027-01-12T20:30:00.000Z'))).toBe(false);
  });

  it('has ended once the duration has passed, also for JSON dates', () => {
    expect(hasEnded(session, new Date('2027-01-12T19:05:00.000Z'))).toBe(false);
    expect(hasEnded({ scheduledAt: '2027-01-12T19:00:00.000Z', durationMinutes: 90 }, new Date('2027-01-12T20:31:00.000Z'))).toBe(true);
  });
});
