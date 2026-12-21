'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MoreHorizontal, StickyNote, UserMinus, UserPlus } from 'lucide-react';

import { InfosessionEnrollmentStatus } from '@/domain/infosession-enrollment.model';
import { type Infosession, InfosessionStatus, InfosessionType, isAttendanceOpen, isUpcoming } from '@/domain/infosession.model';
import { AdminSearchableSelectField } from '@/app/components/form/admin-searchable-select-field';
import { AdminSelectFieldControl } from '@/app/components/form/admin-select-field-control';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { FieldGroup, FieldLegend, FieldSet } from '@/app/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import type { InfosessionEnrollee } from '@/app/infosessions/lib/infosession-client';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';

const ATTENDANCE_STATUSES = [InfosessionEnrollmentStatus.ENROLLED, InfosessionEnrollmentStatus.PRESENT, InfosessionEnrollmentStatus.ABSENT];

type InfosessionEnrolleesProps = {
  session: Infosession;
  enrollees: InfosessionEnrollee[];
  busy: boolean;
  onAttendance: (enrollee: InfosessionEnrollee, status: InfosessionEnrollmentStatus) => void;
  onNote: (enrollee: InfosessionEnrollee, note: string) => Promise<boolean>;
  onUnenroll: (enrollee: InfosessionEnrollee) => void;
  onAdd: (input: { userId: string; status: InfosessionEnrollmentStatus; overrideCapacity: boolean }) => Promise<boolean>;
};

export function InfosessionEnrollees({ session, enrollees, busy, onAttendance, onNote, onUnenroll, onAdd }: InfosessionEnrolleesProps) {
  const t = useTranslations('admin.infosessions');
  const { t: tSessions, enrollmentStatusLabel } = useInfosessionLabels();
  const [noteFor, setNoteFor] = useState<InfosessionEnrollee | null>(null);
  const [noteText, setNoteText] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addUser, setAddUser] = useState<{ id: string; name: string } | null>(null);
  const [addStatus, setAddStatus] = useState<InfosessionEnrollmentStatus>(InfosessionEnrollmentStatus.ENROLLED);
  const [overrideCapacity, setOverrideCapacity] = useState(false);

  const now = new Date();
  const attendanceOpen = isAttendanceOpen(session, now, true);
  const upcoming = isUpcoming(session, now);
  const canAdd = session.status !== InfosessionStatus.CANCELLED;
  const isFull = session.maxParticipants != null && session.enrolledCount >= session.maxParticipants;
  const remaining = enrollees.filter((enrollee) => enrollee.status === InfosessionEnrollmentStatus.ENROLLED).length;
  const attendanceOptions = ATTENDANCE_STATUSES.map((status) => ({ value: status, label: tSessions(`attendance.${status}`) }));

  const closeAdd = () => {
    setAddOpen(false);
    setAddUser(null);
    setAddStatus(InfosessionEnrollmentStatus.ENROLLED);
    setOverrideCapacity(false);
  };

  return (
    <div className="px-4 pb-10 md:px-6">
      <FieldSet>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FieldLegend className="mb-0">{t('enrollees.title', { count: enrollees.length })}</FieldLegend>
          {canAdd ? (
            <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} disabled={busy}>
              <UserPlus className="size-3.5" />
              {t('enrollees.add')}
            </Button>
          ) : null}
        </div>
        <FieldGroup className="gap-3">
          <p className="text-muted-foreground text-sm">
            {upcoming
              ? tSessions('detail.attendanceLater')
              : session.status === InfosessionStatus.SCHEDULED
                ? tSessions('detail.attendanceHint', { count: remaining })
                : t('enrollees.closedHint')}
          </p>
          {enrollees.length === 0 ? (
            <p className="text-muted-foreground rounded-md border p-6 text-center text-sm">{tSessions('detail.noEnrollees')}</p>
          ) : (
            <div className="overflow-hidden rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('enrollees.columns.name')}</TableHead>
                    <TableHead>{t('enrollees.columns.postalCode')}</TableHead>
                    {session.type === InfosessionType.OWNER ? <TableHead>{t('enrollees.columns.car')}</TableHead> : null}
                    <TableHead>{t('enrollees.columns.attendance')}</TableHead>
                    <TableHead>{t('enrollees.columns.note')}</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollees.map((enrollee) => (
                    <TableRow key={enrollee.id}>
                      <TableCell>
                        <Link href={`/app/admin/users/${enrollee.user.id}`} className="font-medium hover:underline">
                          {enrollee.user.name}
                        </Link>
                        <div className="text-muted-foreground text-xs">{enrollee.user.email}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{enrollee.postalCode ?? '—'}</TableCell>
                      {session.type === InfosessionType.OWNER ? (
                        <TableCell>
                          {enrollee.carOnboarding ? (
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <Link href={`/app/admin/car-onboardings/${enrollee.carOnboarding.id}`} className="hover:underline">
                                {tSessions('detail.carOnboarding')}
                              </Link>
                              <Badge variant={enrollee.carOnboarding.hasCarInfo ? 'default' : 'outline'}>
                                {enrollee.carOnboarding.hasCarInfo ? tSessions('detail.carInfoComplete') : tSessions('detail.carInfoMissing')}
                              </Badge>
                              {enrollee.carOnboarding.simulationId ? (
                                <Link href={`/app/admin/simulations/${enrollee.carOnboarding.simulationId}`} className="hover:underline">
                                  {tSessions('detail.simulation')}
                                </Link>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">{tSessions('detail.noCarOnboarding')}</span>
                          )}
                        </TableCell>
                      ) : null}
                      <TableCell>
                        {enrollee.status === InfosessionEnrollmentStatus.CANCELLED || !attendanceOpen ? (
                          <Badge variant="secondary">{enrollmentStatusLabel(enrollee.status)}</Badge>
                        ) : (
                          <Select
                            value={enrollee.status}
                            onValueChange={(value) => onAttendance(enrollee, value as InfosessionEnrollmentStatus)}
                            disabled={busy}
                          >
                            <SelectTrigger size="sm" className="w-36" aria-label={t('enrollees.columns.attendance')}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {attendanceOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-56 truncate text-sm" title={enrollee.staffNote ?? undefined}>
                        {enrollee.staffNote ?? '—'}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-xs">
                              <span className="sr-only">{t('actions.openMenu')}</span>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuItem
                              onClick={() => {
                                setNoteFor(enrollee);
                                setNoteText(enrollee.staffNote ?? '');
                              }}
                            >
                              <StickyNote />
                              {t('enrollees.editNote')}
                            </DropdownMenuItem>
                            {enrollee.status !== InfosessionEnrollmentStatus.CANCELLED ? (
                              <DropdownMenuItem variant="destructive" onClick={() => onUnenroll(enrollee)}>
                                <UserMinus />
                                {t('enrollees.unenroll')}
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </FieldGroup>
      </FieldSet>

      <Dialog open={addOpen} onOpenChange={(open) => (open ? setAddOpen(true) : closeAdd())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('enrollees.add')}</DialogTitle>
            <DialogDescription>{t('enrollees.addDescription')}</DialogDescription>
          </DialogHeader>
          <FieldGroup className="gap-4">
            <AdminSearchableSelectField
              label={t('enrollees.columns.name')}
              value={addUser?.id ?? ''}
              selectedLabel={addUser?.name}
              onValueChange={(id, option) => setAddUser({ id, name: option.name })}
              apiPath="users"
              descriptionKey="email"
              placeholder={t('enrollees.addPlaceholder')}
              className="max-w-none"
            />
            {!upcoming ? (
              <AdminSelectFieldControl
                label={t('enrollees.columns.attendance')}
                value={addStatus}
                onChange={(value) => setAddStatus(value as InfosessionEnrollmentStatus)}
                options={attendanceOptions}
              />
            ) : null}
            {isFull ? (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={overrideCapacity} onCheckedChange={(checked) => setOverrideCapacity(checked === true)} />
                {tSessions('dialogs.add.overrideCapacity')}
              </label>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={closeAdd}>
              {t('dialogs.back')}
            </Button>
            <Button
              size="sm"
              disabled={!addUser || busy}
              onClick={async () => {
                if (!addUser) return;
                if (await onAdd({ userId: addUser.id, status: addStatus, overrideCapacity })) closeAdd();
              }}
            >
              {t('enrollees.add')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={noteFor != null} onOpenChange={(open) => !open && setNoteFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tSessions('dialogs.note.title', { name: noteFor?.user.name ?? '' })}</DialogTitle>
            <DialogDescription>{tSessions('dialogs.note.description')}</DialogDescription>
          </DialogHeader>
          <AdminTextareaFieldControl
            label={t('enrollees.columns.note')}
            value={noteText}
            onChange={(value) => setNoteText(value.slice(0, 2000))}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setNoteFor(null)}>
              {t('dialogs.back')}
            </Button>
            <Button
              size="sm"
              disabled={busy}
              onClick={async () => {
                if (noteFor && (await onNote(noteFor, noteText))) setNoteFor(null);
              }}
            >
              {t('dialogs.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
