import { type Infosession, InfosessionType, formatInfosessionAddress } from '@/domain/infosession.model';
import { formatInfosessionLongDateTime } from '@/domain/infosession-time';

type EmailLocale = 'en' | 'nl' | 'fr';

const TYPE_LABELS: Record<EmailLocale, Record<InfosessionType, string>> = {
  en: {
    [InfosessionType.BORROWER]: 'for car and bike borrowers',
    [InfosessionType.OWNER]: 'for car owners',
    [InfosessionType.BICYCLE]: 'for bike sharing',
    [InfosessionType.OTHER]: 'infosession',
  },
  nl: {
    [InfosessionType.BORROWER]: 'voor leners van auto of fiets',
    [InfosessionType.OWNER]: 'voor auto-eigenaars',
    [InfosessionType.BICYCLE]: 'voor fietsdelen',
    [InfosessionType.OTHER]: 'infosessie',
  },
  fr: {
    [InfosessionType.BORROWER]: 'pour les emprunteurs de voiture ou de vélo',
    [InfosessionType.OWNER]: 'pour les propriétaires de voiture',
    [InfosessionType.BICYCLE]: 'pour le partage de vélos',
    [InfosessionType.OTHER]: "séance d'info",
  },
};

const ONLINE_LABEL: Record<EmailLocale, string> = { en: 'Online', nl: 'Online', fr: 'En ligne' };
const CAR_HINT: Record<EmailLocale, string> = {
  en:
    "We don't have your car's details yet. Please fill in your car profile before the session, " +
    'so we can tell you what sharing your car would bring in:',
  nl:
    'We hebben de gegevens van je wagen nog niet. Vul je autofiche in vóór de infosessie, ' +
    'dan kunnen we je vertellen wat het delen van je wagen oplevert:',
  fr:
    "Nous n'avons pas encore les données de votre voiture. Complétez la fiche de votre voiture avant la séance, " +
    'pour que nous puissions vous dire ce que le partage vous rapporterait :',
};

export const infosessionCarHintEmailHtml = (locale: string, url: string): string => {
  const safeUrl = escapeEmailHtml(url);
  const link = `<a href="${safeUrl}" style="color:#388E3C;text-decoration:underline;">${safeUrl}</a>`;
  return `<br><br>${escapeEmailHtml(CAR_HINT[toEmailLocale(locale)])} ${link}`;
};

const COMMENTS_LABEL: Record<EmailLocale, string> = { en: 'Practical info', nl: 'Praktische info', fr: 'Infos pratiques' };

const toEmailLocale = (locale: string): EmailLocale => (locale === 'nl' || locale === 'fr' ? locale : 'en');

export const escapeEmailHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const infosessionTypeEmailLabel = (session: Pick<Infosession, 'type' | 'typeDescription'>, locale: string): string => {
  if (session.type === InfosessionType.OTHER && session.typeDescription) return session.typeDescription;
  return TYPE_LABELS[toEmailLocale(locale)][session.type];
};

export const infosessionPlaceEmailHtml = (
  session: Pick<Infosession, 'isOnline' | 'meetingUrl' | 'street' | 'houseNumber' | 'postalCode' | 'city'>,
  locale: string,
): string => {
  const emailLocale = toEmailLocale(locale);
  if (session.isOnline) {
    if (!session.meetingUrl) return ONLINE_LABEL[emailLocale];
    const url = escapeEmailHtml(session.meetingUrl);
    return `${ONLINE_LABEL[emailLocale]}: <a href="${url}" style="color:#388E3C;text-decoration:underline;">${url}</a>`;
  }
  return escapeEmailHtml(formatInfosessionAddress(session) ?? '');
};

export const infosessionCommentsEmailHtml = (session: Pick<Infosession, 'comments'>, locale: string): string => {
  if (!session.comments) return '';
  const text = escapeEmailHtml(session.comments).replace(/\r?\n/g, '<br>');
  return `<br><br><strong>${COMMENTS_LABEL[toEmailLocale(locale)]}</strong><br>${text}`;
};

export const infosessionEmailVariables = (session: Infosession, locale: string): Record<string, string> => ({
  SESSION_DATE: formatInfosessionLongDateTime(session.scheduledAt, locale),
  SESSION_TYPE: escapeEmailHtml(infosessionTypeEmailLabel(session, locale)),
  SESSION_PLACE: infosessionPlaceEmailHtml(session, locale),
  SESSION_COMMENTS: infosessionCommentsEmailHtml(session, locale),
  SESSION_DISTRICT: escapeEmailHtml(session.district?.name ?? ''),
});
