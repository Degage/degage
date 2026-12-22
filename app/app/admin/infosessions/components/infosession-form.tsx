'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';

import {
  INFOSESSION_COMMENTS_MAX_LENGTH,
  INFOSESSION_DEFAULT_DURATION_MINUTES,
  type Infosession,
  type InfosessionInput,
  InfosessionType,
  creatableInfosessionTypes,
} from '@/domain/infosession.model';
import { infosessionDateToLocalInput, infosessionLocalInputToDate } from '@/domain/infosession-time';
import { AdminNumberFieldControl } from '@/app/components/form/admin-number-field-control';
import { AdminSearchableSelectField } from '@/app/components/form/admin-searchable-select-field';
import { AdminSelectFieldControl } from '@/app/components/form/admin-select-field-control';
import { AdminSwitchFieldControl } from '@/app/components/form/admin-switch-field-control';
import { AdminTextFieldControl } from '@/app/components/form/admin-text-field-control';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';
import { FieldGroup, FieldLegend, FieldSet } from '@/app/components/ui/field';
import { useInfosessionLabels } from '@/app/infosessions/lib/use-infosession-labels';

export const INFOSESSION_FORM_ID = 'infosession-editor-form';

const NONE = 'none';
const KNOWN_ERRORS = ['address_required', 'type_description_required', 'required', 'invalid_date'] as const;

interface FormValues {
  type: InfosessionType;
  typeDescription: string;
  scheduledAt: string;
  durationMinutes: string;
  maxParticipants: string;
  districtId: string;
  districtName: string;
  hostId: string;
  hostName: string;
  comments: string;
  isOnline: boolean;
  meetingUrl: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  countryCode: string;
  latitude: string;
  longitude: string;
}

const getInitialState = (session?: Infosession | null): FormValues => ({
  type: session?.type ?? InfosessionType.OWNER,
  typeDescription: session?.typeDescription ?? '',
  scheduledAt: session ? infosessionDateToLocalInput(session.scheduledAt) : '',
  durationMinutes: String(session?.durationMinutes ?? INFOSESSION_DEFAULT_DURATION_MINUTES),
  maxParticipants: session?.maxParticipants != null ? String(session.maxParticipants) : '',
  districtId: session?.district?.id ?? NONE,
  districtName: session?.district?.name ?? '',
  hostId: session?.host?.id ?? NONE,
  hostName: session?.host?.name ?? '',
  comments: session?.comments ?? '',
  isOnline: session?.isOnline ?? false,
  meetingUrl: session?.meetingUrl ?? '',
  street: session?.street ?? '',
  houseNumber: session?.houseNumber ?? '',
  postalCode: session?.postalCode ?? '',
  city: session?.city ?? '',
  countryCode: session?.countryCode ?? 'BE',
  latitude: session?.latitude != null ? String(session.latitude) : '',
  longitude: session?.longitude != null ? String(session.longitude) : '',
});

const toNumberOrNull = (value: string): number | null => {
  const trimmed = value.trim().replace(',', '.');
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

interface InfosessionFormProps {
  initialSession?: Infosession | null;
  formId?: string;
  isSubmitting?: boolean;
  disabled?: boolean;
  serverErrors?: Record<string, string>;
  onSubmit: (input: InfosessionInput) => Promise<void>;
}

export function InfosessionForm({
  initialSession,
  formId = INFOSESSION_FORM_ID,
  isSubmitting = false,
  disabled = false,
  serverErrors = {},
  onSubmit,
}: InfosessionFormProps) {
  const t = useTranslations('admin.infosessions');
  const { t: tSessions, typeLabel } = useInfosessionLabels();
  const initialState = useMemo(() => getInitialState(initialSession), [initialSession]);
  const initialStateKey = useMemo(() => JSON.stringify(initialState), [initialState]);
  const lastResetKeyRef = useRef<string | null>(null);
  const form = useForm<FormValues>({ defaultValues: initialState });
  const isOnline = form.watch('isOnline');
  const type = form.watch('type');
  const locked = isSubmitting || disabled;
  const typeLocked = (initialSession?.enrolledCount ?? 0) > 0;

  useEffect(() => {
    if (lastResetKeyRef.current === initialStateKey) return;
    form.reset(initialState);
    lastResetKeyRef.current = initialStateKey;
  }, [form, initialState, initialStateKey]);

  useEffect(() => {
    for (const [field, message] of Object.entries(serverErrors)) {
      if (field in initialState) form.setError(field as keyof FormValues, { type: 'server', message });
    }
  }, [form, initialState, serverErrors]);

  const errorText = (message?: string): string | undefined => {
    if (!message) return undefined;
    return (KNOWN_ERRORS as readonly string[]).includes(message) ? tSessions(`form.errors.${message}`) : message;
  };

  const typeOptions = useMemo(() => {
    const allowed = creatableInfosessionTypes(true);
    const types = initialSession && !allowed.includes(initialSession.type) ? [initialSession.type, ...allowed] : allowed;
    return types.map((value) => ({ value, label: typeLabel({ type: value }) }));
  }, [initialSession, typeLabel]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const scheduledAt = infosessionLocalInputToDate(values.scheduledAt);
    if (!scheduledAt) {
      form.setError('scheduledAt', { type: 'manual', message: values.scheduledAt ? 'invalid_date' : 'required' });
      return;
    }
    await onSubmit({
      type: values.type,
      typeDescription: values.type === InfosessionType.OTHER ? values.typeDescription : null,
      scheduledAt,
      durationMinutes: toNumberOrNull(values.durationMinutes) ?? INFOSESSION_DEFAULT_DURATION_MINUTES,
      maxParticipants: toNumberOrNull(values.maxParticipants) || null,
      comments: values.comments,
      hostId: values.hostId === NONE ? null : values.hostId,
      districtId: values.districtId === NONE ? null : values.districtId,
      isOnline: values.isOnline,
      meetingUrl: values.isOnline ? values.meetingUrl : null,
      street: values.street,
      houseNumber: values.houseNumber,
      postalCode: values.postalCode,
      city: values.city,
      countryCode: values.countryCode.toUpperCase(),
      latitude: toNumberOrNull(values.latitude),
      longitude: toNumberOrNull(values.longitude),
    });
  });

  const textField = (name: keyof FormValues, label: string, description?: string, inputType?: string) => (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <AdminTextFieldControl
          label={label}
          type={inputType}
          value={String(field.value ?? '')}
          onChange={field.onChange}
          description={description}
          error={errorText(fieldState.error?.message)}
          disabled={locked}
        />
      )}
    />
  );

  return (
    <form id={formId} onSubmit={handleSubmit} className="px-4 py-6 md:px-6 md:py-8" noValidate>
      <FieldGroup className="max-w-2xl gap-10">
        <FieldSet>
          <FieldLegend>{t('form.sections.general')}</FieldLegend>
          <FieldGroup className="gap-6">
            <Controller
              name="type"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminSelectFieldControl
                  label={tSessions('fields.type')}
                  value={field.value}
                  onChange={field.onChange}
                  options={typeOptions}
                  description={typeLocked ? tSessions('form.help.typeLocked') : undefined}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked || typeLocked}
                />
              )}
            />
            {type === InfosessionType.OTHER ? textField('typeDescription', tSessions('fields.typeDescription')) : null}
            {textField('scheduledAt', tSessions('fields.scheduledAt'), tSessions('form.help.timeZone'), 'datetime-local')}
            <Controller
              name="durationMinutes"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminNumberFieldControl
                  label={tSessions('fields.durationMinutes')}
                  value={field.value}
                  onChange={field.onChange}
                  min={15}
                  max={600}
                  step={15}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked}
                />
              )}
            />
            <Controller
              name="maxParticipants"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminNumberFieldControl
                  label={tSessions('fields.maxParticipants')}
                  value={field.value}
                  onChange={field.onChange}
                  min={1}
                  placeholder={tSessions('form.placeholders.unlimited')}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked}
                />
              )}
            />
            <Controller
              name="districtId"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminSearchableSelectField
                  label={tSessions('fields.district')}
                  value={field.value}
                  selectedLabel={field.value === NONE ? t('form.none') : form.watch('districtName') || undefined}
                  onValueChange={(id, option) => {
                    field.onChange(id);
                    form.setValue('districtName', id === NONE ? '' : option.name);
                  }}
                  apiPath="districts"
                  appendOptions={[{ id: NONE, name: t('form.none') }]}
                  placeholder={t('form.placeholders.district')}
                  description={tSessions('form.help.district')}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked}
                />
              )}
            />
            <Controller
              name="hostId"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminSearchableSelectField
                  label={tSessions('fields.host')}
                  value={field.value}
                  selectedLabel={field.value === NONE ? t('form.hostSelf') : form.watch('hostName') || undefined}
                  onValueChange={(id, option) => {
                    field.onChange(id);
                    form.setValue('hostName', id === NONE ? '' : option.name);
                  }}
                  apiPath="users"
                  descriptionKey="email"
                  appendOptions={[{ id: NONE, name: t('form.hostSelf') }]}
                  placeholder={t('form.placeholders.host')}
                  description={t('form.help.host')}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked}
                />
              )}
            />
            <Controller
              name="comments"
              control={form.control}
              render={({ field, fieldState }) => (
                <AdminTextareaFieldControl
                  label={tSessions('fields.comments')}
                  value={field.value}
                  onChange={(value) => field.onChange(value.slice(0, INFOSESSION_COMMENTS_MAX_LENGTH))}
                  description={tSessions('form.help.comments')}
                  error={errorText(fieldState.error?.message)}
                  disabled={locked}
                  rows={4}
                />
              )}
            />
          </FieldGroup>
        </FieldSet>

        <FieldSet>
          <FieldLegend>{t('form.sections.place')}</FieldLegend>
          <FieldGroup className="gap-6">
            <Controller
              name="isOnline"
              control={form.control}
              render={({ field }) => (
                <AdminSwitchFieldControl
                  id="infosession-is-online"
                  label={tSessions('fields.isOnline')}
                  checked={field.value}
                  onChange={field.onChange}
                  disabled={locked}
                />
              )}
            />
            {isOnline ? (
              textField('meetingUrl', tSessions('fields.meetingUrl'), tSessions('form.help.meetingUrl'), 'url')
            ) : (
              <>
                {textField('street', tSessions('fields.street'))}
                {textField('houseNumber', tSessions('fields.houseNumber'))}
                {textField('postalCode', tSessions('fields.postalCode'))}
                {textField('city', tSessions('fields.city'))}
                {textField('countryCode', tSessions('fields.countryCode'))}
                {textField('latitude', tSessions('fields.latitude'))}
                {textField('longitude', tSessions('fields.longitude'), tSessions('form.help.address'))}
              </>
            )}
          </FieldGroup>
        </FieldSet>
      </FieldGroup>
    </form>
  );
}
