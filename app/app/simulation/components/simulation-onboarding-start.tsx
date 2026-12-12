'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import type { SimulationOnboardingStart } from '@/actions/car-onboarding/read-simulation-onboarding-start';
import { apiPost } from '@/app/lib/api-client';
import { authClient } from '@/app/lib/auth';
import { buildSignInUrlWithReturnPath } from '@/app/lib/sign-in-return-path';
import { InlineCopy } from '@/app/components/inline-copy';
import { Button } from '@/app/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';

import { simulationConfirmationPath } from '../simulation-public.constants';
import styles from '../simulation.module.css';

type Props = {
  simulationId: string | null | undefined;
  carOnboardingStart?: SimulationOnboardingStart;
};

export function SimulationOnboardingStart({ simulationId, carOnboardingStart }: Props) {
  const router = useRouter();
  const t = useTranslations('simulationPublic');
  const { data: session, isPending } = authClient.useSession();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(false);
  const [takenAfterConfirm, setTakenAfterConfirm] = useState(false);

  if (simulationId == null || carOnboardingStart == null || isPending) {
    return null;
  }

  const taken = takenAfterConfirm || (session != null && carOnboardingStart.state === 'taken');
  const ownedId = session != null && !taken && carOnboardingStart.state === 'owned' ? carOnboardingStart.onboardingId : null;

  const startOnboarding = async () => {
    setStarting(true);
    setStartError(false);
    try {
      const response = await apiPost('/api/car-onboardings', { simulation: { id: simulationId } });
      if (response.status === 409) {
        setConfirmOpen(false);
        setTakenAfterConfirm(true);
        return;
      }
      if (!response.ok) {
        setStartError(true);
        return;
      }
      const created: { id?: string | null } = await response.json();
      if (!created.id) {
        setStartError(true);
        return;
      }
      setConfirmOpen(false);
      router.push(`/app/car-onboardings/${created.id}`);
    } catch {
      setStartError(true);
    } finally {
      setStarting(false);
    }
  };

  const openNext = () => {
    if (ownedId != null) {
      router.push(`/app/car-onboardings/${ownedId}`);
      return;
    }
    if (session == null) {
      router.push(buildSignInUrlWithReturnPath(simulationConfirmationPath(simulationId)));
      return;
    }
    setStartError(false);
    setConfirmOpen(true);
  };

  const nextLabel =
    ownedId != null ? t('bevestiging.continueOnboarding') : session == null ? t('bevestiging.logInToStart') : t('bevestiging.getStarted');

  return (
    <div className={styles.bevestigingFormCard}>
      <h2 className={styles.bevestigingKoopTitle}>{t('bevestiging.startTitle')}</h2>
      <p className={`${styles.body} ${styles.marginBottom24}`}>
        <InlineCopy>{t('bevestiging.startBody')}</InlineCopy>
      </p>

      {taken ? (
        <p className={`${styles.body} ${styles.marginBottom0}`}>
          <InlineCopy>{t('bevestiging.taken')}</InlineCopy>
        </p>
      ) : (
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={openNext}>
          {nextLabel}
        </button>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('bevestiging.confirmTitle')}</DialogTitle>
            <DialogDescription>{t('bevestiging.confirmBody')}</DialogDescription>
          </DialogHeader>
          {startError && (
            <p className="text-sm text-red-600" role="alert">
              {t('bevestiging.startError')}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={starting} onClick={() => setConfirmOpen(false)}>
              {t('bevestiging.confirmCancel')}
            </Button>
            <Button type="button" disabled={starting} onClick={() => void startOnboarding()}>
              {starting ? t('bevestiging.starting') : t('bevestiging.confirmStart')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
