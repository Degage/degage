'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarPlus, CircleCheck, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { type Infosession, type InfosessionInput, InfosessionStatus, isUpcoming } from '@/domain/infosession.model';
import { AdminPageToolbar } from '@/app/admin/components/admin-page-toolbar';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';
import { DeleteConfirmationDialog } from '@/app/components/delete-confirmation-dialog';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Skeleton } from '@/app/components/ui/skeleton';
import { InfosessionStatusBadge } from '@/app/infosessions/components/infosession-staff-list';
import { type InfosessionEnrollee, fieldErrorsFromResponse } from '@/app/infosessions/lib/infosession-client';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';
import { apiDelete, apiPatch, apiPost, apiPut } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';

import { INFOSESSION_FORM_ID, InfosessionForm } from '../components/infosession-form';
import { InfosessionEnrollees } from '../components/infosession-enrollees';
import { useInfosessionSaveErrors } from '../components/use-infosession-save-errors';

const OVERVIEW_PATH = '/app/admin/infosessions';

export default function EditInfosessionPage() {
  const t = useTranslations('admin.infosessions');
  const tCommon = useTranslations('admin.common');
  const { t: tSessions, registrations } = useInfosessionLabels();
  const saveErrorMessage = useInfosessionSaveErrors();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const [session, setSession] = useState<Infosession | null>(null);
  const [enrollees, setEnrollees] = useState<InfosessionEnrollee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [dialog, setDialog] = useState<'cancel' | 'complete' | 'delete' | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const errorMessages = {
    infosession_full: tSessions('errors.full'),
    infosession_already_enrolled: tSessions('errors.alreadyEnrolled'),
    infosession_invalid_state: tSessions('errors.invalidState'),
    infosession_has_enrollments: tSessions('errors.hasEnrollments'),
    infosession_attendance_incomplete: tSessions('errors.attendanceIncomplete'),
  };

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!id) return;
      if (!options?.silent) setIsLoading(true);
      setError(null);
      try {
        const [sessionResponse, enrolleesResponse] = await Promise.all([
          fetch(`/api/infosessions/${id}`),
          fetch(`/api/infosessions/${id}/enrollments`),
        ]);
        if (!sessionResponse.ok || !enrolleesResponse.ok) throw new Error(tCommon('feedback.loadError'));
        setSession(await sessionResponse.json());
        setEnrollees(await enrolleesResponse.json());
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : tCommon('feedback.loadError'));
      } finally {
        if (!options?.silent) setIsLoading(false);
      }
    },
    [id, tCommon],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Runs one call, reports the outcome and reloads the page data quietly.
  const run = async (request: () => Promise<Response>, success: string): Promise<boolean> => {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await parseApiErrorMessage(response, tSessions('feedback.actionError'), errorMessages));
        return false;
      }
      toast.success(success);
      await load({ silent: true });
      return true;
    } catch {
      toast.error(tSessions('feedback.actionError'));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (input: InfosessionInput) => {
    if (!id) return;
    setIsSaving(true);
    setServerErrors({});
    try {
      const response = await apiPut(`/api/infosessions/${id}`, input);
      if (!response.ok) {
        const { fieldErrors, code } = await fieldErrorsFromResponse(response);
        setServerErrors(fieldErrors);
        toast.error(saveErrorMessage(code, fieldErrors));
        return;
      }
      toast.success(tCommon('feedback.saveSuccess'));
      await load({ silent: true });
    } catch {
      toast.error(tCommon('feedback.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    const response = await apiDelete(`/api/infosessions/${id}`);
    if (response.ok) {
      toast.success(t('delete.success'));
      setDialog(null);
      router.push(OVERVIEW_PATH);
      return;
    }
    toast.error(response.status === 409 ? t('delete.conflict') : t('delete.error'));
  };

  if (error) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-medium">{error}</p>
          <button type="button" onClick={() => void load()} className="text-muted-foreground mt-2 text-sm underline hover:no-underline">
            {t('tryAgain')}
          </button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const started = session != null && !isUpcoming(session, now);
  const remaining = enrollees.filter((enrollee) => enrollee.status === InfosessionEnrollmentStatus.ENROLLED).length;
  const cancelled = session?.status === InfosessionStatus.CANCELLED;

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <AdminPageToolbar>
          <Button
            type="submit"
            form={INFOSESSION_FORM_ID}
            disabled={isLoading || isSaving || !session || cancelled}
            variant="outline"
            size="sm"
          >
            <Save className="size-3.5" />
            {isSaving ? tCommon('status.saving') : tCommon('actions.save')}
          </Button>
          {session?.status === InfosessionStatus.SCHEDULED && started ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('complete')} disabled={busy}>
              <CircleCheck className="size-3.5" />
              {t('actions.closeAttendance')}
            </Button>
          ) : null}
          <Button variant="outline" size="sm" asChild disabled={!session}>
            <a href={`/api/infosessions/${id}/calendar.ics`}>
              <CalendarPlus className="size-3.5" />
              {t('actions.addToCalendar')}
            </a>
          </Button>
          {session?.status === InfosessionStatus.SCHEDULED ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('cancel')} disabled={busy}>
              <X className="size-3.5" />
              {t('actions.cancelSession')}
            </Button>
          ) : null}
          {session && enrollees.length === 0 ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('delete')} disabled={busy}>
              <Trash2 className="size-3.5" />
              {t('delete.confirm')}
            </Button>
          ) : null}
        </AdminPageToolbar>

        {isLoading || !session ? (
          <div className="space-y-6 px-3 py-4 md:px-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2 px-4 pt-6 text-sm md:px-6">
              <InfosessionStatusBadge session={session} />
              <Badge variant="outline">{t('meta.registrations', { value: registrations(session) })}</Badge>
              {session.pcId != null ? <Badge variant="outline">{t('meta.legacyId', { id: session.pcId })}</Badge> : null}
              {cancelled && session.cancellationReason ? (
                <span className="text-muted-foreground">{t('meta.cancelledReason', { reason: session.cancellationReason })}</span>
              ) : null}
            </div>
            <InfosessionForm
              formId={INFOSESSION_FORM_ID}
              initialSession={session}
              isSubmitting={isSaving}
              disabled={cancelled}
              serverErrors={serverErrors}
              onSubmit={handleSave}
            />
            <InfosessionEnrollees
              session={session}
              enrollees={enrollees}
              busy={busy}
              onAttendance={(enrollee, status) =>
                void run(
                  () => apiPatch(`/api/infosessions/${id}/enrollments/${enrollee.id}`, { status }),
                  tSessions('feedback.attendanceSaved'),
                )
              }
              onNote={(enrollee, note) =>
                run(() => apiPatch(`/api/infosessions/${id}/enrollments/${enrollee.id}`, { staffNote: note }), tSessions('feedback.noteSaved'))
              }
              onUnenroll={(enrollee) =>
                void run(() => apiDelete(`/api/infosessions/${id}/enrollments/${enrollee.id}`), tSessions('feedback.unenrolled'))
              }
              onAdd={(input) => run(() => apiPost(`/api/infosessions/${id}/enrollments`, input), tSessions('feedback.added'))}
            />
          </>
        )}
      </div>

      <Dialog open={dialog === 'cancel'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tSessions('dialogs.cancel.title')}</DialogTitle>
            <DialogDescription>{tSessions('dialogs.cancel.description', { count: remaining })}</DialogDescription>
          </DialogHeader>
          <AdminTextareaFieldControl label={tSessions('dialogs.cancel.reason')} value={cancelReason} onChange={setCancelReason} rows={3} />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDialog(null)}>
              {t('dialogs.back')}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={async () => {
                if (await run(() => apiPost(`/api/infosessions/${id}/cancel`, { reason: cancelReason }), tSessions('feedback.cancelled'))) {
                  setDialog(null);
                }
              }}
            >
              {tSessions('dialogs.cancel.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'complete'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tSessions('dialogs.complete.title')}</DialogTitle>
            <DialogDescription>
              {remaining > 0 ? tSessions('dialogs.complete.remaining', { count: remaining }) : tSessions('dialogs.complete.description')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDialog(null)}>
              {t('dialogs.back')}
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={async () => {
                const done = await run(
                  () => apiPost(`/api/infosessions/${id}/complete`, { markRemainingAbsent: remaining > 0 }),
                  tSessions('feedback.completed'),
                );
                if (done) setDialog(null);
              }}
            >
              {remaining > 0 ? tSessions('dialogs.complete.confirmAbsent') : tSessions('dialogs.complete.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmationDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => !open && setDialog(null)}
        onConfirm={handleDelete}
        title={t('delete.title')}
        description={tSessions('dialogs.delete.description')}
        confirmLabel={t('delete.confirm')}
        cancelLabel={t('delete.cancel')}
      />
    </>
  );
}
