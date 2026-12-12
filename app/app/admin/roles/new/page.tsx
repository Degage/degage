'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Role } from '@/domain/role.model';
import { Permission } from '@/domain/permission.model';
import { AdminPageToolbar } from '@/app/admin/components/admin-page-toolbar';
import { Button } from '@/app/components/ui/button';
import { apiPost } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';
import { ROLE_FORM_ID, RoleForm } from '../components/role-form';

export default function NewRolePage() {
  const tCommon = useTranslations('admin.common');
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (values: { name: string; description: string; permissions: Permission[] }) => {
    setIsSaving(true);
    try {
      const response = await apiPost('/api/roles', values);
      if (!response.ok) {
        toast.error(await parseApiErrorMessage(response, tCommon('feedback.saveError')));
        return;
      }
      const created = (await response.json()) as Role;
      toast.success(tCommon('feedback.saveSuccess'));
      router.push(`/app/admin/roles/${created.id}`);
    } catch {
      toast.error(tCommon('feedback.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageToolbar>
        <Button type="submit" form={ROLE_FORM_ID} disabled={isSaving} variant="outline" size="sm">
          <Save className="size-3.5" />
          {isSaving ? tCommon('status.saving') : tCommon('actions.save')}
        </Button>
      </AdminPageToolbar>
      <RoleForm isSubmitting={isSaving} onSubmit={handleSave} />
    </div>
  );
}
