'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Car, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

import { NATIVE_INFOSESSIONS_FEATURE_FLAG } from '@/domain/feature-flag.model';
import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionType, hasEnded, isInProgress, isUpcoming } from '@/domain/infosession.model';
import { PublicPage } from '@/app/components/public/public-shell';
import { apiPost } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';
import { useFeatureFlag } from '@/app/lib/use-feature-flag';
import { cn } from '@/app/lib/utils';

import { MemberGuidelines } from './components/member-guidelines';
import { MemberSessionCard } from './components/member-session-card';
import { MemberSessionList } from './components/member-session-list';
import type { MemberListItem, MyInfosessionEnrollment } from './lib/infosession-client';
import { useIsInfosessionAdmin } from './lib/use-infosession-admin';
import { useInfosessionLabels } from './lib/use-infosession-labels';

type Audience = InfosessionType.BORROWER | InfosessionType.OWNER;

const AUDIENCES: { type: Audience; icon: typeof Car }[] = [
  { type: InfosessionType.BORROWER, icon: KeyRound },
  { type: InfosessionType.OWNER, icon: Car },
];

function AudienceToggle({ value, onChange }: { value: Audience; onChange: (value: Audience) => void }) {
  const { t } = useInfosessionLabels();
  return (
    <div role="radiogroup" aria-label={t('member.toggle.label')} className="grid gap-3 sm:grid-cols-2">
      {AUDIENCES.map(({ type, icon: Icon }) => {
        const selected = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(type)}
            className={cn(
              'flex items-start gap-4 rounded-[16px] border-2 p-5 text-left transition-colors',
              selected
                ? 'border-[var(--ui-primary)] bg-[var(--ui-select-bg)]'
                : 'border-[var(--ui-border)] bg-[var(--ui-surface,white)] hover:border-[var(--ui-primary)]/50',
            )}
          >
            <span
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-full',
                selected ? 'bg-[var(--ui-primary)] text-white' : 'bg-[var(--ui-band)] text-[var(--ui-ink)]',
              )}
              aria-hidden
            >
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block text-lg font-bold">{t(`member.toggle.${type}.title`)}</span>
              <span className="mt-1 block text-[15px] leading-relaxed text-[var(--ui-ink-muted)]">
                {t(`member.toggle.${type}.description`)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function MemberInfosessionsPage() {
  const { t, typeLabel, dateTime, enrollmentStatusLabel } = useInfosessionLabels();
  const flag = useFeatureFlag(NATIVE_INFOSESSIONS_FEATURE_FLAG);
  const isAdmin = useIsInfosessionAdmin();
  const [audience, setAudience] = useState<Audience | null>(null);
  const [open, setOpen] = useState<MemberListItem[] | null>(null);
  const [mine, setMine] = useState<MyInfosessionEnrollment[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const available = flag === 'enabled' || isAdmin;

  const load = useCallback(async () => {
    setError(false);
    try {
      const [openResponse, mineResponse] = await Promise.all([fetch('/api/infosessions/open'), fetch('/api/infosessions/me')]);
      if (!openResponse.ok || !mineResponse.ok) throw new Error();
      setOpen(await openResponse.json());
      setMine(await mineResponse.json());
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    if (available) void load();
  }, [available, load]);

  const errorMessages = useMemo(
    () => ({
      infosession_full: t('errors.full'),
      infosession_not_enrollable: t('errors.notEnrollable'),
      infosession_invalid_state: t('errors.invalidState'),
    }),
    [t],
  );

  const act = async (key: string, url: string, success: string) => {
    setBusy(key);
    try {
      const response = await apiPost(url);
      if (!response.ok) {
        toast.error(await parseApiErrorMessage(response, t('feedback.actionError'), errorMessages));
        return;
      }
      toast.success(success);
      await load();
    } finally {
      setBusy(null);
    }
  };

  const now = new Date();
  // A session stays under "my infosessions" until it has ended, so the address or meeting link is there while it runs.
  const activeMine = (mine ?? []).filter(
    (item) =>
      (item.status === InfosessionEnrollmentStatus.ENROLLED || item.status === InfosessionEnrollmentStatus.PRESENT) &&
      !hasEnded(item.infosession, now),
  );
  const upcomingMine = activeMine.filter((item) => isUpcoming(item.infosession, now));
  const history = (mine ?? []).filter((item) => !activeMine.includes(item));
  // Until the member picks, follow their upcoming owner enrollment, otherwise start with borrowers.
  const activeAudience: Audience =
    audience ??
    (upcomingMine.some((item) => item.infosession.type === InfosessionType.OWNER) ? InfosessionType.OWNER : InfosessionType.BORROWER);
  const audienceSessions = (open ?? []).filter((session) => session.type === activeAudience);
  const otherSessions = (open ?? []).filter((session) => session.type === InfosessionType.OTHER);
  const enrolledIn = (type: InfosessionType) => upcomingMine.some((item) => item.infosession.type === type);

  const sessionList = (sessions: MemberListItem[], showType = false) => (
    <MemberSessionList
      key={`${activeAudience}-${showType}`}
      sessions={sessions}
      busy={busy != null}
      showType={showType}
      enrollLabel={(session) => (enrolledIn(session.type) ? t('actions.switchTo') : undefined)}
      onEnroll={(session) => void act(`enroll-${session.id}`, `/api/infosessions/${session.id}/enroll`, t('feedback.enrolled'))}
    />
  );

  if (flag === 'loading') {
    return (
      <PublicPage>
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="size-8 animate-spin rounded-full border-4 border-[var(--public-brand)] border-t-transparent" />
        </div>
      </PublicPage>
    );
  }

  return (
    <PublicPage>
      <h1 className="ui-display text-[32px] leading-tight font-bold sm:text-[40px]">{t('member.title')}</h1>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-[var(--ui-ink-muted)]">{t('member.intro')}</p>

      {!available ? (
        <p className="mt-10 text-[var(--ui-ink-muted)]">{t('notAvailableYet')}</p>
      ) : error ? (
        <p className="text-destructive mt-10">{t('feedback.loadError')}</p>
      ) : (
        <div className="mt-10 space-y-10">
          {activeMine.length > 0 ? (
            <section className="space-y-4">
              <h2 className="ui-display text-[24px] font-bold">{t('member.mine')}</h2>
              {activeMine.map((item) => (
                <MemberSessionCard
                  key={item.id}
                  session={item.infosession}
                  myStatus={item.status}
                  busy={busy != null}
                  inProgress={isInProgress(item.infosession, now)}
                  onUnenroll={
                    isUpcoming(item.infosession, now)
                      ? () => void act(`unenroll-${item.id}`, `/api/infosessions/${item.infosession.id}/unenroll`, t('feedback.unenrolledSelf'))
                      : undefined
                  }
                />
              ))}
            </section>
          ) : null}

          <section className="space-y-6">
            <h2 className="ui-display text-[24px] font-bold">{t('member.toggle.label')}</h2>
            <AudienceToggle value={activeAudience} onChange={setAudience} />

            <div className="space-y-4">
              <h3 className="ui-display text-[20px] font-bold">{t(`member.sessionsFor.${activeAudience}`)}</h3>
              {enrolledIn(activeAudience) ? <p className="text-sm text-[var(--ui-ink-muted)]">{t('member.switchHint')}</p> : null}
              {open == null ? null : audienceSessions.length === 0 ? (
                <p className="text-[var(--ui-ink-muted)]">{t('member.noneOpen')}</p>
              ) : (
                sessionList(audienceSessions)
              )}
            </div>

            {otherSessions.length > 0 ? (
              <div className="space-y-4">
                <h3 className="ui-display text-[20px] font-bold">{t('member.otherSessions')}</h3>
                {sessionList(otherSessions, true)}
              </div>
            ) : null}

            <MemberGuidelines type={activeAudience} />
          </section>

          {history.length > 0 ? (
            <section className="space-y-3">
              <h2 className="ui-display text-[24px] font-bold">{t('member.history')}</h2>
              <ul className="divide-y rounded-xl border bg-[var(--ui-surface,white)]">
                {history.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                    <span>
                      <span className="font-medium">{dateTime(item.infosession.scheduledAt)}</span>
                      <span className="ml-2 text-[var(--ui-ink-muted)]">{typeLabel(item.infosession)}</span>
                    </span>
                    <span>{enrollmentStatusLabel(item.status)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </PublicPage>
  );
}
