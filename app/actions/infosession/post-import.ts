import { type InfosessionActor } from '@/actions/infosession/actor';
import { syncCarOnboardingsWithEnrollment } from '@/actions/infosession/car-onboarding-sync';
import { sendHostMigrationNotice, sendMigrationNotice } from '@/actions/infosession/emails';
import { InfosessionForbiddenError } from '@/actions/infosession/infosession.errors';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionStatus } from '@/domain/infosession.model';
import { logger } from '@/lib/logger';
import { dbCarOnboardingInfoSessionLinksWithPcId } from '@/storage/car-onboarding/car-onboarding.info-session';
import { dbEnrollmentFindForUser, dbEnrollmentRead, dbEnrollmentRecipients } from '@/storage/infosession/infosession-enrollment.storage';
import { dbInfosessionFindIdByPcId, dbInfosessionRead } from '@/storage/infosession/infosession.read';
import { dbInfosessionHostsWithUpcomingSessions } from '@/storage/infosession/infosession-user-lookup';

export type InfosessionPostImportReport = {
  dryRun: boolean;
  onboardings: { linked: number; withoutSession: number; withoutEnrollment: number };
  enrolleeNotices: { due: number; sent: number; failed: number };
  hostNotices: { due: number; sent: number; failed: number };
};

// Runs once after the legacy import (and again safely): links car onboardings to their imported enrollment and tells
// enrollees and hosts that infosessions moved. Every step skips what was already done.
export const runInfosessionPostImport = async (
  actor: InfosessionActor | null,
  // Host notices have no per-host stamp, so a re-run only sends them when asked again.
  options: { dryRun: boolean; includeHostNotices: boolean; now?: Date },
): Promise<InfosessionPostImportReport> => {
  if (actor && !actor.isAdmin) throw new InfosessionForbiddenError();
  const now = options.now ?? new Date();
  const report: InfosessionPostImportReport = {
    dryRun: options.dryRun,
    onboardings: { linked: 0, withoutSession: 0, withoutEnrollment: 0 },
    enrolleeNotices: { due: 0, sent: 0, failed: 0 },
    hostNotices: { due: 0, sent: 0, failed: 0 },
  };

  for (const link of await dbCarOnboardingInfoSessionLinksWithPcId()) {
    const pcId = Number(link.infoSessionPcId);
    const sessionId = Number.isInteger(pcId) && pcId > 0 ? await dbInfosessionFindIdByPcId(pcId) : null;
    if (!sessionId) {
      report.onboardings.withoutSession += 1;
      continue;
    }
    const enrollment = link.ownerId ? await dbEnrollmentFindForUser(sessionId, link.ownerId) : null;
    if (!enrollment || !link.ownerId) {
      report.onboardings.withoutEnrollment += 1;
      continue;
    }
    report.onboardings.linked += 1;
    if (options.dryRun) continue;
    await syncCarOnboardingsWithEnrollment({
      userId: link.ownerId,
      enrollmentId: enrollment.id,
      enrollmentStatus: enrollment.status,
      session: await dbInfosessionRead(sessionId),
    });
  }

  const dueNotices = await dbEnrollmentRecipients({
    status: InfosessionEnrollmentStatus.ENROLLED,
    confirmationSentAt: null,
    infosession: { status: InfosessionStatus.SCHEDULED, scheduledAt: { gte: now } },
  });
  report.enrolleeNotices.due = dueNotices.length;
  if (!options.dryRun) {
    const sessions = new Map<string, Awaited<ReturnType<typeof dbInfosessionRead>>>();
    for (const recipient of dueNotices) {
      try {
        const row = await dbEnrollmentRead(recipient.enrollmentId);
        if (!sessions.has(row.infosessionId)) sessions.set(row.infosessionId, await dbInfosessionRead(row.infosessionId));
        const sent = await sendMigrationNotice(sessions.get(row.infosessionId)!, recipient, now);
        if (sent > 0) report.enrolleeNotices.sent += 1;
        else report.enrolleeNotices.failed += 1;
      } catch (error) {
        report.enrolleeNotices.failed += 1;
        logger.exception(error, { phase: 'infosessionPostImport', enrollmentId: recipient.enrollmentId });
      }
    }
  }

  const hosts = options.includeHostNotices ? await dbInfosessionHostsWithUpcomingSessions(now) : [];
  report.hostNotices.due = hosts.length;
  if (!options.dryRun) {
    for (const host of hosts) {
      const sent = await sendHostMigrationNotice(host);
      if (sent) report.hostNotices.sent += 1;
      else report.hostNotices.failed += 1;
    }
  }

  return report;
};
