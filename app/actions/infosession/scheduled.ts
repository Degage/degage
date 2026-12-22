import {
  appBaseUrl,
  carOnboardingUrl,
  emailLocale,
  sendOwnerAbsentFollowUp,
  sendOwnerPresentNoCarFollowUp,
  sendReminders,
} from '@/actions/infosession/emails';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType } from '@/domain/infosession.model';
import { infosessionCarHintEmailHtml } from '@/domain/infosession-email';
import { logger } from '@/lib/logger';
import {
  dbEnrolleesForSession,
  dbEnrollmentFindDueForFollowUp,
  dbEnrollmentRecipients,
  dbEnrollmentSetSent,
} from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionFindDueForReminder, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionSetReminderSent } from '@/storage/infosession/infosession.write';

const HOUR = 60 * 60 * 1000;
export const REMINDER_LEAD_TIME_MS = 24 * HOUR;
// Someone who enrolled shortly before the reminder window just got the confirmation with the same details.
const RECENT_CONFIRMATION_MS = 12 * HOUR;

export const sendDueInfosessionReminders = async (now: Date = new Date()): Promise<{ sessions: number; sent: number }> => {
  const sessions = await dbInfosessionFindDueForReminder(now, new Date(now.getTime() + REMINDER_LEAD_TIME_MS));
  let sent = 0;
  for (const session of sessions) {
    try {
      const recipients = await dbEnrollmentRecipients({
        infosessionId: session.id!,
        status: InfosessionEnrollmentStatus.ENROLLED,
        reminderSentAt: null,
        OR: [{ confirmationSentAt: null }, { confirmationSentAt: { lt: new Date(now.getTime() - RECENT_CONFIRMATION_MS) } }],
      });
      const carInfoByUser = new Map<string, { hasCarInfo: boolean; onboardingId: string | null }>();
      if (session.type === InfosessionType.OWNER) {
        for (const enrollee of await dbEnrolleesForSession(session.id!, false)) {
          carInfoByUser.set(enrollee.user.id, {
            hasCarInfo: enrollee.carOnboarding?.hasCarInfo ?? false,
            onboardingId: enrollee.carOnboarding?.id ?? null,
          });
        }
      }
      sent += await sendReminders(session, recipients, now, (recipient) => {
        if (session.type !== InfosessionType.OWNER) return '';
        const info = carInfoByUser.get(recipient.userId);
        if (info?.hasCarInfo || !info?.onboardingId) return '';
        return infosessionCarHintEmailHtml(emailLocale(recipient.locale), carOnboardingUrl(info.onboardingId));
      });
      await dbInfosessionSetReminderSent(session.id!, now);
    } catch (error) {
      logger.exception(error, { phase: 'sendDueInfosessionReminders', infosessionId: session.id });
    }
  }
  return { sessions: sessions.length, sent };
};

export const sendDueInfosessionFollowUps = async (now: Date = new Date()): Promise<{ sent: number }> => {
  const candidates = await dbEnrollmentFindDueForFollowUp();
  let sent = 0;
  const sessions = new Map<string, Awaited<ReturnType<typeof dbInfosessionRead>>>();
  for (const candidate of candidates) {
    try {
      if (!sessions.has(candidate.infosessionId)) sessions.set(candidate.infosessionId, await dbInfosessionRead(candidate.infosessionId));
      const session = sessions.get(candidate.infosessionId)!;
      if (candidate.status === InfosessionEnrollmentStatus.ABSENT) {
        sent += await sendOwnerAbsentFollowUp(session, candidate, now);
      } else if (!candidate.hasCarInfo && candidate.carOnboardingId) {
        sent += await sendOwnerPresentNoCarFollowUp(session, candidate, carOnboardingUrl(candidate.carOnboardingId), now);
      } else if (!candidate.hasCarInfo) {
        sent += await sendOwnerPresentNoCarFollowUp(session, candidate, `${appBaseUrl()}/app/simulation`, now);
      } else {
        // Present with car details: nothing to follow up, only remember that it was handled.
        await dbEnrollmentSetSent([candidate.enrollmentId], 'followUpSentAt', now);
      }
    } catch (error) {
      logger.exception(error, { phase: 'sendDueInfosessionFollowUps', enrollmentId: candidate.enrollmentId });
    }
  }
  return { sent };
};

export const runInfosessionScheduledJobs = async (now: Date = new Date()) => {
  const reminders = await sendDueInfosessionReminders(now);
  const followUps = await sendDueInfosessionFollowUps(now);
  return { reminders, followUps };
};
