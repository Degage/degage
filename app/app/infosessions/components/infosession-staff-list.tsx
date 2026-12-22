'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Monitor, Plus, Users } from 'lucide-react';

import { InfosessionWhen } from '@/domain/infosession.filter';
import { type Infosession, InfosessionStatus, InfosessionType, needsAttendance } from '@/domain/infosession.model';
import type { Page } from '@/domain/page.model';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Skeleton } from '@/app/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/app/components/ui/tabs';

import { cn } from '@/app/lib/utils';

import { useInfosessionLabels } from '../lib/use-infosession-labels';

type Tab = 'upcoming' | 'past' | 'needsAttendance';

const listClassName =
  'divide-y divide-[var(--ui-border)] overflow-hidden rounded-[16px] border border-[var(--ui-border)] bg-[var(--ui-surface,white)]';
const registrationsClassName =
  'col-start-2 row-start-2 self-start text-right text-sm sm:col-start-auto sm:row-start-auto sm:self-center sm:text-left';
// Every row opens the session. Phone: date and status on top, place and registrations below.
const rowClassName = cn(
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-[var(--ui-band)]',
  'focus-visible:bg-[var(--ui-band)] focus-visible:outline-none sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_10rem_auto] sm:px-5',
);
const ALL = 'all';
const PAGE_SIZE = 25;

type InfosessionStaffListProps = {
  basePath: string;
  showHost: boolean;
  headerSlot?: React.ReactNode;
};

export function InfosessionStatusBadge({ session }: { session: Pick<Infosession, 'status' | 'scheduledAt'> }) {
  const { t, statusLabel } = useInfosessionLabels();
  if (needsAttendance(session, new Date())) return <Badge variant="destructive">{t('statuses.needsAttendance')}</Badge>;
  const variant =
    session.status === InfosessionStatus.CANCELLED ? 'outline' : session.status === InfosessionStatus.COMPLETED ? 'secondary' : 'default';
  return <Badge variant={variant}>{statusLabel(session.status)}</Badge>;
}

export function InfosessionStaffList({ basePath, showHost, headerSlot }: InfosessionStaffListProps) {
  const { t, typeLabel, dateTime, registrations } = useInfosessionLabels();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [type, setType] = useState<string>(ALL);
  const [page, setPage] = useState(0);
  const [state, setState] = useState<{ data: Page<Infosession> | null; error: boolean; loading: boolean }>({
    data: null,
    error: false,
    loading: true,
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: false }));
    const params = new URLSearchParams({ skip: String(page * PAGE_SIZE), take: String(PAGE_SIZE) });
    if (tab === 'needsAttendance') {
      params.set('needsAttendance', 'true');
      params.set('when', InfosessionWhen.PAST);
    } else {
      params.set('when', tab === 'upcoming' ? InfosessionWhen.UPCOMING : InfosessionWhen.PAST);
    }
    if (type !== ALL) params.set('type', type);
    try {
      const response = await fetch(`/api/infosessions?${params.toString()}`);
      if (!response.ok) throw new Error();
      setState({ data: await response.json(), error: false, loading: false });
    } catch {
      setState({ data: null, error: true, loading: false });
    }
  }, [page, tab, type]);

  useEffect(() => {
    void load();
  }, [load]);

  const total = state.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as Tab);
            setPage(0);
          }}
        >
          <TabsList>
            <TabsTrigger value="upcoming">{t('list.tabs.upcoming')}</TabsTrigger>
            <TabsTrigger value="past">{t('list.tabs.past')}</TabsTrigger>
            <TabsTrigger value="needsAttendance">{t('list.tabs.needsAttendance')}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={type}
            onValueChange={(value) => {
              setType(value);
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[220px]" aria-label={t('fields.type')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('list.allTypes')}</SelectItem>
              {Object.values(InfosessionType).map((value) => (
                <SelectItem key={value} value={value}>
                  {typeLabel({ type: value })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {headerSlot}
          <Button asChild size="sm">
            <Link href={`${basePath}/new`}>
              <Plus className="size-4" />
              {t('actions.new')}
            </Link>
          </Button>
        </div>
      </div>

      {state.error ? (
        <div className="py-10 text-center">
          <p className="text-destructive font-medium">{t('feedback.loadError')}</p>
          <Button variant="link" onClick={() => void load()}>
            {t('actions.tryAgain')}
          </Button>
        </div>
      ) : state.loading && !state.data ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </div>
      ) : (state.data?.records.length ?? 0) === 0 ? (
        <p className="text-muted-foreground py-10 text-center">{t('list.empty')}</p>
      ) : (
        <ul className={listClassName}>
          {state.data!.records.map((session) => (
            <li key={session.id}>
              <Link href={`${basePath}/${session.id}`} className={rowClassName}>
                <div className="min-w-0">
                  <p className="font-bold whitespace-nowrap">{dateTime(session.scheduledAt)}</p>
                  <p className="truncate text-sm text-[var(--ui-ink-muted)]">{typeLabel(session)}</p>
                </div>
                <div className="row-start-2 min-w-0 text-sm sm:row-start-auto">
                  <p className="flex items-center gap-1.5 truncate font-medium">
                    {session.isOnline ? <Monitor className="size-3.5 shrink-0 text-[var(--ui-ink-muted)]" aria-hidden /> : null}
                    <span className="truncate">{session.district?.name ?? t('member.noDistrict')}</span>
                  </p>
                  <p className="truncate text-[var(--ui-ink-muted)]">
                    {session.isOnline ? t('online') : [session.street, session.houseNumber, session.city].filter(Boolean).join(' ')}
                    {showHost && session.host?.name ? ` · ${session.host.name}` : ''}
                  </p>
                </div>
                <p className={registrationsClassName}>
                  <Users className="mr-1 inline size-3.5 align-[-2px] text-[var(--ui-ink-muted)] sm:hidden" aria-hidden />
                  <span className="sr-only text-[var(--ui-ink-muted)] sm:not-sr-only">{t('fields.registrations')}: </span>
                  <span className="font-medium tabular-nums">{registrations(session)}</span>
                </p>
                <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 sm:col-start-auto sm:row-start-auto">
                  <InfosessionStatusBadge session={session} />
                  <ChevronRight className="size-4 shrink-0 text-[var(--ui-ink-muted)]" aria-hidden />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 ? (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>
            {t('list.previous')}
          </Button>
          <span>
            {page + 1} / {pageCount}
          </span>
          <Button variant="outline" size="sm" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => value + 1)}>
            {t('list.next')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
