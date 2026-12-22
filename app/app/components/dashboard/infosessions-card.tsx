'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { InfosessionEnrollmentStatus, type MyInfosessionEnrollment } from '@/domain/infosession-enrollment.model';
import { hasEnded, isInProgress } from '@/domain/infosession.model';
import { InlineCopy } from '@/app/components/inline-copy';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';

type InfosessionsCardProps = {
  className: string;
  titleClassName: string;
  bodyClassName: string;
};

// Shows the member's next infosession when they have one, otherwise invites them to pick one.
export function InfosessionsCard({ className, titleClassName, bodyClassName }: InfosessionsCardProps) {
  const t = useTranslations('dashboard.cards.infosessions');
  const { typeLabel, dateTime } = useInfosessionLabels();
  const [next, setNext] = useState<MyInfosessionEnrollment | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const response = await fetch('/api/infosessions/me');
      if (!response.ok || cancelled) return;
      const mine: MyInfosessionEnrollment[] = await response.json();
      const now = new Date();
      const upcoming = mine
        .filter(
          (item) =>
            (item.status === InfosessionEnrollmentStatus.ENROLLED || item.status === InfosessionEnrollmentStatus.PRESENT) &&
            !hasEnded(item.infosession, now),
        )
        .sort((a, b) => new Date(a.infosession.scheduledAt).getTime() - new Date(b.infosession.scheduledAt).getTime());
      if (!cancelled) setNext(upcoming[0] ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <article className={className}>
      <h3 className={titleClassName}>{t('title')}</h3>
      {next ? (
        <div className={bodyClassName}>
          <p>{isInProgress(next.infosession, new Date()) ? t('inProgress') : t('enrolled')}</p>
          <p className="mt-2 font-bold text-[var(--ui-ink)]">{dateTime(next.infosession.scheduledAt)}</p>
          <p className="text-[15px]">{typeLabel(next.infosession)}</p>
        </div>
      ) : (
        <p className={bodyClassName}>
          <InlineCopy>{t('description')}</InlineCopy>
        </p>
      )}
      <Link href="/app/infosessions" className="ui-ghost mt-6 self-start text-base">
        {next ? t('ctaEnrolled') : t('cta')}
      </Link>
    </article>
  );
}
