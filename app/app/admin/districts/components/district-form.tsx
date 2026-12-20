'use client';

import { useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';

import { DISTRICT_DESCRIPTION_MAX_LENGTH, DISTRICT_NAME_MAX_LENGTH, District } from '@/domain/district.model';
import { FieldGroup } from '@/app/components/ui/field';
import { AdminSearchableSelectField } from '@/app/components/form/admin-searchable-select-field';
import { AdminTextFieldControl } from '@/app/components/form/admin-text-field-control';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';

export const DISTRICT_FORM_ID = 'district-editor-form';

const NONE = 'none';

interface DistrictFormProps {
  initialDistrict?: District;
  formId?: string;
  isSubmitting?: boolean;
  onSubmit: (district: District) => Promise<void>;
}

interface DistrictFormValues {
  name: string;
  description: string;
  email: string;
  hubId: string;
  hubName: string;
  antennaId: string;
  antennaName: string;
}

const getInitialState = (district?: District): DistrictFormValues => ({
  name: district?.name ?? '',
  description: district?.description ?? '',
  email: district?.email ?? '',
  hubId: district?.hub?.id ?? NONE,
  hubName: district?.hub?.name ?? '',
  antennaId: district?.antenna?.id ?? NONE,
  antennaName: district?.antenna?.name ?? '',
});

const createDistrictFormSchema = (tCommon: (key: string) => string, t: (key: string) => string) =>
  z.object({
    name: z.string().trim().min(1, tCommon('validation.required')).max(DISTRICT_NAME_MAX_LENGTH),
    description: z.string().max(DISTRICT_DESCRIPTION_MAX_LENGTH),
    email: z
      .string()
      .trim()
      .refine((value) => value === '' || z.email().safeParse(value).success, t('form.validation.email')),
    hubId: z.string(),
    hubName: z.string(),
    antennaId: z.string(),
    antennaName: z.string(),
  });

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export function DistrictForm({ initialDistrict, formId = DISTRICT_FORM_ID, isSubmitting = false, onSubmit }: DistrictFormProps) {
  const t = useTranslations('admin.districts');
  const tCommon = useTranslations('admin.common');
  const schema = useMemo(() => createDistrictFormSchema(tCommon, t), [tCommon, t]);
  const initialState = useMemo(() => getInitialState(initialDistrict), [initialDistrict]);
  const initialStateKey = useMemo(() => JSON.stringify(initialState), [initialState]);
  const lastResetKeyRef = useRef<string | null>(null);

  const form = useForm<DistrictFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialState,
  });

  useEffect(() => {
    if (lastResetKeyRef.current === initialStateKey) return;
    form.reset(initialState);
    lastResetKeyRef.current = initialStateKey;
  }, [form, initialState, initialStateKey]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload: District = {
      id: initialDistrict?.id ?? null,
      pcId: initialDistrict?.pcId ?? null,
      name: values.name.trim(),
      description: toNullable(values.description),
      email: toNullable(values.email),
      hub: values.hubId && values.hubId !== NONE ? { id: values.hubId, name: values.hubName } : null,
      antenna: values.antennaId && values.antennaId !== NONE ? { id: values.antennaId, name: values.antennaName } : null,
      createdAt: initialDistrict?.createdAt ?? null,
      updatedAt: initialDistrict?.updatedAt ?? null,
    };
    await onSubmit(payload);
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="px-4 py-6 md:px-6 md:py-8">
      <FieldGroup className="max-w-2xl gap-6">
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminTextFieldControl
              label={t('columns.name')}
              value={field.value}
              onChange={field.onChange}
              placeholder={t('form.placeholders.name')}
              description={t('form.help.name')}
              error={fieldState.error?.message}
              disabled={isSubmitting}
            />
          )}
        />
        <Controller
          name="hubId"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminSearchableSelectField
              label={t('columns.hub')}
              value={field.value}
              selectedLabel={field.value === NONE ? t('form.none') : form.watch('hubName') || undefined}
              onValueChange={(id, option) => {
                field.onChange(id);
                form.setValue('hubName', id === NONE ? '' : option.name, { shouldValidate: true });
              }}
              apiPath="hubs"
              appendOptions={[{ id: NONE, name: t('form.none') }]}
              placeholder={t('form.placeholders.hub')}
              description={t('form.help.hub')}
              error={fieldState.error?.message}
              disabled={isSubmitting}
            />
          )}
        />
        <Controller
          name="antennaId"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminSearchableSelectField
              label={t('columns.antenna')}
              value={field.value}
              selectedLabel={field.value === NONE ? t('form.none') : form.watch('antennaName') || undefined}
              onValueChange={(id, option) => {
                field.onChange(id);
                form.setValue('antennaName', id === NONE ? '' : option.name, { shouldValidate: true });
              }}
              apiPath="users"
              descriptionKey="email"
              appendOptions={[{ id: NONE, name: t('form.none') }]}
              placeholder={t('form.placeholders.antenna')}
              description={t('form.help.antenna')}
              error={fieldState.error?.message}
              disabled={isSubmitting}
            />
          )}
        />
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminTextFieldControl
              label={t('columns.email')}
              type="email"
              value={field.value}
              onChange={field.onChange}
              placeholder={t('form.placeholders.email')}
              description={t('form.help.email')}
              error={fieldState.error?.message}
              disabled={isSubmitting}
            />
          )}
        />
        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminTextareaFieldControl
              label={t('columns.description')}
              value={field.value}
              onChange={field.onChange}
              placeholder={t('form.placeholders.description')}
              description={t('form.help.description')}
              error={fieldState.error?.message}
              disabled={isSubmitting}
              rows={4}
            />
          )}
        />
      </FieldGroup>
    </form>
  );
}
