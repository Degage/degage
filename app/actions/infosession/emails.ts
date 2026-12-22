import { sendEmailByCode } from '@/actions/email-template/send';
import { getSupportReplyToEmail } from '@/actions/utils';
import { TemplatesEnum } from '@/domain/email-template.model';
import type { Infosession } from '@/domain/infosession.model';
import { infosessionEmailVariables } from '@/domain/infosession-email';
import { type UILocale, defaultUILocale, uiLocales } from '@/i18n/locales';
import { logger } from '@/lib/logger';
import { type EnrollmentMailRecipient, dbEnrollmentSetSent } from '@/storage/infosession/infosession-enrollment.storage';

export const appBaseUrl = (): string => (process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export const memberInfosessionsUrl = (): string => `${appBaseUrl()}/app/infosessions`;
export const volunteerInfosessionsUrl = (): string => `${appBaseUrl()}/app/volunteer/infosessions`;
export const infosessionCalendarUrl = (sessionId: string): string => `${appBaseUrl()}/api/infosessions/${sessionId}/calendar.ics`;
export const carOnboardingUrl = (onboardingId: string): string => `${appBaseUrl()}/app/car-onboardings/${onboardingId}`;

export const emailLocale = (raw: string | null | undefined): UILocale =>
  uiLocales.includes(raw as UILocale) ? (raw as UILocale) : defaultUILocale;

type MailRecipient = Pick<EnrollmentMailRecipient, 'email' | 'locale'>;

const send = async (
  recipient: MailRecipient,
  code: TemplatesEnum,
  variables: Record<string, string>,
  context: Record<string, unknown>,
): Promise<boolean> => {
  if (recipient.email.trim() === '') return false;
  try {
    await sendEmailByCode({
      to: recipient.email,
      code,
      locale: emailLocale(recipient.locale),
      variables,
      replyTo: getSupportReplyToEmail(),
      throwOnError: true,
    });
    return true;
  } catch (error) {
    logger.exception(error, { phase: 'infosessionEmail', code, ...context });
    return false;
  }
};

const sessionVariables = (session: Infosession, recipient: MailRecipient, buttonUrl: string): Record<string, string> => ({
  ...infosessionEmailVariables(session, emailLocale(recipient.locale)),
  CALENDAR_URL: infosessionCalendarUrl(session.id!),
  BUTTON_URL: buttonUrl,
});

// Sends one templated mail per enrollment and stamps the matching `…SentAt` column for the ones that went out.
const sendToEnrollments = async (
  session: Infosession,
  recipients: EnrollmentMailRecipient[],
  code: TemplatesEnum,
  stampField: 'confirmationSentAt' | 'reminderSentAt' | 'followUpSentAt' | null,
  buttonUrl: (recipient: EnrollmentMailRecipient) => string,
  now: Date,
  extraVariables: Record<string, string> = {},
): Promise<number> => {
  const sentIds: string[] = [];
  for (const recipient of recipients) {
    const ok = await send(
      recipient,
      code,
      { ...sessionVariables(session, recipient, buttonUrl(recipient)), ...extraVariables },
      {
        infosessionId: session.id,
        enrollmentId: recipient.enrollmentId,
      },
    );
    if (ok) sentIds.push(recipient.enrollmentId);
  }
  if (stampField) await dbEnrollmentSetSent(sentIds, stampField, now);
  return sentIds.length;
};

export const sendEnrollmentConfirmations = (session: Infosession, recipients: EnrollmentMailRecipient[], now: Date) =>
  sendToEnrollments(
    session,
    recipients,
    TemplatesEnum.InfosessionEnrollmentConfirmationEmail,
    'confirmationSentAt',
    () => memberInfosessionsUrl(),
    now,
  );

// The reminder carries an extra block per person (car details still missing for owner sessions).
export const sendReminders = async (
  session: Infosession,
  recipients: EnrollmentMailRecipient[],
  now: Date,
  ownerCarHint: (r: EnrollmentMailRecipient) => string,
): Promise<number> => {
  let sent = 0;
  for (const recipient of recipients) {
    sent += await sendToEnrollments(
      session,
      [recipient],
      TemplatesEnum.InfosessionReminderEmail,
      'reminderSentAt',
      () => memberInfosessionsUrl(),
      now,
      {
        CAR_HINT: ownerCarHint(recipient),
      },
    );
  }
  return sent;
};

export const sendSessionChanged = (session: Infosession, recipients: EnrollmentMailRecipient[], now: Date) =>
  sendToEnrollments(session, recipients, TemplatesEnum.InfosessionChangedEmail, null, () => memberInfosessionsUrl(), now);

export const sendSessionCancelled = (session: Infosession, recipients: EnrollmentMailRecipient[], now: Date) =>
  sendToEnrollments(session, recipients, TemplatesEnum.InfosessionCancelledEmail, null, () => memberInfosessionsUrl(), now);

export const sendOwnerAbsentFollowUp = (session: Infosession, recipient: EnrollmentMailRecipient, now: Date) =>
  sendToEnrollments(session, [recipient], TemplatesEnum.InfosessionOwnerAbsentEmail, 'followUpSentAt', () => memberInfosessionsUrl(), now);

export const sendOwnerPresentNoCarFollowUp = (session: Infosession, recipient: EnrollmentMailRecipient, carUrl: string, now: Date) =>
  sendToEnrollments(session, [recipient], TemplatesEnum.InfosessionOwnerPresentNoCarEmail, 'followUpSentAt', () => carUrl, now);

export const sendMigrationNotice = (session: Infosession, recipient: EnrollmentMailRecipient, now: Date) =>
  sendToEnrollments(
    session,
    [recipient],
    TemplatesEnum.InfosessionMigrationNoticeEmail,
    'confirmationSentAt',
    () => memberInfosessionsUrl(),
    now,
  );

export const sendHostMigrationNotice = async (recipient: MailRecipient & { upcomingCount: number; userId: string }): Promise<boolean> =>
  send(
    recipient,
    TemplatesEnum.InfosessionHostMigrationNoticeEmail,
    { BUTTON_URL: volunteerInfosessionsUrl(), UPCOMING_COUNT: String(recipient.upcomingCount) },
    { hostId: recipient.userId },
  );
