import { describe, expect, it } from 'vitest';

import { buildInfosessionIcs, escapeIcsText, formatIcsUtc } from '@/domain/infosession-ics';
import { infosession } from '../builders/infosession.builder';

describe('infosession calendar file', () => {
  it('formats UTC timestamps', () => {
    expect(formatIcsUtc(new Date('2027-01-12T19:05:09.000Z'))).toBe('20270112T190509Z');
  });

  it('escapes text values', () => {
    expect(escapeIcsText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('builds one event with start, end and location', () => {
    const ics = buildInfosessionIcs({
      ...infosession(),
      title: 'Dégage infosessie',
      url: 'https://app.example/app/infosessions',
      now: new Date('2026-12-20T10:00:00.000Z'),
    });
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART:20270112T190000Z');
    expect(ics).toContain('DTEND:20270112T203000Z');
    expect(ics).toContain('LOCATION:Sint-Widostraat 11\\, 9000 Gent');
    expect(ics.endsWith('\r\n')).toBe(true);
  });

  it('uses the meeting link as location online', () => {
    const ics = buildInfosessionIcs({ ...infosession({ isOnline: true, meetingUrl: 'https://meet.google.com/abc' }), title: 'Online' });
    expect(ics).toContain('LOCATION:https://meet.google.com/abc');
  });
});
