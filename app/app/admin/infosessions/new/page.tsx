'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Save } from 'lucide-react';
import { toast } from 'sonner';

import type { Infosession, InfosessionInput } from '@/domain/infosession.model';
import { AdminPageToolbar } from '@/app/admin/components/admin-page-toolbar';
import { Button } from '@/app/components/ui/button';
import { fieldErrorsFromResponse } from '@/app/infosessions/lib/infosession-client';
import { apiPost } from '@/app/lib/api-client';

import { INFOSESSION_FORM_ID, InfosessionForm } from '../components/infosession-form';
import { useInfosessionSaveErrors } from '../components/use-infosession-save-errors';

export default function NewInfosessionPage() {
  const tCommon = useTranslations('admin.common');
  const router = useRouter();
  const saveErrorMessage = useInfosessionSaveErrors();
  const [isSaving, setIsSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  const handleCreate = async (input: InfosessionInput) => {
    setIsSaving(true);
    setServerErrors({});
    try {
      const response = await apiPost('/api/infosessions', input);
      if (!response.ok) {
        const { fieldErrors, code } = await fieldErrorsFromResponse(response);
        setServerErrors(fieldErrors);
        toast.error(saveErrorMessage(code, fieldErrors));
        return;
      }
      const created: Infosession = await response.json();
      toast.success(tCommon('feedback.saveSuccess'));
      router.push(`/app/admin/infosessions/${created.id}`);
    } catch {
      toast.error(tCommon('feedback.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminPageToolbar>
        <Button type="submit" form={INFOSESSION_FORM_ID} disabled={isSaving} variant="outline" size="sm">
          <Save className="size-3.5" />
          {isSaving ? tCommon('status.saving') : tCommon('actions.save')}
        </Button>
      </AdminPageToolbar>
      <InfosessionForm formId={INFOSESSION_FORM_ID} isSubmitting={isSaving} serverErrors={serverErrors} onSubmit={handleCreate} />
    </div>
  );
}
