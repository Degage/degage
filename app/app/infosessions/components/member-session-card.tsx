'use client';

import { CalendarPlus, ExternalLink, MapPin } from 'lucide-react';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { type InfosessionForEnrollee, type InfosessionListItem, formatInfosessionAddress } from '@/domain/infosession.model';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';

import { googleMapsUrl } from '../lib/infosession-client';
import { useInfosessionLabels } from '../lib/use-infosession-labels';

type MemberSessionCardProps = {
  session: InfosessionListItem | InfosessionForEnrollee;
  myStatus: InfosessionEnrollmentStatus | null;
  busy: boolean;
  onEnroll?: () => void;
  onUnenroll?: () => void;
  enrollLabel?: string;
  // Started and not over yet: lead with the way to join, no calendar or cancel.
  inProgress?: boolean;
};

const isDetailed = (session: InfosessionListItem | InfosessionForEnrollee): session is InfosessionForEnrollee => 'comments' in session;

export function MemberSessionCard({ session, myStatus, busy, onEnroll, onUnenroll, enrollLabel, inProgress = false }: MemberSessionCardProps) {
  const { t, typeLabel, dateTime, enrollmentStatusLabel } = useInfosessionLabels();
  const enrolled = myStatus === InfosessionEnrollmentStatus.ENROLLED;
  const detailed = isDetailed(session) ? session : null;
  const address = detailed ? formatInfosessionAddress(detailed) : null;
  const mapsUrl = detailed && !detailed.isOnline ? googleMapsUrl(detailed) : null;

  return (
    <article className="ui-panel flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-[var(--ui-ink-muted)]">{typeLabel(session)}</p>
        <h3 className="text-lg font-bold">{dateTime(session.scheduledAt)}</h3>
        <p className="text-sm">
          {session.district?.name ?? t('member.noDistrict')}
          {session.isOnline ? ` · ${t('online')}` : ''}
          {session.hostName ? ` · ${t('member.host', { name: session.hostName })}` : ''}
        </p>
        {detailed ? (
          <div className="mt-2 space-y-1 text-sm">
            {detailed.isOnline ? (
              detailed.meetingUrl && inProgress ? (
                <Button asChild size="sm" className="mt-1">
                  <a href={detailed.meetingUrl} target="_blank" rel="noopener noreferrer">
                    {t('member.joinNow')}
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              ) : detailed.meetingUrl ? (
                <a
                  href={detailed.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline"
                >
                  {t('member.joinOnline')}
                  <ExternalLink className="size-3.5" />
                </a>
              ) : (
                <p className="text-[var(--ui-ink-muted)]">{t('member.linkFollows')}</p>
              )
            ) : (
              <p className="inline-flex flex-wrap items-center gap-2 font-medium">
                {address}
                {mapsUrl ? (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-normal underline">
                    <MapPin className="size-3.5" />
                    {t('detail.openMap')}
                  </a>
                ) : null}
              </p>
            )}
            {detailed.comments ? <p className="whitespace-pre-line text-[var(--ui-ink-muted)]">{detailed.comments}</p> : null}
          </div>
        ) : (
          <p className="text-sm text-[var(--ui-ink-muted)]">
            {session.isFull
              ? t('member.full')
              : session.freePlaces == null
                ? t('member.placesUnlimited')
                : t('member.placesLeft', { count: session.freePlaces })}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {inProgress ? (
          <Badge>{t('member.inProgress')}</Badge>
        ) : myStatus && myStatus !== InfosessionEnrollmentStatus.CANCELLED ? (
          <Badge>{enrollmentStatusLabel(myStatus)}</Badge>
        ) : null}
        {enrolled && detailed && !inProgress ? (
          <Button asChild variant="outline" size="sm">
            <a href={`/api/infosessions/${session.id}/calendar.ics`}>
              <CalendarPlus className="size-4" />
              {t('actions.addToCalendar')}
            </a>
          </Button>
        ) : null}
        {enrolled && onUnenroll ? (
          <Button variant="outline" size="sm" onClick={onUnenroll} disabled={busy}>
            {t('actions.unenrollSelf')}
          </Button>
        ) : null}
        {!myStatus || myStatus === InfosessionEnrollmentStatus.CANCELLED ? (
          onEnroll ? (
            <Button size="sm" onClick={onEnroll} disabled={busy || session.isFull}>
              {enrollLabel ?? t('actions.enroll')}
            </Button>
          ) : null
        ) : null}
      </div>
    </article>
  );
}
