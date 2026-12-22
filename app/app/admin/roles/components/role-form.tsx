'use client';

import { useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';

import { Role } from '@/domain/role.model';
import { Permission, permissionSchema, permissionValues } from '@/domain/permission.model';
import { AdminTextFieldControl } from '@/app/components/form/admin-text-field-control';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/app/components/ui/field';

const permissionLabelKey: Record<
  Permission,
  'permissions.admin' | 'permissions.volunteer' | 'permissions.infosessionHost' | 'permissions.infosessionAdmin'
> = {
  [Permission.ADMIN]: 'permissions.admin',
  [Permission.VOLUNTEER]: 'permissions.volunteer',
  [Permission.INFOSESSION_HOST]: 'permissions.infosessionHost',
  [Permission.INFOSESSION_ADMIN]: 'permissions.infosessionAdmin',
};

export const ROLE_FORM_ID = 'role-editor-form';

interface RoleFormValues {
  name: string;
  description: string;
  permissions: Permission[];
}

interface RoleFormProps {
  initialRole?: Role | null;
  formId?: string;
  isSubmitting?: boolean;
  onSubmit: (values: RoleFormValues) => Promise<void>;
}

export function RoleForm({ initialRole, formId = ROLE_FORM_ID, isSubmitting = false, onSubmit }: RoleFormProps) {
  const t = useTranslations('admin.roles');
  const tCommon = useTranslations('admin.common');
  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, tCommon('validation.required')).max(100),
        description: z.string().trim().max(500),
        permissions: z.array(permissionSchema),
      }),
    [tCommon],
  );
  const initialState = useMemo<RoleFormValues>(
    () => ({
      name: initialRole?.name ?? '',
      description: initialRole?.description ?? '',
      permissions: initialRole?.permissions ?? [],
    }),
    [initialRole],
  );
  const initialStateKey = useMemo(() => JSON.stringify(initialState), [initialState]);
  const lastResetKeyRef = useRef<string | null>(null);
  const form = useForm<RoleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialState,
  });

  useEffect(() => {
    if (lastResetKeyRef.current === initialStateKey) return;
    form.reset(initialState);
    lastResetKeyRef.current = initialStateKey;
  }, [form, initialState, initialStateKey]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit({
      name: values.name.trim(),
      description: values.description.trim(),
      permissions: values.permissions,
    });
  });

  return (
    <form id={formId} onSubmit={handleSubmit} className="px-4 py-6 md:px-6 md:py-8">
      <FieldGroup className="max-w-2xl gap-6">
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <AdminTextFieldControl
              label={t('form.name')}
              value={field.value}
              onChange={field.onChange}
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
              label={t('form.description')}
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              disabled={isSubmitting}
              rows={3}
            />
          )}
        />
        <Controller
          name="permissions"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel>{t('form.permissions')}</FieldLabel>
              <div className="flex flex-col gap-2">
                {permissionValues.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={field.value.includes(permission)}
                      disabled={isSubmitting || initialRole?.system === true}
                      onCheckedChange={(value) => {
                        const selected = new Set(field.value);
                        if (value === true) selected.add(permission);
                        else selected.delete(permission);
                        field.onChange(permissionValues.filter((item) => selected.has(item)));
                      }}
                    />
                    <span>{t(permissionLabelKey[permission])}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
        />
      </FieldGroup>
    </form>
  );
}
