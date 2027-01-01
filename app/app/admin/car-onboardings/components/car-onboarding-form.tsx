'use client';

import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { Check, CheckCircle2, ChevronDown, CircleDashed, Lock } from 'lucide-react';
import * as z from 'zod';

import {
  CAR_ONBOARDING_CAR_NAME_MAX_LENGTH,
  CAR_ONBOARDING_ROAD_ASSISTANCE_PLAN_DESCRIPTION_MAX_LENGTH,
  CarOnboarding,
  CarOnboardingCarValueStatus,
  CarOnboardingInPreparationStatus,
  CarOnboardingInfoSessionStatus,
  CarOnboardingInsurerStatus,
  CarOnboardingRoadAssistancePlanStatus,
  carOnboardingCarNameSchema,
  isCarInfoSectionComplete,
  isInfoSessionSectionComplete,
  isInsurerContractStartedInFuture,
  isInsurerContractStartedWithinLastYear,
  isInsurerSectionComplete,
  isPlayConnectorSectionComplete,
  isRoadAssistancePlanSectionComplete,
  isShareStartSectionComplete,
  isUserInfoSectionComplete,
} from '@/domain/car-onboarding.model';
import { type CalendarDate, calendarDateToday, startOfCalendarMonth } from '@/domain/calendar-date';
import { ContractStatus } from '@/domain/contract.model';
import { apiGet } from '@/app/lib/api-client';
import { formatInfosessionScheduledAt } from '@/app/lib/play-infosession-format';
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from '@/app/components/ui/field';
import { Button } from '@/app/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/app/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { AdminDateFieldControl } from '@/app/components/form/admin-date-field-control';
import { AdminNumberFieldControl } from '@/app/components/form/admin-number-field-control';
import { AdminSearchableSelectField } from '@/app/components/form/admin-searchable-select-field';
import { AdminSelectFieldControl } from '@/app/components/form/admin-select-field-control';
import { AdminSwitchFieldControl } from '@/app/components/form/admin-switch-field-control';
import { AdminTextFieldControl } from '@/app/components/form/admin-text-field-control';
import { AdminTextareaFieldControl } from '@/app/components/form/admin-textarea-field-control';
import { AdminRegistrationCertificateField } from './admin-registration-certificate-field';
import { CarOnboardingSubprocessFlow, type SubprocessFlowStep } from './car-onboarding-subprocess-flow';

export const CAR_ONBOARDING_FORM_ID = 'car-onboarding-editor-form';

type ExistingRoadAssistanceChoice = '' | 'yes' | 'no';

const toExistingRoadAssistanceChoice = (value: boolean | null): ExistingRoadAssistanceChoice => {
  if (value === true) return 'yes';
  if (value === false) return 'no';
  return '';
};

const fromExistingRoadAssistanceChoice = (value: string): boolean | null => {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  return null;
};

export const CAR_ONBOARDING_PREPARATION_TAB_IDS = [
  'owner',
  'infoSession',
  'userInfo',
  'carInfo',
  'insurer',
  'roadAssistancePlan',
  'carValue',
  'shareStart',
  'finalize',
] as const;

export const CAR_ONBOARDING_ONBOARDING_TAB_IDS = ['contract', 'adminHandoff'] as const;

export const CAR_ONBOARDING_TAB_IDS = [...CAR_ONBOARDING_PREPARATION_TAB_IDS, ...CAR_ONBOARDING_ONBOARDING_TAB_IDS] as const;
export type CarOnboardingTabId = (typeof CAR_ONBOARDING_TAB_IDS)[number];
export type CarOnboardingOnboardingTabId = (typeof CAR_ONBOARDING_ONBOARDING_TAB_IDS)[number];

export const parseCarOnboardingTab = (tab: string | null): CarOnboardingTabId => {
  if (tab === 'playConnector') return 'owner';
  return CAR_ONBOARDING_TAB_IDS.includes(tab as CarOnboardingTabId) ? (tab as CarOnboardingTabId) : 'owner';
};

const isOnboardingPhaseTab = (tab: CarOnboardingTabId): tab is CarOnboardingOnboardingTabId => {
  return (CAR_ONBOARDING_ONBOARDING_TAB_IDS as readonly string[]).includes(tab);
};

const NONE = 'none';
const CAR_TYPE_OTHER = '__other__';

interface CarOnboardingFormProps {
  initialCarOnboarding: CarOnboarding;
  formId?: string;
  isSubmitting?: boolean;
  activeTab: CarOnboardingTabId;
  onTabChange: (tab: CarOnboardingTabId) => void;
  onSubmit: (row: CarOnboarding) => Promise<void>;
  onOverruleCarValueAgreement?: () => Promise<void>;
  onConfirmInfoSession?: () => Promise<void>;
  onStartCarOnboarding?: () => Promise<void>;
  onUnlockPreparation?: () => Promise<void>;
  onClearPreparationConfirmation?: () => Promise<void>;
  onSyncAutofiche?: () => Promise<void>;
  onSyncGsheet?: () => Promise<void>;
  onStartContract?: () => Promise<void>;
  onResendContract?: () => Promise<void>;
  onOpenContractDocument?: () => Promise<void>;
  onUploadRegistrationCertificate?: (side: 'front' | 'back', file: File) => Promise<void>;
  onDownloadRegistrationCertificate?: (side: 'front' | 'back') => Promise<void>;
  onUploadInspectionCertificate?: (file: File) => Promise<void>;
  onDownloadInspectionCertificate?: () => Promise<void>;
  onUploadPinkForm?: (file: File) => Promise<void>;
  onDownloadPinkForm?: () => Promise<void>;
  onUploadProofOfPurchase?: (file: File) => Promise<void>;
  onDownloadProofOfPurchase?: () => Promise<void>;
}

interface FormValues {
  street: string;
  houseNumber: string;
  townId: string;
  townName: string;
  phone: string;
  brandId: string;
  brandName: string;
  fuelTypeId: string;
  fuelTypeName: string;
  carTypeId: string;
  carTypeName: string;
  carTypeOther: string;
  vin: string;
  plate: string;
  mileage: string;
  seats: string;
  firstRegisteredAt: string;
  isVan: boolean;
  isPurchased: boolean;
  isNewCar: boolean;
  purchasePrice: string;
  proofOfPurchasePrice: string;
  depreciationCostKm: string;
  carValue: string;
  carValueCounterProposal: string;
  carValueCounterProposalMessage: string;
  insurerId: string;
  insurerName: string;
  insurerContractStartedAt: string;
  insurerAnnouncedPriceIncrease: boolean;
  hasInsuranceContract: boolean;
  hasExistingRoadAssistancePlan: ExistingRoadAssistanceChoice;
  existingRoadAssistancePlanEndDate: string;
  roadAssistancePlanDescription: string;
  roadAssistancePlanId: string;
  roadAssistancePlanName: string;
  carName: string;
  shareStartDate: string;
  ownerId: string;
  ownerName: string;
}

const getInitialState = (row: CarOnboarding): FormValues => {
  const hasOtherCarType = Boolean(row.carTypeOther?.trim()) && row.carType == null;
  return {
    street: row.street ?? '',
    houseNumber: row.houseNumber ?? '',
    townId: row.town?.id ?? NONE,
    townName: row.town?.name ?? '',
    phone: row.phone ?? '',
    brandId: row.brand?.id ?? NONE,
    brandName: row.brand?.name ?? '',
    fuelTypeId: row.fuelType?.id ?? NONE,
    fuelTypeName: row.fuelType?.name ?? '',
    carTypeId: hasOtherCarType ? CAR_TYPE_OTHER : (row.carType?.id ?? NONE),
    carTypeName: row.carType?.name ?? '',
    carTypeOther: row.carTypeOther ?? '',
    vin: row.vin ?? '',
    plate: row.plate ?? '',
    mileage: String(row.mileage),
    seats: String(row.seats),
    firstRegisteredAt: row.firstRegisteredAt ?? '',
    isVan: row.isVan,
    isPurchased: row.isPurchased,
    isNewCar: row.isNewCar,
    purchasePrice: String(row.purchasePrice),
    proofOfPurchasePrice: String(row.proofOfPurchasePrice),
    depreciationCostKm: String(row.depreciationCostKm),
    carValue: String(row.carValue),
    carValueCounterProposal: String(row.carValueCounterProposal),
    carValueCounterProposalMessage: row.carValueCounterProposalMessage ?? '',
    insurerId: row.insurer?.id ?? NONE,
    insurerName: row.insurer?.name ?? '',
    insurerContractStartedAt: row.insurerContractStartedAt ?? '',
    insurerAnnouncedPriceIncrease: row.insurerAnnouncedPriceIncrease,
    hasInsuranceContract: row.hasInsuranceContract,
    hasExistingRoadAssistancePlan: toExistingRoadAssistanceChoice(row.hasExistingRoadAssistancePlan),
    existingRoadAssistancePlanEndDate: row.existingRoadAssistancePlanEndDate ?? '',
    roadAssistancePlanDescription: row.roadAssistancePlanDescription ?? '',
    roadAssistancePlanId: row.roadAssistancePlan?.id ?? NONE,
    roadAssistancePlanName: row.roadAssistancePlan?.name ?? '',
    carName: row.carName ?? '',
    shareStartDate: row.shareStartDate ?? '',
    ownerId: row.owner?.id ?? NONE,
    ownerName: row.owner?.name ?? '',
  };
};

const createSchema = (tCommon: (key: string) => string, savedInsurerContractStartedAt: CalendarDate | null) =>
  z.object({
    street: z.string(),
    houseNumber: z.string(),
    townId: z.string(),
    townName: z.string(),
    phone: z.string(),
    brandId: z.string(),
    brandName: z.string(),
    fuelTypeId: z.string(),
    fuelTypeName: z.string(),
    carTypeId: z.string(),
    carTypeName: z.string(),
    carTypeOther: z.string(),
    vin: z.string(),
    plate: z.string(),
    mileage: z.string().refine((v) => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0), tCommon('validation.nonNegativeInteger')),
    seats: z.string().refine((v) => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0), tCommon('validation.nonNegativeInteger')),
    firstRegisteredAt: z.string(),
    isVan: z.boolean(),
    isPurchased: z.boolean(),
    isNewCar: z.boolean(),
    purchasePrice: z.string().refine((v) => v === '' || Number(v) >= 0, tCommon('validation.nonNegativeNumber')),
    proofOfPurchasePrice: z.string().refine((v) => v === '' || Number(v) >= 0, tCommon('validation.nonNegativeNumber')),
    depreciationCostKm: z.string().refine((v) => v === '' || Number(v) >= 0, tCommon('validation.nonNegativeNumber')),
    carValue: z.string().refine((v) => v === '' || Number(v) >= 0, tCommon('validation.nonNegativeNumber')),
    carValueCounterProposal: z.string(),
    carValueCounterProposalMessage: z.string(),
    insurerId: z.string(),
    insurerName: z.string(),
    insurerContractStartedAt: z
      .string()
      .refine(
        (v) => v === '' || v === savedInsurerContractStartedAt || !isInsurerContractStartedInFuture(v),
        tCommon('validation.dateNotInFuture'),
      ),
    insurerAnnouncedPriceIncrease: z.boolean(),
    hasInsuranceContract: z.boolean(),
    hasExistingRoadAssistancePlan: z.enum(['', 'yes', 'no']),
    existingRoadAssistancePlanEndDate: z.string(),
    roadAssistancePlanDescription: z.string().max(CAR_ONBOARDING_ROAD_ASSISTANCE_PLAN_DESCRIPTION_MAX_LENGTH),
    roadAssistancePlanId: z.string(),
    roadAssistancePlanName: z.string(),
    carName: z.string(),
    shareStartDate: z.string(),
    ownerId: z.string(),
    ownerName: z.string(),
  });

const toIdName = (id: string, name: string) => (id && id !== NONE ? { id, name: name.trim() || id } : null);

function PreparationStatusIcon({ status }: { status: CarOnboardingInPreparationStatus }) {
  switch (status) {
    case CarOnboardingInPreparationStatus.READY:
      return <CheckCircle2 className="size-3.5 shrink-0 text-green-600" aria-hidden />;
    case CarOnboardingInPreparationStatus.LOCKED:
      return <Lock className="text-muted-foreground size-3.5 shrink-0" aria-hidden />;
    default:
      return <CircleDashed className="text-muted-foreground size-3.5 shrink-0" aria-hidden />;
  }
}

type CarOnboardingStepTabCompletion = {
  playConnector: boolean;
  infoSession: boolean;
  userInfo: boolean;
  carInfo: boolean;
  insurer: boolean;
  roadAssistancePlan: boolean;
  carValue: boolean;
  shareStart: boolean;
  preparationLocked: boolean;
};

function CarOnboardingPhaseTitle({ children }: { children: ReactNode }) {
  return <p className="text-foreground flex items-center gap-1.5 px-1 text-sm font-semibold">{children}</p>;
}

function CarOnboardingPreparationTitle({
  preparationStatus,
  t,
}: {
  preparationStatus: CarOnboardingInPreparationStatus;
  t: ReturnType<typeof useTranslations<'admin.carOnboardings'>>;
}) {
  return (
    <CarOnboardingPhaseTitle>
      <span>{t('tabs.preparationTitle')}</span>
      <span className="inline-flex shrink-0" title={t(`preparationStatus.${preparationStatus}`)}>
        <PreparationStatusIcon status={preparationStatus} />
      </span>
    </CarOnboardingPhaseTitle>
  );
}

function CarOnboardingPreparationTabsList({
  completion,
  t,
}: {
  completion: CarOnboardingStepTabCompletion;
  t: ReturnType<typeof useTranslations<'admin.carOnboardings'>>;
}) {
  return (
    <TabsList variant="line" className="h-fit w-full">
      <TabsTrigger value="owner" className="gap-1.5">
        {t('tabs.owner')}
        {completion.playConnector ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="infoSession" className="gap-1.5">
        {t('tabs.infoSession')}
        {completion.infoSession ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="userInfo" className="gap-1.5">
        {t('tabs.userInfo')}
        {completion.userInfo ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="carInfo" className="gap-1.5">
        {t('tabs.carInfo')}
        {completion.carInfo ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="insurer" className="gap-1.5">
        {t('tabs.insurer')}
        {completion.insurer ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="roadAssistancePlan" className="gap-1.5">
        {t('tabs.roadAssistancePlan')}
        {completion.roadAssistancePlan ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="carValue" className="gap-1.5">
        {t('tabs.carValue')}
        {completion.carValue ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="shareStart" className="gap-1.5">
        {t('tabs.shareStart')}
        {completion.shareStart ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
      <TabsTrigger value="finalize" className="gap-1.5">
        {t('tabs.finalize')}
        {completion.preparationLocked ? <Check className="text-primary size-3.5 shrink-0" aria-hidden /> : null}
      </TabsTrigger>
    </TabsList>
  );
}

function CarOnboardingOnboardingTabsList({ t }: { t: ReturnType<typeof useTranslations<'admin.carOnboardings'>> }) {
  return (
    <TabsList variant="line" className="h-fit w-full">
      <TabsTrigger value="contract" className="gap-1.5">
        {t('tabs.contract')}
      </TabsTrigger>
      <TabsTrigger value="adminHandoff" className="gap-1.5">
        {t('tabs.adminHandoff')}
      </TabsTrigger>
    </TabsList>
  );
}

function CarOnboardingPhaseNav({
  completion,
  preparationStatus,
  t,
}: {
  completion: CarOnboardingStepTabCompletion;
  preparationStatus: CarOnboardingInPreparationStatus;
  t: ReturnType<typeof useTranslations<'admin.carOnboardings'>>;
}) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <CarOnboardingPreparationTitle preparationStatus={preparationStatus} t={t} />
        <CarOnboardingPreparationTabsList completion={completion} t={t} />
      </div>
      <div className="flex flex-col gap-2">
        <CarOnboardingPhaseTitle>
          <span>{t('tabs.onboardingTitle')}</span>
        </CarOnboardingPhaseTitle>
        <CarOnboardingOnboardingTabsList t={t} />
      </div>
    </>
  );
}

export function CarOnboardingForm({
  initialCarOnboarding,
  formId = CAR_ONBOARDING_FORM_ID,
  isSubmitting = false,
  activeTab,
  onTabChange,
  onSubmit,
  onOverruleCarValueAgreement,
  onConfirmInfoSession,
  onStartCarOnboarding,
  onUnlockPreparation,
  onClearPreparationConfirmation,
  onSyncAutofiche,
  onSyncGsheet,
  onStartContract,
  onResendContract,
  onOpenContractDocument,
  onUploadRegistrationCertificate,
  onDownloadRegistrationCertificate,
  onUploadInspectionCertificate,
  onDownloadInspectionCertificate,
  onUploadPinkForm,
  onDownloadPinkForm,
  onUploadProofOfPurchase,
  onDownloadProofOfPurchase,
}: CarOnboardingFormProps) {
  const t = useTranslations('admin.carOnboardings');
  const tCommon = useTranslations('admin.common');
  const tShared = useTranslations('common');
  const tContracts = useTranslations('admin.contracts');
  const locale = useLocale();
  const [isOverruleDialogOpen, setIsOverruleDialogOpen] = useState(false);
  const [isOverruling, setIsOverruling] = useState(false);
  const [isConfirmInfoSessionDialogOpen, setIsConfirmInfoSessionDialogOpen] = useState(false);
  const [isConfirmingInfoSession, setIsConfirmingInfoSession] = useState(false);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isUnlockDialogOpen, setIsUnlockDialogOpen] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isClearConfirmationDialogOpen, setIsClearConfirmationDialogOpen] = useState(false);
  const [isClearingConfirmation, setIsClearingConfirmation] = useState(false);
  const [isSyncAutoficheDialogOpen, setIsSyncAutoficheDialogOpen] = useState(false);
  const [isSyncingAutofiche, setIsSyncingAutofiche] = useState(false);
  const [isSyncGsheetDialogOpen, setIsSyncGsheetDialogOpen] = useState(false);
  const [isSyncingGsheet, setIsSyncingGsheet] = useState(false);
  const [isStartingContract, setIsStartingContract] = useState(false);
  const [isResendingContract, setIsResendingContract] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [carNameAvailability, setCarNameAvailability] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const carNameRequestIdRef = useRef(0);
  const schema = useMemo(
    () => createSchema(tCommon, initialCarOnboarding.insurerContractStartedAt),
    [tCommon, initialCarOnboarding.insurerContractStartedAt],
  );
  const initialState = useMemo(() => getInitialState(initialCarOnboarding), [initialCarOnboarding]);
  const initialStateKey = useMemo(() => JSON.stringify(initialState), [initialState]);
  const lastResetKeyRef = useRef<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialState,
  });

  const hasOtherCarType = Boolean(initialCarOnboarding.carTypeOther?.trim()) && initialCarOnboarding.carType == null;
  const brandId = form.watch('brandId');
  const fuelTypeId = form.watch('fuelTypeId');
  const carTypeQueryParams = useMemo(
    () => (brandId && brandId !== NONE && fuelTypeId && fuelTypeId !== NONE ? { brandId, fuelTypeId, isActive: 'true' } : undefined),
    [brandId, fuelTypeId],
  );

  const clearCarTypeSelection = () => {
    form.setValue('carTypeId', NONE, { shouldValidate: true });
    form.setValue('carTypeName', '', { shouldValidate: true });
  };

  const watchedValues = form.watch();

  useEffect(() => {
    const carName = watchedValues.carName ?? '';
    const onboardingId = initialCarOnboarding.id;
    if (!onboardingId) return;

    const parsed = carOnboardingCarNameSchema.safeParse(carName);
    if (!parsed.success) {
      setCarNameAvailability(carName.trim() === '' ? 'idle' : 'invalid');
      return;
    }

    if (initialCarOnboarding.carName != null && initialCarOnboarding.carName.toLowerCase() === parsed.data.toLowerCase()) {
      setCarNameAvailability('available');
      return;
    }

    setCarNameAvailability('checking');
    const requestId = ++carNameRequestIdRef.current;
    const timeoutId = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await apiGet(
            `/api/car-onboardings/${onboardingId}/car-name-availability?carName=${encodeURIComponent(parsed.data)}`,
          );
          if (requestId !== carNameRequestIdRef.current) return;
          if (!response.ok) {
            setCarNameAvailability('idle');
            return;
          }
          const body = (await response.json()) as { available?: boolean };
          if (requestId !== carNameRequestIdRef.current) return;
          setCarNameAvailability(body.available === true ? 'available' : 'taken');
        } catch {
          if (requestId !== carNameRequestIdRef.current) return;
          setCarNameAvailability('idle');
        }
      })();
    }, 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [watchedValues.carName, initialCarOnboarding.carName, initialCarOnboarding.id]);

  const savedOwnerId = initialCarOnboarding.owner?.id ?? NONE;
  const playConnectorComplete = isPlayConnectorSectionComplete(initialCarOnboarding);
  const infoSessionComplete = isInfoSessionSectionComplete(initialCarOnboarding);
  const userInfoComplete = isUserInfoSectionComplete({
    street: watchedValues.street.trim() || null,
    houseNumber: watchedValues.houseNumber.trim() || null,
    town: watchedValues.townId !== NONE ? { id: watchedValues.townId } : null,
    phone: watchedValues.phone.trim() || null,
  });
  const carInfoComplete = isCarInfoSectionComplete({
    brand: watchedValues.brandId !== NONE ? { id: watchedValues.brandId } : null,
    fuelType: watchedValues.fuelTypeId !== NONE ? { id: watchedValues.fuelTypeId } : null,
    carType:
      hasOtherCarType || watchedValues.carTypeId === NONE || watchedValues.carTypeId === CAR_TYPE_OTHER
        ? null
        : { id: watchedValues.carTypeId },
    carTypeOther: hasOtherCarType || watchedValues.carTypeId === CAR_TYPE_OTHER ? watchedValues.carTypeOther.trim() || null : null,
    isPurchased: watchedValues.isPurchased,
    isNewCar: watchedValues.isNewCar,
    firstRegisteredAt: watchedValues.firstRegisteredAt || null,
    registrationCertificateFront: initialCarOnboarding.registrationCertificateFront,
    registrationCertificateBack: initialCarOnboarding.registrationCertificateBack,
    inspectionCertificate: initialCarOnboarding.inspectionCertificate,
    pinkForm: initialCarOnboarding.pinkForm,
    proofOfPurchase: initialCarOnboarding.proofOfPurchase,
  });
  const insurerComplete = isInsurerSectionComplete({
    insurerStatus: !watchedValues.hasInsuranceContract
      ? CarOnboardingInsurerStatus.NOT_APPLICABLE
      : watchedValues.insurerId !== NONE && watchedValues.insurerContractStartedAt.trim() !== ''
        ? CarOnboardingInsurerStatus.READY
        : CarOnboardingInsurerStatus.TODO,
  });
  const hasExistingRoadAssistancePlan = fromExistingRoadAssistanceChoice(watchedValues.hasExistingRoadAssistancePlan);
  const roadAssistancePlanComplete = isRoadAssistancePlanSectionComplete({
    roadAssistancePlanStatus:
      hasExistingRoadAssistancePlan == null ||
      (hasExistingRoadAssistancePlan &&
        (watchedValues.existingRoadAssistancePlanEndDate.trim() === '' || watchedValues.roadAssistancePlanDescription.trim() === ''))
        ? CarOnboardingRoadAssistancePlanStatus.TODO
        : CarOnboardingRoadAssistancePlanStatus.READY,
  });
  const carValueComplete = initialCarOnboarding.isPurchased || initialCarOnboarding.carValueStatus === CarOnboardingCarValueStatus.RESOLVED;
  const shareStartComplete = isShareStartSectionComplete({
    shareStartDate: watchedValues.shareStartDate || null,
    carName: watchedValues.carName.trim() === '' ? null : watchedValues.carName,
  });
  const preparationReady = initialCarOnboarding.statusInPreparation === CarOnboardingInPreparationStatus.READY;
  const preparationLocked = initialCarOnboarding.statusInPreparation === CarOnboardingInPreparationStatus.LOCKED;
  const stepTabCompletion = useMemo(
    (): CarOnboardingStepTabCompletion => ({
      playConnector: playConnectorComplete,
      infoSession: infoSessionComplete,
      userInfo: userInfoComplete,
      carInfo: carInfoComplete,
      insurer: insurerComplete,
      roadAssistancePlan: roadAssistancePlanComplete,
      carValue: carValueComplete,
      shareStart: shareStartComplete,
      preparationLocked,
    }),
    [
      playConnectorComplete,
      infoSessionComplete,
      userInfoComplete,
      carInfoComplete,
      insurerComplete,
      roadAssistancePlanComplete,
      carValueComplete,
      shareStartComplete,
      preparationLocked,
    ],
  );

  const userInfoFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: 'todo', label: t('subprocess.userInfo.todo') },
      { id: 'ready', label: t('subprocess.userInfo.ready') },
    ],
    [t],
  );

  const playConnectorFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: 'todo', label: t('subprocess.playConnector.todo') },
      { id: 'ready', label: t('subprocess.playConnector.ready') },
    ],
    [t],
  );

  const infoSessionFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: CarOnboardingInfoSessionStatus.TODO, label: t('subprocess.infoSession.todo') },
      { id: CarOnboardingInfoSessionStatus.ENROLLED, label: t('subprocess.infoSession.enrolled') },
      { id: CarOnboardingInfoSessionStatus.DONE, label: t('subprocess.infoSession.done') },
    ],
    [t],
  );

  const carInfoFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: 'todo', label: t('subprocess.carInfo.todo') },
      { id: 'ready', label: t('subprocess.carInfo.ready') },
    ],
    [t],
  );

  const insurerFlowSteps = useMemo((): SubprocessFlowStep[] => {
    if (!watchedValues.hasInsuranceContract) {
      return [{ id: CarOnboardingInsurerStatus.NOT_APPLICABLE, label: t('subprocess.insurer.notApplicable') }];
    }
    return [
      { id: CarOnboardingInsurerStatus.TODO, label: t('subprocess.insurer.todo') },
      { id: CarOnboardingInsurerStatus.READY, label: t('subprocess.insurer.ready') },
    ];
  }, [t, watchedValues.hasInsuranceContract]);

  const insurerFlowCurrent = !watchedValues.hasInsuranceContract
    ? CarOnboardingInsurerStatus.NOT_APPLICABLE
    : insurerComplete
      ? CarOnboardingInsurerStatus.READY
      : CarOnboardingInsurerStatus.TODO;

  const roadAssistancePlanFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: CarOnboardingRoadAssistancePlanStatus.TODO, label: t('subprocess.roadAssistancePlan.todo') },
      { id: CarOnboardingRoadAssistancePlanStatus.READY, label: t('subprocess.roadAssistancePlan.ready') },
    ],
    [t],
  );

  const roadAssistancePlanFlowCurrent = roadAssistancePlanComplete
    ? CarOnboardingRoadAssistancePlanStatus.READY
    : CarOnboardingRoadAssistancePlanStatus.TODO;

  const carValueFlowSteps = useMemo(
    (): SubprocessFlowStep[] => [
      { id: CarOnboardingCarValueStatus.TODO, label: t('subprocess.carValue.todo') },
      { id: CarOnboardingCarValueStatus.PROPOSAL, label: t('subprocess.carValue.proposal') },
      { id: CarOnboardingCarValueStatus.COUNTER, label: t('subprocess.carValue.counter') },
      { id: CarOnboardingCarValueStatus.RESOLVED, label: t('subprocess.carValue.resolved') },
    ],
    [t],
  );

  useEffect(() => {
    if (lastResetKeyRef.current === initialStateKey) return;
    form.reset(initialState);
    lastResetKeyRef.current = initialStateKey;
  }, [form, initialState, initialStateKey]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const payload: CarOnboarding = {
      ...initialCarOnboarding,
      street: values.street.trim() || null,
      houseNumber: values.houseNumber.trim() || null,
      town: toIdName(values.townId, values.townName),
      phone: values.phone.trim() || null,
      brand: toIdName(values.brandId, values.brandName),
      fuelType: toIdName(values.fuelTypeId, values.fuelTypeName),
      carType:
        hasOtherCarType || values.carTypeId === NONE || values.carTypeId === CAR_TYPE_OTHER
          ? null
          : toIdName(values.carTypeId, values.carTypeName),
      carTypeOther: hasOtherCarType ? initialCarOnboarding.carTypeOther : null,
      vin: values.vin.trim() || null,
      plate: values.plate.trim() || null,
      mileage: values.mileage === '' ? 0 : Number(values.mileage),
      seats: values.seats === '' ? 0 : Number(values.seats),
      firstRegisteredAt: values.firstRegisteredAt || null,
      isVan: values.isVan,
      isPurchased: values.isPurchased,
      isNewCar: values.isNewCar,
      purchasePrice: values.purchasePrice === '' ? 0 : Number(values.purchasePrice),
      proofOfPurchasePrice: values.proofOfPurchasePrice === '' ? 0 : Number(values.proofOfPurchasePrice),
      depreciationCostKm: values.depreciationCostKm === '' ? 0 : Number(values.depreciationCostKm),
      carValue: values.carValue === '' ? 0 : Number(values.carValue),
      carValueCounterProposal: initialCarOnboarding.carValueCounterProposal,
      carValueCounterProposalMessage: initialCarOnboarding.carValueCounterProposalMessage,
      insurer: !values.hasInsuranceContract ? null : toIdName(values.insurerId, values.insurerName),
      insurerContractStartedAt: (values.hasInsuranceContract && values.insurerContractStartedAt) || null,
      insurerAnnouncedPriceIncrease: values.insurerAnnouncedPriceIncrease,
      hasInsuranceContract: values.hasInsuranceContract,
      hasExistingRoadAssistancePlan: fromExistingRoadAssistanceChoice(values.hasExistingRoadAssistancePlan),
      existingRoadAssistancePlanEndDate: (values.hasExistingRoadAssistancePlan === 'yes' && values.existingRoadAssistancePlanEndDate) || null,
      roadAssistancePlanDescription:
        values.hasExistingRoadAssistancePlan !== 'yes' || values.roadAssistancePlanDescription.trim() === ''
          ? null
          : values.roadAssistancePlanDescription.trim(),
      roadAssistancePlan: toIdName(values.roadAssistancePlanId, values.roadAssistancePlanName),
      carName: values.carName.trim() === '' ? null : values.carName.trim(),
      shareStartDate: values.shareStartDate === '' ? null : startOfCalendarMonth(values.shareStartDate),
      owner: toIdName(values.ownerId, values.ownerName),
    };
    await onSubmit(payload);
  });

  const handleOverruleConfirm = async () => {
    if (!onOverruleCarValueAgreement) return;
    setIsOverruling(true);
    try {
      await onOverruleCarValueAgreement();
      setIsOverruleDialogOpen(false);
    } finally {
      setIsOverruling(false);
    }
  };

  const handleConfirmInfoSessionConfirm = async () => {
    if (!onConfirmInfoSession) return;
    setIsConfirmingInfoSession(true);
    try {
      await onConfirmInfoSession();
      setIsConfirmInfoSessionDialogOpen(false);
    } finally {
      setIsConfirmingInfoSession(false);
    }
  };

  const handleStartConfirm = async () => {
    if (!onStartCarOnboarding) return;
    setIsStarting(true);
    try {
      await onStartCarOnboarding();
      setIsStartDialogOpen(false);
    } finally {
      setIsStarting(false);
    }
  };

  const handleUnlockConfirm = async () => {
    if (!onUnlockPreparation) return;
    setIsUnlocking(true);
    try {
      await onUnlockPreparation();
      setIsUnlockDialogOpen(false);
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleClearConfirmationConfirm = async () => {
    if (!onClearPreparationConfirmation) return;
    setIsClearingConfirmation(true);
    try {
      await onClearPreparationConfirmation();
      setIsClearConfirmationDialogOpen(false);
    } finally {
      setIsClearingConfirmation(false);
    }
  };

  const handleSyncAutofiche = async () => {
    if (!onSyncAutofiche) return;
    setIsSyncingAutofiche(true);
    try {
      await onSyncAutofiche();
      setIsSyncAutoficheDialogOpen(false);
    } finally {
      setIsSyncingAutofiche(false);
    }
  };

  const handleSyncGsheet = async () => {
    if (!onSyncGsheet) return;
    setIsSyncingGsheet(true);
    try {
      await onSyncGsheet();
      setIsSyncGsheetDialogOpen(false);
    } finally {
      setIsSyncingGsheet(false);
    }
  };

  const preparationConfirmed = initialCarOnboarding.preparationConfirmedAt != null;

  const showOverruleButton =
    onOverruleCarValueAgreement != null && initialCarOnboarding.carValueStatus !== CarOnboardingCarValueStatus.RESOLVED;

  const showConfirmInfoSessionButton =
    onConfirmInfoSession != null && initialCarOnboarding.infoSessionStatus !== CarOnboardingInfoSessionStatus.DONE;

  const formatInfoSessionDate = (value: Date | string | null): string => {
    if (value == null) return '—';
    return formatInfosessionScheduledAt(value, locale);
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="px-4 py-6 md:px-6 md:py-8">
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          onTabChange(parseCarOnboardingTab(value));
          setMobileNavOpen(false);
        }}
        orientation="vertical"
        className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8"
      >
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-64">
          <Collapsible open={mobileNavOpen} onOpenChange={setMobileNavOpen} className="group/mobile-nav sm:hidden">
            <CollapsibleTrigger
              className="border-border bg-muted/40 hover:bg-muted/60 flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-medium"
              aria-label={t('tabs.mobileNavToggle', {
                section: t(isOnboardingPhaseTab(activeTab) ? 'tabs.onboardingTitle' : 'tabs.preparationTitle'),
                step: t(`tabs.${activeTab}`),
              })}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="text-muted-foreground shrink-0">
                  {t(isOnboardingPhaseTab(activeTab) ? 'tabs.onboardingTitle' : 'tabs.preparationTitle')}
                </span>
                <span className="text-muted-foreground shrink-0" aria-hidden>
                  ·
                </span>
                <span className="truncate">{t(`tabs.${activeTab}`)}</span>
                {isOnboardingPhaseTab(activeTab) ? null : (
                  <span className="inline-flex shrink-0" title={t(`preparationStatus.${initialCarOnboarding.statusInPreparation}`)}>
                    <PreparationStatusIcon status={initialCarOnboarding.statusInPreparation} />
                  </span>
                )}
              </span>
              <ChevronDown className="text-muted-foreground size-4 shrink-0 transition-transform group-data-[state=open]/mobile-nav:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent className="flex flex-col gap-6 pt-2">
              <CarOnboardingPhaseNav completion={stepTabCompletion} preparationStatus={initialCarOnboarding.statusInPreparation} t={t} />
            </CollapsibleContent>
          </Collapsible>

          <div className="hidden flex-col gap-6 sm:flex">
            <CarOnboardingPhaseNav completion={stepTabCompletion} preparationStatus={initialCarOnboarding.statusInPreparation} t={t} />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <TabsContent value="owner" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.owner')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={playConnectorFlowSteps} currentStepId={playConnectorComplete ? 'ready' : 'todo'} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="ownerId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSearchableSelectField
                      label={t('columns.owner')}
                      value={field.value}
                      selectedLabel={field.value === NONE ? undefined : form.watch('ownerName') || undefined}
                      onValueChange={(id, option) => {
                        field.onChange(id);
                        form.setValue('ownerName', id === NONE ? '' : option.name, { shouldValidate: true });
                      }}
                      apiPath="users"
                      appendOptions={[{ id: NONE, name: t('form.none') }]}
                      placeholder={t('form.placeholders.owner')}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {watchedValues.ownerId === savedOwnerId ? (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{t('columns.ownerHasPlayConnector')}</p>
                    <p className="text-muted-foreground text-sm">
                      {initialCarOnboarding.owner?.hasPlayConnector ? tShared('yes') : tShared('no')}
                    </p>
                  </div>
                ) : (
                  <FieldDescription>{t('form.ownerPlayConnectorPendingSave')}</FieldDescription>
                )}
                <FieldDescription>{t('form.playConnectorHint')}</FieldDescription>
              </FieldGroup>
            </FieldSet>
          </TabsContent>
          <TabsContent value="infoSession" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.infoSession')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={infoSessionFlowSteps} currentStepId={initialCarOnboarding.infoSessionStatus} />
              </div>
              <FieldGroup className="gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.infoSessionDate')}</p>
                  <p className="text-muted-foreground text-sm">{formatInfoSessionDate(initialCarOnboarding.infoSessionDate)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.infoSessionPcId')}</p>
                  <p className="text-muted-foreground text-sm">{initialCarOnboarding.infoSessionPcId?.trim() || '—'}</p>
                </div>
                <FieldDescription>{t('form.infoSessionHint')}</FieldDescription>
                {showConfirmInfoSessionButton ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsConfirmInfoSessionDialogOpen(true)}
                    disabled={isSubmitting || isConfirmingInfoSession}
                  >
                    {t('form.confirmInfoSession')}
                  </Button>
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>
          <TabsContent value="userInfo" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.userInfo')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={userInfoFlowSteps} currentStepId={userInfoComplete ? 'ready' : 'todo'} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="street"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.street')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="houseNumber"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.houseNumber')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="townId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSearchableSelectField
                      label={t('columns.town')}
                      value={field.value}
                      selectedLabel={field.value === NONE ? undefined : form.watch('townName') || undefined}
                      onValueChange={(id, option) => {
                        field.onChange(id);
                        form.setValue('townName', id === NONE ? '' : option.name, { shouldValidate: true });
                      }}
                      apiPath="towns"
                      labelKey="displayLabel"
                      appendOptions={[{ id: NONE, name: t('form.none') }]}
                      placeholder={t('form.placeholders.town')}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="phone"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.phone')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="carInfo" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.carInfo')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={carInfoFlowSteps} currentStepId={carInfoComplete ? 'ready' : 'todo'} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="isPurchased"
                  control={form.control}
                  render={({ field }) => (
                    <AdminSwitchFieldControl
                      id="car-onboarding-is-purchased-car"
                      label={t('columns.isPurchased')}
                      checked={field.value}
                      onChange={field.onChange}
                      disabled
                      description={t('form.help.isPurchasedReadOnly')}
                    />
                  )}
                />
                <Controller
                  name="isNewCar"
                  control={form.control}
                  render={({ field }) => (
                    <AdminSwitchFieldControl
                      id="car-onboarding-is-new-car"
                      label={t('columns.isNewCar')}
                      checked={field.value}
                      onChange={field.onChange}
                      disabled
                      description={t('form.help.isNewCarReadOnly')}
                    />
                  )}
                />
                <Controller
                  name="brandId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSearchableSelectField
                      label={t('columns.brand')}
                      value={field.value}
                      selectedLabel={field.value === NONE ? undefined : form.watch('brandName') || undefined}
                      onValueChange={(id, option) => {
                        field.onChange(id);
                        form.setValue('brandName', id === NONE ? '' : option.name, { shouldValidate: true });
                        if (!hasOtherCarType) clearCarTypeSelection();
                      }}
                      apiPath="car-brands"
                      appendOptions={[{ id: NONE, name: t('form.none') }]}
                      placeholder={t('form.placeholders.brand')}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="fuelTypeId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSearchableSelectField
                      label={t('columns.fuelType')}
                      value={field.value}
                      selectedLabel={field.value === NONE ? undefined : form.watch('fuelTypeName') || undefined}
                      onValueChange={(id, option) => {
                        field.onChange(id);
                        form.setValue('fuelTypeName', id === NONE ? '' : option.name, { shouldValidate: true });
                        if (!hasOtherCarType) clearCarTypeSelection();
                      }}
                      apiPath="fuel-types"
                      appendOptions={[{ id: NONE, name: t('form.none') }]}
                      placeholder={t('form.placeholders.fuelType')}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="carTypeId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSearchableSelectField
                      label={t('columns.carType')}
                      value={field.value}
                      selectedLabel={
                        hasOtherCarType
                          ? t('form.carTypeOtherOption')
                          : field.value === NONE
                            ? undefined
                            : form.watch('carTypeName') || undefined
                      }
                      onValueChange={(id, option) => {
                        field.onChange(id);
                        form.setValue('carTypeName', id === NONE ? '' : option.name, { shouldValidate: true });
                      }}
                      apiPath="car-types"
                      queryParams={carTypeQueryParams}
                      appendOptions={[{ id: NONE, name: t('form.none') }]}
                      placeholder={
                        brandId && brandId !== NONE && fuelTypeId && fuelTypeId !== NONE
                          ? t('form.placeholders.carType')
                          : t('form.placeholders.carTypeFirst')
                      }
                      error={fieldState.error?.message}
                      disabled={isSubmitting || hasOtherCarType || brandId === NONE || fuelTypeId === NONE || !brandId || !fuelTypeId}
                    />
                  )}
                />
                {hasOtherCarType ? (
                  <Controller
                    name="carTypeOther"
                    control={form.control}
                    render={({ field }) => (
                      <AdminTextFieldControl
                        label={t('columns.carTypeOther')}
                        value={field.value}
                        onChange={() => {}}
                        disabled
                        description={t('form.help.carTypeOtherReadOnly')}
                      />
                    )}
                  />
                ) : null}
                <Controller
                  name="mileage"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.mileage')}
                      value={field.value}
                      onChange={watchedValues.isNewCar ? () => {} : field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting || watchedValues.isNewCar}
                      min={0}
                      step={1}
                      description={watchedValues.isNewCar ? t('form.help.firstRegisteredAtNewCarReadOnly') : undefined}
                    />
                  )}
                />
                <Controller
                  name="seats"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.seats')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      min={0}
                      step={1}
                    />
                  )}
                />
                <Controller
                  name="firstRegisteredAt"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminDateFieldControl
                      label={t('columns.firstRegisteredAt')}
                      value={field.value}
                      onChange={watchedValues.isNewCar ? () => {} : field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting || watchedValues.isNewCar}
                      description={watchedValues.isNewCar ? t('form.help.firstRegisteredAtNewCarReadOnly') : undefined}
                    />
                  )}
                />
                <Controller
                  name="purchasePrice"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.purchasePrice')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      min={0}
                      step={0.01}
                    />
                  )}
                />
                <Controller
                  name="proofOfPurchasePrice"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.proofOfPurchasePrice')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      min={0}
                      step={0.01}
                      description={t('form.help.proofOfPurchasePrice')}
                    />
                  )}
                />
                <Controller
                  name="isVan"
                  control={form.control}
                  render={({ field }) => (
                    <AdminSwitchFieldControl
                      id="car-onboarding-is-van"
                      label={t('columns.isVan')}
                      checked={field.value}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {onUploadRegistrationCertificate ? (
                  <AdminRegistrationCertificateField
                    label={t('columns.registrationCertificateFront')}
                    fileName={initialCarOnboarding.registrationCertificateFront?.name}
                    disabled={isSubmitting || preparationLocked}
                    onUpload={(file) => onUploadRegistrationCertificate('front', file)}
                    onDownload={
                      onDownloadRegistrationCertificate && initialCarOnboarding.registrationCertificateFront
                        ? () => onDownloadRegistrationCertificate('front')
                        : undefined
                    }
                  />
                ) : null}
                {onUploadRegistrationCertificate ? (
                  <AdminRegistrationCertificateField
                    label={t('columns.registrationCertificateBack')}
                    fileName={initialCarOnboarding.registrationCertificateBack?.name}
                    disabled={isSubmitting || preparationLocked}
                    onUpload={(file) => onUploadRegistrationCertificate('back', file)}
                    onDownload={
                      onDownloadRegistrationCertificate && initialCarOnboarding.registrationCertificateBack
                        ? () => onDownloadRegistrationCertificate('back')
                        : undefined
                    }
                  />
                ) : null}
                <Controller
                  name="vin"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.vin')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="plate"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.plate')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {onUploadInspectionCertificate ? (
                  <AdminRegistrationCertificateField
                    label={t('columns.inspectionCertificate')}
                    fileName={initialCarOnboarding.inspectionCertificate?.name}
                    disabled={isSubmitting || preparationLocked}
                    namespace="inspectionCertificate"
                    onUpload={onUploadInspectionCertificate}
                    onDownload={
                      onDownloadInspectionCertificate && initialCarOnboarding.inspectionCertificate
                        ? onDownloadInspectionCertificate
                        : undefined
                    }
                  />
                ) : null}
                {onUploadPinkForm ? (
                  <AdminRegistrationCertificateField
                    label={t('columns.pinkForm')}
                    fileName={initialCarOnboarding.pinkForm?.name}
                    disabled={isSubmitting || preparationLocked}
                    namespace="pinkForm"
                    onUpload={onUploadPinkForm}
                    onDownload={onDownloadPinkForm && initialCarOnboarding.pinkForm ? onDownloadPinkForm : undefined}
                  />
                ) : null}
                {onUploadProofOfPurchase ? (
                  <AdminRegistrationCertificateField
                    label={t('columns.proofOfPurchase')}
                    fileName={initialCarOnboarding.proofOfPurchase?.name}
                    disabled={isSubmitting || preparationLocked}
                    namespace="proofOfPurchase"
                    onUpload={onUploadProofOfPurchase}
                    onDownload={onDownloadProofOfPurchase && initialCarOnboarding.proofOfPurchase ? onDownloadProofOfPurchase : undefined}
                  />
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="insurer" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.insurer')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={insurerFlowSteps} currentStepId={insurerFlowCurrent} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="hasInsuranceContract"
                  control={form.control}
                  render={({ field }) => (
                    <AdminSwitchFieldControl
                      id="car-onboarding-has-insurance-contract"
                      label={t('columns.hasInsuranceContract')}
                      checked={field.value}
                      onChange={field.onChange}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {watchedValues.hasInsuranceContract ? (
                  <>
                    <Controller
                      name="insurerId"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <AdminSearchableSelectField
                          label={t('columns.insurer')}
                          value={field.value}
                          selectedLabel={field.value === NONE ? undefined : form.watch('insurerName') || undefined}
                          onValueChange={(id, option) => {
                            field.onChange(id);
                            form.setValue('insurerName', id === NONE ? '' : option.name, { shouldValidate: true });
                          }}
                          apiPath="insurers"
                          appendOptions={[{ id: NONE, name: t('form.none') }]}
                          placeholder={t('form.placeholders.insurer')}
                          error={fieldState.error?.message}
                          disabled={isSubmitting}
                        />
                      )}
                    />
                    <Controller
                      name="insurerContractStartedAt"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <AdminDateFieldControl
                          label={t('columns.insurerContractStartedAt')}
                          max={calendarDateToday()}
                          value={field.value}
                          onChange={field.onChange}
                          error={fieldState.error?.message}
                          disabled={isSubmitting}
                        />
                      )}
                    />
                    {watchedValues.hasInsuranceContract &&
                    watchedValues.insurerContractStartedAt.trim() !== '' &&
                    isInsurerContractStartedWithinLastYear(watchedValues.insurerContractStartedAt) ? (
                      <Controller
                        name="insurerAnnouncedPriceIncrease"
                        control={form.control}
                        render={({ field }) => (
                          <AdminSwitchFieldControl
                            id="car-onboarding-insurer-announced-price-increase"
                            label={t('columns.insurerAnnouncedPriceIncrease')}
                            checked={field.value}
                            onChange={field.onChange}
                            disabled={isSubmitting}
                          />
                        )}
                      />
                    ) : null}
                  </>
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="roadAssistancePlan" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.roadAssistancePlan')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={roadAssistancePlanFlowSteps} currentStepId={roadAssistancePlanFlowCurrent} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="hasExistingRoadAssistancePlan"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminSelectFieldControl
                      label={t('columns.hasExistingRoadAssistancePlan')}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t('form.hasExistingRoadAssistancePlanPlaceholder')}
                      options={[
                        { value: 'yes', label: t('form.hasExistingRoadAssistancePlanYes') },
                        { value: 'no', label: t('form.hasExistingRoadAssistancePlanNo') },
                      ]}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {watchedValues.hasExistingRoadAssistancePlan === 'yes' ? (
                  <>
                    <Controller
                      name="roadAssistancePlanDescription"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <AdminTextFieldControl
                          label={t('columns.roadAssistancePlanDescription')}
                          value={field.value}
                          onChange={(value) => field.onChange(value.slice(0, CAR_ONBOARDING_ROAD_ASSISTANCE_PLAN_DESCRIPTION_MAX_LENGTH))}
                          error={fieldState.error?.message}
                          disabled={isSubmitting}
                        />
                      )}
                    />
                    <Controller
                      name="existingRoadAssistancePlanEndDate"
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <AdminDateFieldControl
                          label={t('columns.existingRoadAssistancePlanEndDate')}
                          value={field.value}
                          onChange={field.onChange}
                          error={fieldState.error?.message}
                          disabled={isSubmitting}
                        />
                      )}
                    />
                  </>
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="carValue" className="mt-0">
            <FieldSet className="max-w-2xl">
              <div className="flex flex-col gap-1">
                <FieldLegend className="mb-0">{t('tabs.carValue')}</FieldLegend>
                <CarOnboardingSubprocessFlow steps={carValueFlowSteps} currentStepId={initialCarOnboarding.carValueStatus} />
              </div>
              <FieldGroup className="gap-6">
                <Controller
                  name="carValue"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.carValue')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      min={0}
                      step={0.01}
                    />
                  )}
                />
                <Controller
                  name="depreciationCostKm"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminNumberFieldControl
                      label={t('columns.depreciationCostKm')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      disabled={isSubmitting}
                      min={0}
                      step={0.0001}
                    />
                  )}
                />
                <Controller
                  name="carValueCounterProposal"
                  control={form.control}
                  render={({ field }) => (
                    <AdminNumberFieldControl
                      label={t('columns.carValueCounterProposal')}
                      value={field.value}
                      onChange={() => {}}
                      disabled
                      description={t('form.help.counterReadOnly')}
                    />
                  )}
                />
                <Controller
                  name="carValueCounterProposalMessage"
                  control={form.control}
                  render={({ field }) => (
                    <AdminTextareaFieldControl
                      label={t('columns.carValueCounterProposalMessage')}
                      value={field.value}
                      onChange={() => {}}
                      disabled
                      description={t('form.help.counterReadOnly')}
                    />
                  )}
                />
                {showOverruleButton ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsOverruleDialogOpen(true)}
                    disabled={isSubmitting || isOverruling}
                  >
                    {t('form.overruleAgreement')}
                  </Button>
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="shareStart" className="mt-0">
            <FieldSet className="max-w-2xl">
              <FieldLegend>{t('tabs.shareStart')}</FieldLegend>
              <FieldGroup className="gap-6">
                <Controller
                  name="carName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminTextFieldControl
                      label={t('columns.carName')}
                      value={field.value}
                      onChange={(value) => field.onChange(value.replace(/[^A-Za-z0-9]/g, '').slice(0, CAR_ONBOARDING_CAR_NAME_MAX_LENGTH))}
                      error={
                        fieldState.error?.message ??
                        (carNameAvailability === 'invalid'
                          ? t('form.help.carName')
                          : carNameAvailability === 'taken'
                            ? t('form.help.carNameTaken')
                            : undefined)
                      }
                      description={
                        carNameAvailability === 'checking'
                          ? t('form.help.carNameChecking')
                          : carNameAvailability === 'available'
                            ? t('form.help.carNameAvailable')
                            : t('form.help.carName')
                      }
                      disabled={isSubmitting}
                    />
                  )}
                />
                <Controller
                  name="shareStartDate"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <AdminDateFieldControl
                      label={t('columns.shareStartDate')}
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                      description={t('form.help.shareStartDate')}
                      disabled={isSubmitting}
                    />
                  )}
                />
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="finalize" className="mt-0">
            <FieldSet className="max-w-2xl">
              <FieldLegend>{t('form.startOnboardingSection')}</FieldLegend>
              <FieldGroup className="gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.preparationConfirmedAt')}</p>
                  <p className="text-muted-foreground text-sm">{formatInfoSessionDate(initialCarOnboarding.preparationConfirmedAt)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.lastPreparationNudgeEmail')}</p>
                  <p className="text-muted-foreground text-sm">{formatInfoSessionDate(initialCarOnboarding.lastPreparationNudgeEmail)}</p>
                </div>
                {preparationConfirmed ? (
                  preparationLocked ? (
                    <FieldDescription>{t('form.clearPreparationConfirmationLockedHint')}</FieldDescription>
                  ) : onClearPreparationConfirmation != null ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsClearConfirmationDialogOpen(true)}
                      disabled={isSubmitting || isClearingConfirmation}
                    >
                      {t('form.clearPreparationConfirmation')}
                    </Button>
                  ) : null
                ) : null}
                {preparationLocked ? (
                  <>
                    <FieldDescription>{t('form.startOnboardingLocked')}</FieldDescription>
                    {onUnlockPreparation != null ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsUnlockDialogOpen(true)}
                        disabled={isSubmitting || isUnlocking}
                      >
                        {t('form.unlockPreparation')}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <FieldDescription>{preparationReady ? t('form.startOnboardingReady') : t('form.startOnboardingNotReady')}</FieldDescription>
                    {onStartCarOnboarding != null ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsStartDialogOpen(true)}
                        disabled={!preparationReady || isSubmitting || isStarting}
                      >
                        {t('form.startOnboarding')}
                      </Button>
                    ) : null}
                  </>
                )}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="contract" className="mt-0">
            <FieldSet className="max-w-2xl">
              <FieldLegend>{t('tabs.contract')}</FieldLegend>
              <FieldGroup className="gap-6">
                {initialCarOnboarding.owner?.id == null ? <FieldDescription>{t('form.contractOwnerMissing')}</FieldDescription> : null}
                {initialCarOnboarding.contract == null ? (
                  <>
                    <FieldDescription>{t('form.contractNotStarted')}</FieldDescription>
                    {onStartContract != null ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={initialCarOnboarding.owner?.id == null || isSubmitting || isStartingContract}
                        onClick={() => {
                          setIsStartingContract(true);
                          void onStartContract().finally(() => setIsStartingContract(false));
                        }}
                      >
                        {isStartingContract ? t('form.contractStarting') : t('form.contractStart')}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{t('form.contractStatus')}</p>
                      <p className="text-muted-foreground text-sm">{tContracts(`statuses.${initialCarOnboarding.contract.status}`)}</p>
                    </div>
                    {initialCarOnboarding.contract.name ? (
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{t('form.contractType')}</p>
                        <p className="text-muted-foreground text-sm">{initialCarOnboarding.contract.name}</p>
                      </div>
                    ) : null}
                    <Button type="button" variant="outline" size="sm" asChild>
                      <Link href={`/app/admin/contracts/${initialCarOnboarding.contract.id}`}>{t('form.contractOpenAdmin')}</Link>
                    </Button>
                    {initialCarOnboarding.contract.status === ContractStatus.Draft && onStartContract != null ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting || isStartingContract}
                        onClick={() => {
                          setIsStartingContract(true);
                          void onStartContract().finally(() => setIsStartingContract(false));
                        }}
                      >
                        {isStartingContract ? t('form.contractStarting') : t('form.contractSend')}
                      </Button>
                    ) : null}
                    {initialCarOnboarding.contract.status === ContractStatus.Sent && onResendContract != null ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting || isResendingContract}
                        onClick={() => {
                          setIsResendingContract(true);
                          void onResendContract().finally(() => setIsResendingContract(false));
                        }}
                      >
                        {isResendingContract ? t('form.contractResending') : t('form.contractResend')}
                      </Button>
                    ) : null}
                    {initialCarOnboarding.contract.status === ContractStatus.Signed && onOpenContractDocument != null ? (
                      <Button type="button" variant="outline" size="sm" disabled={isSubmitting} onClick={() => void onOpenContractDocument()}>
                        {t('form.contractOpenDocument')}
                      </Button>
                    ) : null}
                  </>
                )}
              </FieldGroup>
            </FieldSet>
          </TabsContent>

          <TabsContent value="adminHandoff" className="mt-0">
            <FieldSet className="max-w-2xl">
              <FieldLegend>{t('tabs.adminHandoff')}</FieldLegend>
              <FieldGroup className="gap-6">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.carPcId')}</p>
                  <p className="text-muted-foreground text-sm">{initialCarOnboarding.carPcId ?? '—'}</p>
                </div>
                {!playConnectorComplete ? <FieldDescription>{t('form.syncAutofichePlayConnectorMissing')}</FieldDescription> : null}
                {onSyncAutofiche != null ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!preparationLocked) {
                        setIsSyncAutoficheDialogOpen(true);
                        return;
                      }
                      void handleSyncAutofiche();
                    }}
                    disabled={!playConnectorComplete || isSubmitting || isSyncingAutofiche}
                  >
                    {isSyncingAutofiche ? t('form.syncAutoficheConfirming') : t('form.syncAutofiche')}
                  </Button>
                ) : null}
                <div className="space-y-1">
                  <p className="text-sm font-medium">{t('columns.gsheetRowNumber')}</p>
                  <p className="text-muted-foreground text-sm">{initialCarOnboarding.gsheetRowNumber ?? '—'}</p>
                </div>
                {onSyncGsheet != null ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!preparationLocked) {
                        setIsSyncGsheetDialogOpen(true);
                        return;
                      }
                      void handleSyncGsheet();
                    }}
                    disabled={isSubmitting || isSyncingGsheet}
                  >
                    {isSyncingGsheet ? t('form.syncGsheetConfirming') : t('form.syncGsheet')}
                  </Button>
                ) : null}
              </FieldGroup>
            </FieldSet>
          </TabsContent>
        </div>
      </Tabs>

      <Dialog open={isOverruleDialogOpen} onOpenChange={isOverruling ? undefined : setIsOverruleDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.overruleAgreementTitle')}</DialogTitle>
            <DialogDescription>{t('form.overruleAgreementDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOverruleDialogOpen(false)} disabled={isOverruling}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleOverruleConfirm()} disabled={isOverruling}>
              {isOverruling ? t('form.overruleAgreementConfirming') : t('form.overruleAgreementConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isConfirmInfoSessionDialogOpen} onOpenChange={isConfirmingInfoSession ? undefined : setIsConfirmInfoSessionDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.confirmInfoSessionTitle')}</DialogTitle>
            <DialogDescription>{t('form.confirmInfoSessionDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfirmInfoSessionDialogOpen(false)} disabled={isConfirmingInfoSession}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleConfirmInfoSessionConfirm()} disabled={isConfirmingInfoSession}>
              {isConfirmingInfoSession ? t('form.confirmInfoSessionConfirming') : t('form.confirmInfoSessionConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isStartDialogOpen} onOpenChange={isStarting ? undefined : setIsStartDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.startOnboardingTitle')}</DialogTitle>
            <DialogDescription>{t('form.startOnboardingDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStartDialogOpen(false)} disabled={isStarting}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleStartConfirm()} disabled={isStarting}>
              {isStarting ? t('form.startOnboardingConfirming') : t('form.startOnboardingConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isUnlockDialogOpen} onOpenChange={isUnlocking ? undefined : setIsUnlockDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.unlockPreparationTitle')}</DialogTitle>
            <DialogDescription>{t('form.unlockPreparationDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUnlockDialogOpen(false)} disabled={isUnlocking}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleUnlockConfirm()} disabled={isUnlocking}>
              {isUnlocking ? t('form.unlockPreparationConfirming') : t('form.unlockPreparationConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isClearConfirmationDialogOpen} onOpenChange={isClearingConfirmation ? undefined : setIsClearConfirmationDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.clearPreparationConfirmationTitle')}</DialogTitle>
            <DialogDescription>{t('form.clearPreparationConfirmationDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsClearConfirmationDialogOpen(false)} disabled={isClearingConfirmation}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleClearConfirmationConfirm()} disabled={isClearingConfirmation}>
              {isClearingConfirmation ? t('form.clearPreparationConfirmationConfirming') : t('form.clearPreparationConfirmationConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSyncAutoficheDialogOpen} onOpenChange={isSyncingAutofiche ? undefined : setIsSyncAutoficheDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.syncAutoficheTitle')}</DialogTitle>
            <DialogDescription>{t('form.syncAutoficheDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSyncAutoficheDialogOpen(false)} disabled={isSyncingAutofiche}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleSyncAutofiche()} disabled={isSyncingAutofiche}>
              {isSyncingAutofiche ? t('form.syncAutoficheConfirming') : t('form.syncAutoficheConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSyncGsheetDialogOpen} onOpenChange={isSyncingGsheet ? undefined : setIsSyncGsheetDialogOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('form.syncGsheetTitle')}</DialogTitle>
            <DialogDescription>{t('form.syncGsheetDescription')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSyncGsheetDialogOpen(false)} disabled={isSyncingGsheet}>
              {tCommon('actions.cancel')}
            </Button>
            <Button onClick={() => void handleSyncGsheet()} disabled={isSyncingGsheet}>
              {isSyncingGsheet ? t('form.syncGsheetConfirming') : t('form.syncGsheetConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
