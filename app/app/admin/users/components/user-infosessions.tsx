'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import type { MyInfosessionEnrollment } from '@/domain/infosession-enrollment.model';
import { Badge } from '@/app/components/ui/badge';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';

// Replaces the legacy "infosessie gevolgd / geregistreerd" user tabs: the full history per type.
export function UserInfosessions({ userId }: { userId: string }) {
  const { t, typeLabel, dateTime, enrollmentStatusLabel } = useInfosessionLabels();
  const [rows, setRows] = useState<MyInfosessionEnrollment[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}/infosessions`);
      if (cancelled) return;
      if (!response.ok) setError(true);
      else setRows(await response.json());
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <section className="space-y-3 px-4 pb-8 md:px-6">
      <h2 className="text-lg font-semibold">{t('userHistory.title')}</h2>
      {error ? <p className="text-destructive text-sm">{t('feedback.loadError')}</p> : null}
      {rows && rows.length === 0 ? <p className="text-muted-foreground text-sm">{t('userHistory.empty')}</p> : null}
      {rows && rows.length > 0 ? (
        <ul className="divide-y rounded-xl border text-sm">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span>
                <Link href={`/app/admin/infosessions/${row.infosession.id}`} className="font-medium underline-offset-4 hover:underline">
                  {dateTime(row.infosession.scheduledAt)}
                </Link>
                <span className="text-muted-foreground ml-2">{typeLabel(row.infosession)}</span>
              </span>
              <Badge variant={row.status === 'present' ? 'default' : row.status === 'absent' ? 'destructive' : 'secondary'}>
                {enrollmentStatusLabel(row.status)}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-muted-foreground text-xs">{t('userHistory.hint')}</p>
    </section>
  );
}
