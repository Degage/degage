'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import type { Infosession, InfosessionInput } from '@/domain/infosession.model';
import { Button } from '@/app/components/ui/button';
import { Skeleton } from '@/app/components/ui/skeleton';
import { apiPost, apiPut } from '@/app/lib/api-client';

import { fieldErrorsFromResponse } from '../lib/infosession-client';
import { useInfosessionLabels } from '../lib/use-infosession-labels';
import { InfosessionForm } from './infosession-form';

type InfosessionEditorProps = {
  id: string | null;
  basePath: string;
  isAdmin: boolean;
};

export function InfosessionEditor({ id, basePath, isAdmin }: InfosessionEditorProps) {
  const router = useRouter();
  const { t } = useInfosessionLabels();
  const [session, setSession] = useState<Infosession | null>(null);
  const [loading, setLoading] = useState(id != null);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void (async () => {
      const response = await fetch(`/api/infosessions/${id}`);
      const view = response.ok ? await response.json() : null;
      if (cancelled) return;
      if (!view?.canManage) setLoadError(true);
      else setSession(view);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSubmit = async (input: InfosessionInput) => {
    setSubmitting(true);
    setFieldErrors({});
    try {
      const response = id ? await apiPut(`/api/infosessions/${id}`, input) : await apiPost('/api/infosessions', input);
      if (!response.ok) {
        const { fieldErrors: errors, code } = await fieldErrorsFromResponse(response);
        setFieldErrors(errors);
        const known: Record<string, string> = {
          infosession_online_overlap: t('errors.onlineOverlap'),
          infosession_capacity_below_enrolled: t('errors.capacityBelowEnrolled'),
          infosession_type_not_allowed: t('errors.typeNotAllowed'),
          infosession_type_locked: t('errors.typeLocked'),
          infosession_invalid_state: t('errors.invalidState'),
        };
        toast.error(code && known[code] ? known[code] : Object.keys(errors).length > 0 ? t('errors.checkFields') : t('feedback.saveError'));
        return;
      }
      const saved: Infosession = await response.json();
      toast.success(t('feedback.saved'));
      router.push(`${basePath}/${saved.id}`);
    } catch {
      toast.error(t('feedback.saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="py-16 text-center">
        <p className="text-destructive font-medium">{t('feedback.loadError')}</p>
        <Button variant="link" onClick={() => router.push(basePath)}>
          {t('actions.back')}
        </Button>
      </div>
    );
  }

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{id ? t('editor.editTitle') : t('editor.newTitle')}</h1>
      <InfosessionForm
        session={session}
        isAdmin={isAdmin}
        isSubmitting={submitting}
        fieldErrors={fieldErrors}
        onSubmit={handleSubmit}
        onCancel={() => router.push(id ? `${basePath}/${id}` : basePath)}
      />
    </div>
  );
}
