'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { Check, ClipboardList, ExternalLink, Info, X } from 'lucide-react';
import { toast } from 'sonner';

import type { Simulation, SimulationStep } from '@/domain/simulation.model';
import { CarOnboarding } from '@/domain/car-onboarding.model';
import { SimulationResultCode, SimulationStepIcon } from '@/domain/simulation.model';
import { apiPost, apiPut } from '@/app/lib/api-client';
import { parseApiErrorMessage } from '@/app/lib/parse-api-error-message';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Skeleton } from '@/app/components/ui/skeleton';

function StepIcon({ status }: { status: SimulationStep['status'] }) {
  switch (status) {
    case SimulationStepIcon.OK:
      return <Check className="size-4 shrink-0 text-green-600" />;
    case SimulationStepIcon.NOT_OK:
      return <X className="size-4 shrink-0 text-red-600" />;
    case SimulationStepIcon.INFO:
      return <Info className="text-muted-foreground size-4 shrink-0" />;
    default:
      return null;
  }
}

function FieldRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-2 text-sm">
      <span className="text-muted-foreground font-medium">{label}</span>
      <span className="font-mono text-sm">{value ?? '—'}</span>
    </div>
  );
}

export default function SimulationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : null;
  const tForm = useTranslations('simulation.form');
  const tCol = useTranslations('admin.simulations.columns');
  const tResult = useTranslations('simulation.resultCode');
  const tDetail = useTranslations('admin.simulations.detailPage');
  const tShared = useTranslations('common');

  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [emailDraft, setEmailDraft] = useState('');
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [emailSaveMessage, setEmailSaveMessage] = useState<'success' | 'error' | 'validation' | null>(null);
  const [isStartingOnboarding, setIsStartingOnboarding] = useState(false);

  const fetchSimulation = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${id}`);
      if (!res.ok) {
        if (res.status === 404) setError('Simulation not found');
        else setError('Failed to load simulation');
        setSimulation(null);
        return;
      }
      const data = await res.json();
      setSimulation(data as Simulation);
    } catch {
      setError('Failed to load simulation');
      setSimulation(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSimulation();
  }, [fetchSimulation]);

  useEffect(() => {
    if (!simulation) return;
    setEmailDraft(simulation.email ?? '');
  }, [simulation]);

  const saveEmail = useCallback(async () => {
    if (!simulation?.id) return;
    setIsSavingEmail(true);
    setEmailSaveMessage(null);
    const trimmed = emailDraft.trim();
    const body = {
      id: simulation.id,
      email: trimmed === '' ? null : trimmed,
    };
    try {
      const res = await apiPut(`/api/simulations/${simulation.id}`, body);
      if (res.status === 204) {
        setEmailSaveMessage('success');
        await fetchSimulation();
        return;
      }
      if (res.status === 400) {
        setEmailSaveMessage('validation');
        return;
      }
      setEmailSaveMessage('error');
    } catch {
      setEmailSaveMessage('error');
    } finally {
      setIsSavingEmail(false);
    }
  }, [simulation, emailDraft, fetchSimulation]);

  const startOnboarding = useCallback(async () => {
    if (!simulation?.id) return;
    setIsStartingOnboarding(true);
    try {
      const response = await apiPost('/api/car-onboardings', {
        simulation: { id: simulation.id },
      });

      if (!response.ok) {
        const message = await parseApiErrorMessage(response, tDetail('startOnboardingError'));
        toast.error(message);
        return;
      }

      const created: CarOnboarding = await response.json();
      if (created.id) {
        router.push(`/app/admin/car-onboardings/${created.id}`);
      } else {
        toast.error(tDetail('startOnboardingError'));
      }
    } catch {
      toast.error(tDetail('startOnboardingError'));
    } finally {
      setIsStartingOnboarding(false);
    }
  }, [simulation, router, tDetail]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 px-3 py-4 md:px-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent className="space-y-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="flex gap-2">
                    <Skeleton className="size-4 shrink-0" />
                    <Skeleton className="h-4 flex-1" />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !simulation) {
    return (
      <div className="flex flex-col gap-4 px-3 py-4 md:px-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/app/admin/simulations">{tDetail('backToSimulations')}</Link>
        </Button>
        <div className="flex flex-col items-center justify-center gap-3 py-12">
          <p className="text-destructive font-medium">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchSimulation}>
            {tDetail('tryAgain')}
          </Button>
        </div>
      </div>
    );
  }

  const createdAt = simulation.createdAt instanceof Date ? simulation.createdAt : simulation.createdAt ? new Date(simulation.createdAt) : null;
  const updatedAt = simulation.updatedAt instanceof Date ? simulation.updatedAt : simulation.updatedAt ? new Date(simulation.updatedAt) : null;
  const showResultEmailBlock =
    simulation.resultCode === SimulationResultCode.CATEGORY_A || simulation.resultCode === SimulationResultCode.CATEGORY_B;

  return (
    <div className="flex flex-col gap-4 px-3 py-4 md:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/app/admin/simulations">{tDetail('backToSimulations')}</Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          {simulation.id ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/app/simulation/${simulation.id}`}>
                <ExternalLink className="size-3.5" />
                {tDetail('openPublicPage')}
              </Link>
            </Button>
          ) : null}
          <Button type="button" size="sm" onClick={() => void startOnboarding()} disabled={isStartingOnboarding || !simulation.id}>
            <ClipboardList className="size-3.5" />
            {isStartingOnboarding ? tDetail('startingOnboarding') : tDetail('startOnboarding')}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tDetail('title')}</CardTitle>
            <CardDescription>
              {tDetail('description')} {tResult(simulation.resultCode)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <FieldRow label={tForm('town')} value={simulation.town?.name ?? simulation.town.id} />
            <FieldRow label={tCol('resultCode')} value={tResult(simulation.resultCode)} />
            <FieldRow label={tForm('brand')} value={simulation.brand?.name ?? simulation.brand.id} />
            <FieldRow label={tForm('fuelType')} value={simulation.fuelType?.name ?? simulation.fuelType.id} />
            <FieldRow
              label={tForm('carType')}
              value={
                simulation.carType?.name ?? simulation.carType?.id ?? (simulation.carTypeOther ? `Other: ${simulation.carTypeOther}` : null)
              }
            />
            <FieldRow label={tCol('carTypeOther')} value={simulation.carTypeOther} />
            <FieldRow label={tCol('mileage')} value={simulation.mileage.toLocaleString()} />
            <FieldRow label={tForm('ownerKmPerYear')} value={simulation.ownerKmPerYear.toLocaleString()} />
            <FieldRow label={tForm('seats')} value={String(simulation.seats)} />
            <FieldRow label={tForm('firstRegistrationDate')} value={simulation.firstRegisteredAt.split('-').reverse().join('-')} />
            <FieldRow label={tForm('isVan')} value={simulation.isVan ? tShared('yes') : tShared('no')} />
            <FieldRow label={tDetail('isPurchased')} value={simulation.isPurchased ? tShared('yes') : tShared('no')} />
            {simulation.isPurchased && <FieldRow label={tCol('isNewCar')} value={simulation.isNewCar ? tShared('yes') : tShared('no')} />}
            <FieldRow
              label={tDetail('purchasePrice')}
              value={simulation.purchasePrice != null ? `€ ${simulation.purchasePrice.toLocaleString()}` : null}
            />
            {simulation.rejectionReason != null && simulation.rejectionReason.trim() !== '' && (
              <FieldRow label={tDetail('rejectionReason')} value={simulation.rejectionReason} />
            )}
            <FieldRow label={tDetail('duration')} value={String(simulation.duration)} />
            {simulation.resultCc != null && <FieldRow label={tDetail('cylinderCc')} value={`${simulation.resultCc} cc`} />}
            {simulation.resultCo2 != null && <FieldRow label={tDetail('co2Emission')} value={`${simulation.resultCo2} g/km`} />}
            {simulation.resultEcoScore != null && <FieldRow label={tDetail('ecoscore')} value={String(simulation.resultEcoScore)} />}
            {simulation.resultEuroNorm != null && <FieldRow label={tDetail('euroNormCode')} value={simulation.resultEuroNorm} />}
            {simulation.resultConsumption != null && (
              <FieldRow label={tDetail('consumption')} value={`${simulation.resultConsumption} L/100km`} />
            )}
            {createdAt && <FieldRow label={tCol('created')} value={format(createdAt, 'dd-MM-yyyy HH:mm')} />}
            {updatedAt && <FieldRow label={tCol('updated')} value={format(updatedAt, 'dd-MM-yyyy HH:mm')} />}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{tDetail('stepsTitle')}</CardTitle>
              <CardDescription>{tDetail('stepsDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
              {simulation.steps && simulation.steps.length > 0 ? (
                <ul className="space-y-2">
                  {simulation.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <StepIcon status={step.status} />
                      <span>{step.message}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">{tDetail('noSteps')}</p>
              )}
            </CardContent>
          </Card>

          {showResultEmailBlock && (
            <Card>
              <CardHeader>
                <CardTitle>{tDetail('emailSectionTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="simulation-result-email">{tDetail('emailLabel')}</Label>
                  <Input
                    id="simulation-result-email"
                    type="email"
                    autoComplete="email"
                    value={emailDraft}
                    onChange={(e) => {
                      setEmailDraft(e.target.value);
                      setEmailSaveMessage(null);
                    }}
                    placeholder="name@example.com"
                  />
                </div>
                <p className="text-muted-foreground text-xs">{tDetail('emailHint')}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="button" size="sm" onClick={() => void saveEmail()} disabled={isSavingEmail || !simulation.id}>
                    {tDetail('saveEmail')}
                  </Button>
                  {emailSaveMessage === 'success' && <span className="text-sm text-green-700">{tDetail('saveSuccess')}</span>}
                  {emailSaveMessage === 'error' && <span className="text-destructive text-sm">{tDetail('saveError')}</span>}
                  {emailSaveMessage === 'validation' && <span className="text-destructive text-sm">{tDetail('validationError')}</span>}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
