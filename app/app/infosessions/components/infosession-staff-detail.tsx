'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarPlus, ExternalLink, MapPin, Pencil, StickyNote, Trash2, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { InfosessionStatus, canEditInfosession, formatInfosessionAddress, isAttendanceOpen, isUpcoming } from '@/domain/infosession.model';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Skeleton } from '@/app/components/ui/skeleton';
import { Textarea } from '@/app/components/ui/textarea';
import { apiDelete, apiPatch, apiPost } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';
import { cn } from '@/app/lib/utils';

import { type InfosessionEnrollee, type StaffInfosession, googleMapsUrl } from '../lib/infosession-client';
import { useInfosessionLabels } from '../lib/use-infosession-labels';
import { InfosessionStatusBadge } from './infosession-staff-list';
import { UserLookupField, type UserOption } from './user-lookup-field';

type InfosessionStaffDetailProps = {
  id: string;
  basePath: string;
  isAdmin: boolean;
  // In the admin area enrollees link to the car onboarding and simulation admin pages.
  adminLinks: boolean;
};

function useErrorMessages() {
  const { t } = useInfosessionLabels();
  return {
    infosession_full: t('errors.full'),
    infosession_already_enrolled: t('errors.alreadyEnrolled'),
    infosession_invalid_state: t('errors.invalidState'),
    infosession_has_enrollments: t('errors.hasEnrollments'),
    infosession_attendance_incomplete: t('errors.attendanceIncomplete'),
    infosession_forbidden: t('errors.forbidden'),
  };
}

export function InfosessionStaffDetail({ id, basePath, isAdmin, adminLinks }: InfosessionStaffDetailProps) {
  const router = useRouter();
  const { t, typeLabel, dateTime, registrations, enrollmentStatusLabel } = useInfosessionLabels();
  const errorMessages = useErrorMessages();
  const [session, setSession] = useState<StaffInfosession | null>(null);
  const [enrollees, setEnrollees] = useState<InfosessionEnrollee[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'cancel' | 'delete' | 'complete' | 'add' | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [noteFor, setNoteFor] = useState<InfosessionEnrollee | null>(null);
  const [noteText, setNoteText] = useState('');
  const [addUser, setAddUser] = useState<UserOption | null>(null);
  const [addStatus, setAddStatus] = useState<InfosessionEnrollmentStatus>(InfosessionEnrollmentStatus.ENROLLED);
  const [overrideCapacity, setOverrideCapacity] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const [sessionResponse, enrolleesResponse] = await Promise.all([
        fetch(`/api/infosessions/${id}`),
        fetch(`/api/infosessions/${id}/enrollments`),
      ]);
      if (!sessionResponse.ok || !enrolleesResponse.ok) throw new Error();
      const view = await sessionResponse.json();
      if (!view.canManage) throw new Error();
      setSession(view);
      setEnrollees(await enrolleesResponse.json());
    } catch {
      setLoadError(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (key: string, request: () => Promise<Response>, success: string, after?: () => void) => {
    setBusy(key);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await parseApiErrorMessage(response, t('feedback.actionError'), errorMessages));
        return false;
      }
      toast.success(success);
      after?.();
      await load();
      return true;
    } catch {
      toast.error(t('feedback.actionError'));
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (loadError) {
    return (
      <div className="py-16 text-center">
        <p className="text-destructive font-medium">{t('feedback.loadError')}</p>
        <Button variant="link" onClick={() => void load()}>
          {t('actions.tryAgain')}
        </Button>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const now = new Date();
  const attendanceOpen = isAttendanceOpen(session, now, isAdmin);
  const editable = canEditInfosession(session, now, isAdmin);
  const upcoming = isUpcoming(session, now);
  const canAdd = session.status !== InfosessionStatus.CANCELLED && (isAdmin || session.status === InfosessionStatus.SCHEDULED);
  const remaining = enrollees.filter((enrollee) => enrollee.status === InfosessionEnrollmentStatus.ENROLLED).length;
  const address = formatInfosessionAddress(session);
  const mapsUrl = session.isOnline ? null : googleMapsUrl(session);

  const setAttendance = (enrollee: InfosessionEnrollee, status: InfosessionEnrollmentStatus) =>
    run(
      `attendance-${enrollee.id}`,
      () => apiPatch(`/api/infosessions/${id}/enrollments/${enrollee.id}`, { status }),
      t('feedback.attendanceSaved'),
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-sm">{typeLabel(session)}</p>
          <h1 className="text-2xl font-bold sm:text-3xl">{dateTime(session.scheduledAt)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <InfosessionStatusBadge session={session} />
            {session.pcId != null ? <Badge variant="outline">{t('detail.legacyId', { id: session.pcId })}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`${basePath}/${id}/edit`}>
                <Pencil className="size-4" />
                {t('actions.edit')}
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <a href={`/api/infosessions/${id}/calendar.ics`}>
              <CalendarPlus className="size-4" />
              {t('actions.addToCalendar')}
            </a>
          </Button>
          {session.status === InfosessionStatus.SCHEDULED ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('cancel')}>
              <X className="size-4" />
              {t('actions.cancelSession')}
            </Button>
          ) : null}
          {enrollees.length === 0 ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('delete')}>
              <Trash2 className="size-4" />
              {t('actions.delete')}
            </Button>
          ) : null}
        </div>
      </div>

      {session.status === InfosessionStatus.CANCELLED ? (
        <div className="rounded-xl border border-dashed p-4 text-sm">
          <p className="font-medium">{t('detail.cancelled')}</p>
          {session.cancellationReason ? <p className="text-muted-foreground mt-1">{session.cancellationReason}</p> : null}
        </div>
      ) : null}

      <dl className="grid gap-x-8 gap-y-3 rounded-xl border p-4 sm:grid-cols-2 sm:p-6">
        <div>
          <dt className="text-muted-foreground text-sm">{t('fields.host')}</dt>
          <dd className="font-medium">{session.host?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">{t('fields.district')}</dt>
          <dd className="font-medium">{session.district?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">{t('fields.registrations')}</dt>
          <dd className="font-medium">{registrations(session)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">{t('fields.durationMinutes')}</dt>
          <dd className="font-medium">{t('detail.minutes', { count: session.durationMinutes })}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground text-sm">{t('fields.place')}</dt>
          <dd className="font-medium">
            {session.isOnline ? (
              session.meetingUrl ? (
                <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                  {t('online')}: {session.meetingUrl}
                  <ExternalLink className="size-3.5" />
                </a>
              ) : (
                <span>
                  {t('online')} <span className="text-destructive text-sm">({t('detail.noMeetingUrl')})</span>
                </span>
              )
            ) : (
              <span className="inline-flex flex-wrap items-center gap-2">
                {address ?? '—'}
                {mapsUrl ? (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline">
                    <MapPin className="size-3.5" />
                    {t('detail.openMap')}
                  </a>
                ) : null}
              </span>
            )}
          </dd>
        </div>
        {session.comments ? (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground text-sm">{t('fields.comments')}</dt>
            <dd className="whitespace-pre-line">{session.comments}</dd>
          </div>
        ) : null}
      </dl>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{t('detail.enrollees', { count: enrollees.length })}</h2>
          <div className="flex flex-wrap gap-2">
            {canAdd ? (
              <Button variant="outline" size="sm" onClick={() => setDialog('add')}>
                <UserPlus className="size-4" />
                {t('actions.addUser')}
              </Button>
            ) : null}
            {session.status === InfosessionStatus.SCHEDULED && !upcoming ? (
              <Button size="sm" onClick={() => setDialog('complete')} disabled={busy != null}>
                {t('actions.closeAttendance')}
              </Button>
            ) : null}
          </div>
        </div>
        {!upcoming && session.status === InfosessionStatus.SCHEDULED ? (
          <p className="text-muted-foreground text-sm">{t('detail.attendanceHint', { count: remaining })}</p>
        ) : upcoming ? (
          <p className="text-muted-foreground text-sm">{t('detail.attendanceLater')}</p>
        ) : null}

        {enrollees.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border p-6 text-center">{t('detail.noEnrollees')}</p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {enrollees.map((enrollee) => (
              <li key={enrollee.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">
                    {adminLinks ? (
                      <Link href={`/app/admin/users/${enrollee.user.id}`} className="underline-offset-4 hover:underline">
                        {enrollee.user.name}
                      </Link>
                    ) : (
                      enrollee.user.name
                    )}
                    {enrollee.postalCode ? <span className="text-muted-foreground ml-2 text-sm">{enrollee.postalCode}</span> : null}
                  </p>
                  <p className="text-muted-foreground text-sm break-all">{enrollee.user.email}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    <Badge
                      variant={
                        enrollee.status === InfosessionEnrollmentStatus.ABSENT
                          ? 'destructive'
                          : enrollee.status === InfosessionEnrollmentStatus.PRESENT
                            ? 'default'
                            : 'secondary'
                      }
                    >
                      {enrollmentStatusLabel(enrollee.status)}
                    </Badge>
                    {session.type === 'owner' ? (
                      enrollee.carOnboarding ? (
                        <>
                          {adminLinks ? (
                            <Link href={`/app/admin/car-onboardings/${enrollee.carOnboarding.id}`} className="underline">
                              {t('detail.carOnboarding')}
                            </Link>
                          ) : null}
                          <Badge variant={enrollee.carOnboarding.hasCarInfo ? 'default' : 'outline'}>
                            {enrollee.carOnboarding.hasCarInfo ? t('detail.carInfoComplete') : t('detail.carInfoMissing')}
                          </Badge>
                          {adminLinks && enrollee.carOnboarding.simulationId ? (
                            <Link href={`/app/admin/simulations/${enrollee.carOnboarding.simulationId}`} className="underline">
                              {t('detail.simulation')}
                            </Link>
                          ) : null}
                        </>
                      ) : (
                        <Badge variant="outline">{t('detail.noCarOnboarding')}</Badge>
                      )
                    ) : null}
                  </div>
                  {enrollee.staffNote ? <p className="mt-2 text-sm whitespace-pre-line italic">{enrollee.staffNote}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {attendanceOpen && (session.status !== InfosessionStatus.COMPLETED || isAdmin) ? (
                    <div className="inline-flex rounded-lg border p-0.5" role="group" aria-label={t('detail.attendance')}>
                      {[InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT, InfosessionEnrollmentStatus.ENROLLED].map(
                        (status) => (
                          <button
                            key={status}
                            type="button"
                            disabled={busy != null}
                            onClick={() => void setAttendance(enrollee, status)}
                            className={cn(
                              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                              enrollee.status === status
                                ? status === InfosessionEnrollmentStatus.ABSENT
                                  ? 'bg-destructive text-white'
                                  : 'bg-primary text-primary-foreground'
                                : 'hover:bg-accent',
                            )}
                            aria-pressed={enrollee.status === status}
                          >
                            {t(`attendance.${status}`)}
                          </button>
                        ),
                      )}
                    </div>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setNoteFor(enrollee);
                      setNoteText(enrollee.staffNote ?? '');
                    }}
                  >
                    <StickyNote className="size-4" />
                    {t('actions.note')}
                  </Button>
                  {(enrollee.status === InfosessionEnrollmentStatus.ENROLLED || isAdmin) &&
                  (session.status === InfosessionStatus.SCHEDULED || isAdmin) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy != null}
                      onClick={() =>
                        void run(
                          `remove-${enrollee.id}`,
                          () => apiDelete(`/api/infosessions/${id}/enrollments/${enrollee.id}`),
                          t('feedback.unenrolled'),
                        )
                      }
                    >
                      {t('actions.unenroll')}
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={dialog === 'cancel'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dialogs.cancel.title')}</DialogTitle>
            <DialogDescription>{t('dialogs.cancel.description', { count: remaining })}</DialogDescription>
          </DialogHeader>
          <Label htmlFor="cancel-reason">{t('dialogs.cancel.reason')}</Label>
          <Textarea id="cancel-reason" rows={3} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              {t('actions.back')}
            </Button>
            <Button
              variant="destructive"
              disabled={busy != null}
              onClick={() =>
                void run(
                  'cancel',
                  () => apiPost(`/api/infosessions/${id}/cancel`, { reason: cancelReason }),
                  t('feedback.cancelled'),
                  () => setDialog(null),
                )
              }
            >
              {t('dialogs.cancel.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'delete'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dialogs.delete.title')}</DialogTitle>
            <DialogDescription>{t('dialogs.delete.description')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              {t('actions.back')}
            </Button>
            <Button
              variant="destructive"
              disabled={busy != null}
              onClick={async () => {
                setBusy('delete');
                const response = await apiDelete(`/api/infosessions/${id}`);
                setBusy(null);
                if (!response.ok) {
                  toast.error(await parseApiErrorMessage(response, t('feedback.actionError'), errorMessages));
                  return;
                }
                toast.success(t('feedback.deleted'));
                router.push(basePath);
              }}
            >
              {t('actions.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'complete'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dialogs.complete.title')}</DialogTitle>
            <DialogDescription>
              {remaining > 0 ? t('dialogs.complete.remaining', { count: remaining }) : t('dialogs.complete.description')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              {t('actions.back')}
            </Button>
            <Button
              disabled={busy != null}
              onClick={() =>
                void run(
                  'complete',
                  () => apiPost(`/api/infosessions/${id}/complete`, { markRemainingAbsent: remaining > 0 }),
                  t('feedback.completed'),
                  () => setDialog(null),
                )
              }
            >
              {remaining > 0 ? t('dialogs.complete.confirmAbsent') : t('dialogs.complete.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === 'add'}
        onOpenChange={(open) => {
          if (!open) {
            setDialog(null);
            setAddUser(null);
            setOverrideCapacity(false);
            setAddStatus(InfosessionEnrollmentStatus.ENROLLED);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dialogs.add.title')}</DialogTitle>
            <DialogDescription>{t('dialogs.add.description')}</DialogDescription>
          </DialogHeader>
          <UserLookupField value={addUser} onChange={setAddUser} autoFocus />
          {!upcoming ? (
            <div>
              <Label>{t('detail.attendance')}</Label>
              <Select value={addStatus} onValueChange={(value) => setAddStatus(value as InfosessionEnrollmentStatus)}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT, InfosessionEnrollmentStatus.ENROLLED].map(
                    (status) => (
                      <SelectItem key={status} value={status}>
                        {t(`attendance.${status}`)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {session.maxParticipants != null && session.enrolledCount >= session.maxParticipants ? (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={overrideCapacity} onCheckedChange={(checked) => setOverrideCapacity(checked === true)} />
              {t('dialogs.add.overrideCapacity')}
            </label>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              {t('actions.back')}
            </Button>
            <Button
              disabled={!addUser || busy != null}
              onClick={() =>
                void run(
                  'add',
                  () => apiPost(`/api/infosessions/${id}/enrollments`, { userId: addUser!.id, status: addStatus, overrideCapacity }),
                  t('feedback.added'),
                  () => {
                    setDialog(null);
                    setAddUser(null);
                    setOverrideCapacity(false);
                  },
                )
              }
            >
              {t('actions.addUser')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={noteFor != null} onOpenChange={(open) => !open && setNoteFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('dialogs.note.title', { name: noteFor?.user.name ?? '' })}</DialogTitle>
            <DialogDescription>{t('dialogs.note.description')}</DialogDescription>
          </DialogHeader>
          <Textarea rows={4} value={noteText} onChange={(event) => setNoteText(event.target.value)} maxLength={2000} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteFor(null)}>
              {t('actions.back')}
            </Button>
            <Button
              disabled={busy != null}
              onClick={() =>
                void run(
                  'note',
                  () => apiPatch(`/api/infosessions/${id}/enrollments/${noteFor!.id}`, { staffNote: noteText }),
                  t('feedback.noteSaved'),
                  () => setNoteFor(null),
                )
              }
            >
              {t('actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
