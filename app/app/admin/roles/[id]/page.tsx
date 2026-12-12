'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Role } from '@/domain/role.model';
import { Permission } from '@/domain/permission.model';
import { AdminPageToolbar } from '@/app/admin/components/admin-page-toolbar';
import { DeleteConfirmationDialog } from '@/app/components/delete-confirmation-dialog';
import { Button } from '@/app/components/ui/button';
import { Skeleton } from '@/app/components/ui/skeleton';
import { apiDelete, apiPut } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';
import { ROLE_FORM_ID, RoleForm } from '../components/role-form';

const OVERVIEW_PATH = '/app/admin/roles';

export default function EditRolePage() {
  const t = useTranslations('admin.roles');
  const tCommon = useTranslations('admin.common');
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [role, setRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRole = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/roles/${id}`);
      if (!response.ok) throw new Error(tCommon('feedback.loadError'));
      setRole((await response.json()) as Role);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tCommon('feedback.loadError'));
    } finally {
      setIsLoading(false);
    }
  }, [id, tCommon]);

  useEffect(() => {
    void loadRole();
  }, [loadRole]);

  const handleSave = async (values: { name: string; description: string; permissions: Permission[] }) => {
    if (!role?.id) return;
    setIsSaving(true);
    try {
      const response = await apiPut(`/api/roles/${role.id}`, { id: role.id, ...values });
      if (!response.ok) {
        toast.error(
          await parseApiErrorMessage(response, tCommon('feedback.saveError'), {
            system_role: t('errors.systemRole'),
          }),
        );
        return;
      }
      toast.success(tCommon('feedback.saveSuccess'));
      setRole((await response.json()) as Role);
    } catch {
      toast.error(tCommon('feedback.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!role?.id || role.system) return;
    const response = await apiDelete(`/api/roles/${role.id}`);
    if (!response.ok) {
      toast.error(await parseApiErrorMessage(response, t('delete.error'), { system_role: t('errors.systemRole') }));
      return;
    }
    toast.success(t('delete.success'));
    setIsDeleteDialogOpen(false);
    router.push(OVERVIEW_PATH);
  };

  if (error) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <div className="text-center">
          <p className="text-destructive font-medium">{error}</p>
          <button type="button" onClick={loadRole} className="text-muted-foreground mt-2 text-sm underline hover:no-underline">
            {t('tryAgain')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <AdminPageToolbar>
          <Button type="submit" form={ROLE_FORM_ID} disabled={isLoading || isSaving || !role} variant="outline" size="sm">
            <Save className="size-3.5" />
            {isSaving ? tCommon('status.saving') : tCommon('actions.save')}
          </Button>
          {role && !role.system ? (
            <Button variant="outline" size="sm" onClick={() => setIsDeleteDialogOpen(true)} disabled={isLoading || isSaving}>
              <Trash2 className="size-3.5" />
              {t('delete.confirm')}
            </Button>
          ) : null}
        </AdminPageToolbar>
        {isLoading || !role ? (
          <div className="space-y-6 px-3 py-4 md:px-4">
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <RoleForm initialRole={role} isSubmitting={isSaving} onSubmit={handleSave} />
        )}
      </div>
      <DeleteConfirmationDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDelete}
        title={t('delete.title')}
        description={t('delete.description', { name: role?.name ?? '' })}
        confirmLabel={t('delete.confirm')}
        cancelLabel={t('delete.cancel')}
      />
    </>
  );
}
