'use client';

import { useState } from 'react';
import { Monitor } from 'lucide-react';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { cn } from '@/app/lib/utils';

import type { MemberListItem } from '../lib/infosession-client';
import { useInfosessionLabels } from '../lib/use-infosession-labels';

type MemberSessionListProps = {
  sessions: MemberListItem[];
  busy: boolean;
  showType?: boolean;
  enrollLabel: (session: MemberListItem) => string | undefined;
  onEnroll: (session: MemberListItem) => void;
};

const INITIAL_COUNT = 12;

const listClassName =
  'divide-y divide-[var(--ui-border)] overflow-hidden rounded-[16px] border border-[var(--ui-border)] bg-[var(--ui-surface,white)]';
// Phone: date and button on top, district and places below them. From sm: one line with four columns.
const rowClassName = cn(
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3',
  'sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_9rem_auto] sm:px-5',
);

// One compact row per session: a long list stays scannable, like the Degapp overview.
export function MemberSessionList({ sessions, busy, showType = false, enrollLabel, onEnroll }: MemberSessionListProps) {
  const { t, typeLabel, dateTime } = useInfosessionLabels();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? sessions : sessions.slice(0, INITIAL_COUNT);
  const hidden = sessions.length - visible.length;

  return (
    <div className="space-y-4">
      <ul className={listClassName}>
        {visible.map((session) => {
          const enrolled = session.myEnrollmentStatus === InfosessionEnrollmentStatus.ENROLLED;
          const places = session.isFull
            ? t('member.full')
            : session.freePlaces == null
              ? t('member.placesUnlimited')
              : t('member.placesLeft', { count: session.freePlaces });

          return (
            <li key={session.id} className={cn(rowClassName, enrolled && 'bg-[var(--ui-select-bg)]')}>
              <div className="min-w-0">
                <p className="font-bold whitespace-nowrap">{dateTime(session.scheduledAt)}</p>
                {showType ? <p className="truncate text-sm text-[var(--ui-ink-muted)]">{typeLabel(session)}</p> : null}
              </div>

              <div className="row-start-2 min-w-0 text-sm sm:row-start-auto">
                <p className="flex items-center gap-1.5 truncate font-medium">
                  {session.isOnline ? <Monitor className="size-3.5 shrink-0 text-[var(--ui-ink-muted)]" aria-hidden /> : null}
                  <span className="truncate">
                    {session.district?.name ?? t('member.noDistrict')}
                    {session.isOnline ? ` · ${t('online')}` : ''}
                  </span>
                </p>
                {session.hostName ? <p className="truncate text-[var(--ui-ink-muted)]">{session.hostName}</p> : null}
              </div>

              <p
                className={cn(
                  'col-start-2 row-start-2 self-start text-right text-sm sm:col-start-auto sm:row-start-auto sm:self-center sm:text-left',
                  session.isFull ? 'font-medium text-[var(--ui-danger-ink)]' : 'text-[var(--ui-ink-muted)]',
                )}
              >
                {places}
              </p>

              <div className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
                {enrolled ? (
                  <Badge>{t('enrollmentStatuses.enrolled')}</Badge>
                ) : (
                  <Button size="sm" onClick={() => onEnroll(session)} disabled={busy || session.isFull}>
                    {enrollLabel(session) ?? t('actions.enroll')}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {hidden > 0 ? (
        <Button variant="outline" className="w-full sm:w-auto" onClick={() => setShowAll(true)}>
          {t('member.showMore', { count: hidden })}
        </Button>
      ) : null}
    </div>
  );
}
