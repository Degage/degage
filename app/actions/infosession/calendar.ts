import { type InfosessionActor } from '@/actions/infosession/actor';
import { memberInfosessionsUrl } from '@/actions/infosession/emails';
import { InfosessionForbiddenError } from '@/actions/infosession/infosession.errors';
import { readInfosessionForActor } from '@/actions/infosession/manage';
import { buildInfosessionIcs } from '@/domain/infosession-ics';
import { infosessionTypeEmailLabel } from '@/domain/infosession-email';

const TITLE_PREFIX: Record<string, string> = { en: 'Dégage infosession', nl: 'Dégage infosessie', fr: "Séance d'info Dégage" };

// Only people who see the address (enrolled members, the host, admins) get a calendar file.
export const buildInfosessionCalendar = async (actor: InfosessionActor, id: string, locale: string): Promise<string> => {
  const view = await readInfosessionForActor(actor, id);
  if (!('comments' in view)) throw new InfosessionForbiddenError();
  return buildInfosessionIcs({
    id: view.id!,
    scheduledAt: new Date(view.scheduledAt),
    durationMinutes: view.durationMinutes,
    isOnline: view.isOnline,
    meetingUrl: view.meetingUrl,
    street: view.street,
    houseNumber: view.houseNumber,
    postalCode: view.postalCode,
    city: view.city,
    comments: view.comments,
    title: `${TITLE_PREFIX[locale] ?? TITLE_PREFIX.en} – ${infosessionTypeEmailLabel(view, locale)}`,
    url: memberInfosessionsUrl(),
  });
};
