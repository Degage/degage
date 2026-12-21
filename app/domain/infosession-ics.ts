import { type Infosession, formatInfosessionAddress, infosessionEndsAt } from '@/domain/infosession.model';

const pad = (value: number): string => String(value).padStart(2, '0');

export const formatIcsUtc = (date: Date): string =>
  `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds(),
  )}Z`;

export const escapeIcsText = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// RFC 5545 lines are limited to 75 octets; continuation lines start with a space.
const foldLine = (line: string): string => {
  const chunks: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    chunks.push(rest.slice(0, 74));
    rest = rest.slice(74);
  }
  chunks.push(rest);
  return chunks.join('\r\n ');
};

export type InfosessionIcsInput = Pick<
  Infosession,
  'id' | 'scheduledAt' | 'durationMinutes' | 'isOnline' | 'meetingUrl' | 'street' | 'houseNumber' | 'postalCode' | 'city' | 'comments'
> & { title: string; url?: string | null; now?: Date };

export const buildInfosessionIcs = (input: InfosessionIcsInput): string => {
  const location = input.isOnline ? (input.meetingUrl ?? 'Online') : (formatInfosessionAddress(input) ?? '');
  const description = [input.comments, input.isOnline ? input.meetingUrl : null, input.url].filter(Boolean).join('\n\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Degage//Infosessions//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:infosession-${input.id}@degage.be`,
    `DTSTAMP:${formatIcsUtc(input.now ?? new Date())}`,
    `DTSTART:${formatIcsUtc(input.scheduledAt)}`,
    `DTEND:${formatIcsUtc(infosessionEndsAt(input))}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    location ? `LOCATION:${escapeIcsText(location)}` : null,
    description ? `DESCRIPTION:${escapeIcsText(description)}` : null,
    input.url ? `URL:${input.url}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter((line): line is string => line != null);
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
};
