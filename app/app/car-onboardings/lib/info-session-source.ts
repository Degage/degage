import { InfosessionEnrollmentStatus, type MyInfosessionEnrollment } from '@/domain/infosession-enrollment.model';
import { type InfosessionForEnrollee, type InfosessionListItem, InfosessionType, formatInfosessionAddress } from '@/domain/infosession.model';
import type { PlayInfosession } from '@/domain/play-infosession.model';

// One row shape for the info session step, whether sessions come from Degapp (Play) or from this app.
export type InfoSessionRow = PlayInfosession & { place?: string | null; meetingUrl?: string | null };

export type InfoSessionRows = {
  infosessions: InfoSessionRow[];
  chosenInfosession: InfoSessionRow | null;
};

const fromNative = (session: InfosessionListItem | InfosessionForEnrollee, typeLabel: string): InfoSessionRow => ({
  scheduledAt: new Date(session.scheduledAt),
  district: session.district?.name ?? '',
  type: typeLabel,
  enrolled: session.enrolledCount,
  maxRegistrations: session.maxParticipants,
  isFull: session.isFull,
  host: session.hostName ?? '',
  enrollId: session.id,
  enrollUrl: null,
  place: 'comments' in session ? formatInfosessionAddress(session) : null,
  meetingUrl: 'comments' in session ? session.meetingUrl : null,
});

const loadNative = async (typeLabel: string): Promise<InfoSessionRows | null> => {
  const [openResponse, mineResponse] = await Promise.all([
    fetch(`/api/infosessions/open?type=${InfosessionType.OWNER}`),
    fetch('/api/infosessions/me'),
  ]);
  if (!openResponse.ok || !mineResponse.ok) return null;
  const open = (await openResponse.json()) as InfosessionListItem[];
  const mine = (await mineResponse.json()) as MyInfosessionEnrollment[];
  const chosen = mine.find(
    (enrollment) =>
      enrollment.infosession.type === InfosessionType.OWNER &&
      (enrollment.status === InfosessionEnrollmentStatus.ENROLLED || enrollment.status === InfosessionEnrollmentStatus.PRESENT),
  );
  return {
    infosessions: open.map((session) => fromNative(session, typeLabel)),
    chosenInfosession: chosen ? fromNative(chosen.infosession, typeLabel) : null,
  };
};

const loadPlay = async (): Promise<InfoSessionRows | null> => {
  const response = await fetch('/api/play-infosessions');
  if (!response.ok) return null;
  return (await response.json()) as InfoSessionRows;
};

export const loadInfoSessionRows = (native: boolean, ownerTypeLabel: string): Promise<InfoSessionRows | null> =>
  native ? loadNative(ownerTypeLabel) : loadPlay();

export const enrollRequestBody = (native: boolean, row: InfoSessionRow) =>
  native ? { infosessionId: row.enrollId } : { infoSessionDate: row.scheduledAt, infoSessionPcId: row.enrollId };
