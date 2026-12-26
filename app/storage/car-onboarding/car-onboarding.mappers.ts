import { type CalendarDate, calendarDateToDb, dbDateToCalendarDate } from '@/domain/calendar-date';
import {
  CarOnboarding,
  CarOnboardingCarValueStatus,
  CarOnboardingInPreparationStatus,
  CarOnboardingInfoSessionStatus,
  CarOnboardingInsurerStatus,
  CarOnboardingRoadAssistancePlanStatus,
} from '@/domain/car-onboarding.model';
import { ContractStatus } from '@/domain/contract.model';
import { Prisma } from '@/storage/client/client';
import { type ContentLocale, defaultContentLocale } from '@/i18n/locales';

type CarOnboardingDb = Prisma.CarOnboardingGetPayload<object>;

const toCalendarDate = (value: Date | null): CalendarDate | null => (value == null ? null : dbDateToCalendarDate(value));

const toDbDate = (value: CalendarDate | null): Date | null => (value == null ? null : calendarDateToDb(value));

export const carOnboardingRelationsInclude = {
  town: true,
  brand: { include: { translations: true } },
  fuelType: { include: { translations: true } },
  carType: true,
  insurer: true,
  roadAssistancePlan: { include: { translations: true } },
  owner: {
    include: {
      playConnector: {
        select: { id: true },
      },
    },
  },
  simulation: true,
  registrationCertificateFront: true,
  registrationCertificateBack: true,
  inspectionCertificate: true,
  pinkForm: true,
  proofOfPurchase: true,
  contract: { include: { type: true } },
  stickerLinks: { include: { carSticker: true } },
} as const satisfies Prisma.CarOnboardingInclude;

type CarOnboardingWithRelations = Prisma.CarOnboardingGetPayload<{
  include: typeof carOnboardingRelationsInclude;
}>;

function townDisplayLabel(town: { zip: string; name: string; municipality: string }): string {
  return town.name !== town.municipality ? `${town.zip} ${town.name} (${town.municipality})` : `${town.zip} ${town.name}`;
}

const pickTranslationName = (translations: { locale: string; name: string }[], locale: ContentLocale): string => {
  const t = translations.find((x) => x.locale === locale) ?? translations.find((x) => x.locale === defaultContentLocale) ?? translations[0];
  return t?.name ?? '';
};

const mapStatusFromDb = (value: string): CarOnboardingInPreparationStatus => {
  return value as CarOnboardingInPreparationStatus;
};

const mapCarValueStatusFromDb = (value: string): CarOnboardingCarValueStatus => {
  return value as CarOnboardingCarValueStatus;
};

const mapInsurerStatusFromDb = (value: string): CarOnboardingInsurerStatus => {
  return value as CarOnboardingInsurerStatus;
};

const mapRoadAssistancePlanStatusFromDb = (value: string): CarOnboardingRoadAssistancePlanStatus => {
  return value as CarOnboardingRoadAssistancePlanStatus;
};

const mapInfoSessionStatusFromDb = (value: string): CarOnboardingInfoSessionStatus => {
  return value as CarOnboardingInfoSessionStatus;
};

const optionalRelationConnect = (relation: { id: string } | null | undefined): { connect: { id: string } } | { disconnect: true } => {
  return relation != null ? { connect: { id: relation.id } } : { disconnect: true };
};

export const dbCarOnboardingToDomain = (db: CarOnboardingDb): CarOnboarding => {
  return {
    id: db.id,
    street: db.street,
    houseNumber: db.houseNumber,
    town: db.townId != null ? { id: db.townId } : null,
    phone: db.phone,
    brand: db.brandId != null ? { id: db.brandId } : null,
    fuelType: db.fuelTypeId != null ? { id: db.fuelTypeId } : null,
    carType: db.carTypeId != null ? { id: db.carTypeId } : null,
    carTypeOther: db.carTypeOther,
    isPurchased: db.isPurchased,
    purchasePrice: Number(db.purchasePrice),
    proofOfPurchasePrice: Number(db.proofOfPurchasePrice),
    carValue: Number(db.carValue),
    carValueCounterProposal: Number(db.carValueCounterProposal),
    carValueCounterProposalMessage: db.carValueCounterProposalMessage,
    carValueStatus: mapCarValueStatusFromDb(db.carValueStatus),
    hasInsuranceContract: db.hasInsuranceContract,
    insurer: db.insurerId != null ? { id: db.insurerId } : null,
    insurerStatus: mapInsurerStatusFromDb(db.insurerStatus),
    insurerContractStartedAt: toCalendarDate(db.insurerContractStartedAt),
    insurerAnnouncedPriceIncrease: db.insurerAnnouncedPriceIncrease,
    hasExistingRoadAssistancePlan: db.hasExistingRoadAssistancePlan,
    existingRoadAssistancePlanEndDate: toCalendarDate(db.existingRoadAssistancePlanEndDate),
    roadAssistancePlanDescription: db.roadAssistancePlanDescription,
    roadAssistancePlan: db.roadAssistancePlanId != null ? { id: db.roadAssistancePlanId } : null,
    roadAssistancePlanStatus: mapRoadAssistancePlanStatusFromDb(db.roadAssistancePlanStatus),
    infoSessionDate: db.infoSessionDate,
    infoSessionPcId: db.infoSessionPcId,
    infoSessionStatus: mapInfoSessionStatusFromDb(db.infoSessionStatus),
    depreciationCostKm: db.depreciationCostKm != null ? Number(db.depreciationCostKm) : 0,
    isNewCar: db.isNewCar,
    mileage: db.mileage,
    vin: db.vin,
    plate: db.plate,
    firstRegisteredAt: toCalendarDate(db.firstRegisteredAt),
    seats: db.seats,
    isVan: db.isVan,
    owner: db.ownerId != null ? { id: db.ownerId } : null,
    simulation: db.simulationId != null ? { id: db.simulationId } : null,
    registrationCertificateFront: db.registrationCertificateFrontId != null ? { id: db.registrationCertificateFrontId } : null,
    registrationCertificateBack: db.registrationCertificateBackId != null ? { id: db.registrationCertificateBackId } : null,
    inspectionCertificate: db.inspectionCertificateId != null ? { id: db.inspectionCertificateId } : null,
    pinkForm: db.pinkFormId != null ? { id: db.pinkFormId } : null,
    proofOfPurchase: db.proofOfPurchaseId != null ? { id: db.proofOfPurchaseId } : null,
    contract: null,
    carStickers: [],
    carName: db.carName,
    shareStartDate: toCalendarDate(db.shareStartDate),
    carPcId: db.carPcId,
    gsheetRowNumber: db.gsheetRowNumber,
    preparationConfirmedAt: db.preparationConfirmedAt,
    lastPreparationNudgeEmail: db.lastPreparationNudgeEmail,
    statusInPreparation: mapStatusFromDb(db.statusInPreparation),
    createdAt: db.createdAt,
    updatedAt: db.updatedAt,
  };
};

export const dbCarOnboardingToDomainWithRelations = (db: CarOnboardingWithRelations, locale: ContentLocale): CarOnboarding => {
  return {
    ...dbCarOnboardingToDomain(db),
    town: db.town
      ? {
          id: db.townId!,
          name: townDisplayLabel(db.town),
        }
      : null,
    brand: db.brand
      ? {
          id: db.brandId!,
          name: pickTranslationName(db.brand.translations, locale),
        }
      : null,
    fuelType: db.fuelType
      ? {
          id: db.fuelTypeId!,
          name: pickTranslationName(db.fuelType.translations, locale),
        }
      : null,
    carType: db.carType
      ? {
          id: db.carType.id,
          name: db.carType.name,
        }
      : null,
    insurer: db.insurer
      ? {
          id: db.insurerId!,
          name: db.insurer.name,
          supportsInstantOnboarding: db.insurer.supportsInstantOnboarding,
        }
      : null,
    roadAssistancePlan: db.roadAssistancePlan
      ? {
          id: db.roadAssistancePlanId!,
          name: pickTranslationName(db.roadAssistancePlan.translations, locale),
        }
      : null,
    owner: db.owner
      ? {
          id: db.ownerId!,
          name: db.owner.name,
          hasPlayConnector: db.owner.playConnector != null,
        }
      : null,
    simulation: db.simulation
      ? {
          id: db.simulationId!,
          name: db.simulation.resultCode,
        }
      : null,
    registrationCertificateFront: db.registrationCertificateFront
      ? {
          id: db.registrationCertificateFrontId!,
          name: db.registrationCertificateFront.fileName,
        }
      : null,
    registrationCertificateBack: db.registrationCertificateBack
      ? {
          id: db.registrationCertificateBackId!,
          name: db.registrationCertificateBack.fileName,
        }
      : null,
    inspectionCertificate: db.inspectionCertificate
      ? {
          id: db.inspectionCertificateId!,
          name: db.inspectionCertificate.fileName,
        }
      : null,
    pinkForm: db.pinkForm
      ? {
          id: db.pinkFormId!,
          name: db.pinkForm.fileName,
        }
      : null,
    proofOfPurchase: db.proofOfPurchase
      ? {
          id: db.proofOfPurchaseId!,
          name: db.proofOfPurchase.fileName,
        }
      : null,
    contract: db.contract
      ? {
          id: db.contractId!,
          name: db.contract.type.code,
          status: db.contract.status as ContractStatus,
        }
      : null,
    carStickers: db.stickerLinks.map((link) => ({
      id: link.carStickerId,
      name: link.carSticker.name,
    })),
  };
};

export const carOnboardingToDbCreate = (onboarding: CarOnboarding): Prisma.CarOnboardingCreateInput => {
  return {
    street: onboarding.street ?? undefined,
    houseNumber: onboarding.houseNumber ?? undefined,
    town: onboarding.town != null ? { connect: { id: onboarding.town.id } } : undefined,
    phone: onboarding.phone ?? undefined,
    brand: onboarding.brand != null ? { connect: { id: onboarding.brand.id } } : undefined,
    fuelType: onboarding.fuelType != null ? { connect: { id: onboarding.fuelType.id } } : undefined,
    carType: onboarding.carType != null ? { connect: { id: onboarding.carType.id } } : undefined,
    carTypeOther: onboarding.carTypeOther ?? undefined,
    isPurchased: onboarding.isPurchased,
    purchasePrice: onboarding.purchasePrice,
    proofOfPurchasePrice: onboarding.proofOfPurchasePrice,
    carValue: onboarding.carValue,
    carValueCounterProposal: onboarding.carValueCounterProposal,
    carValueCounterProposalMessage: onboarding.carValueCounterProposalMessage ?? undefined,
    carValueStatus: onboarding.carValueStatus,
    hasInsuranceContract: onboarding.hasInsuranceContract,
    insurer: onboarding.insurer != null ? { connect: { id: onboarding.insurer.id } } : undefined,
    insurerStatus: onboarding.insurerStatus,
    insurerContractStartedAt: toDbDate(onboarding.insurerContractStartedAt) ?? undefined,
    insurerAnnouncedPriceIncrease: onboarding.insurerAnnouncedPriceIncrease,
    hasExistingRoadAssistancePlan: onboarding.hasExistingRoadAssistancePlan,
    existingRoadAssistancePlanEndDate: toDbDate(onboarding.existingRoadAssistancePlanEndDate) ?? undefined,
    roadAssistancePlanDescription: onboarding.roadAssistancePlanDescription ?? undefined,
    roadAssistancePlan: onboarding.roadAssistancePlan != null ? { connect: { id: onboarding.roadAssistancePlan.id } } : undefined,
    roadAssistancePlanStatus: onboarding.roadAssistancePlanStatus,
    infoSessionDate: onboarding.infoSessionDate ?? undefined,
    infoSessionPcId: onboarding.infoSessionPcId ?? undefined,
    infoSessionStatus: onboarding.infoSessionStatus,
    depreciationCostKm: onboarding.depreciationCostKm,
    isNewCar: onboarding.isNewCar,
    mileage: onboarding.mileage,
    vin: onboarding.vin ?? undefined,
    plate: onboarding.plate ?? undefined,
    firstRegisteredAt: toDbDate(onboarding.firstRegisteredAt) ?? undefined,
    seats: onboarding.seats,
    isVan: onboarding.isVan,
    owner: onboarding.owner != null ? { connect: { id: onboarding.owner.id } } : undefined,
    simulation: onboarding.simulation != null ? { connect: { id: onboarding.simulation.id } } : undefined,
    registrationCertificateFront:
      onboarding.registrationCertificateFront != null ? { connect: { id: onboarding.registrationCertificateFront.id } } : undefined,
    registrationCertificateBack:
      onboarding.registrationCertificateBack != null ? { connect: { id: onboarding.registrationCertificateBack.id } } : undefined,
    inspectionCertificate: onboarding.inspectionCertificate != null ? { connect: { id: onboarding.inspectionCertificate.id } } : undefined,
    pinkForm: onboarding.pinkForm != null ? { connect: { id: onboarding.pinkForm.id } } : undefined,
    proofOfPurchase: onboarding.proofOfPurchase != null ? { connect: { id: onboarding.proofOfPurchase.id } } : undefined,
    contract: onboarding.contract != null ? { connect: { id: onboarding.contract.id } } : undefined,
    carName: onboarding.carName ?? undefined,
    shareStartDate: toDbDate(onboarding.shareStartDate) ?? undefined,
    carPcId: onboarding.carPcId ?? undefined,
    gsheetRowNumber: onboarding.gsheetRowNumber ?? undefined,
    preparationConfirmedAt: onboarding.preparationConfirmedAt ?? undefined,
    lastPreparationNudgeEmail: onboarding.lastPreparationNudgeEmail ?? undefined,
    statusInPreparation: onboarding.statusInPreparation,
  };
};

export const carOnboardingToDbUpdate = (onboarding: CarOnboarding): Prisma.CarOnboardingUpdateInput => {
  return {
    street: onboarding.street ?? undefined,
    houseNumber: onboarding.houseNumber ?? undefined,
    town: optionalRelationConnect(onboarding.town),
    phone: onboarding.phone ?? undefined,
    brand: optionalRelationConnect(onboarding.brand),
    fuelType: optionalRelationConnect(onboarding.fuelType),
    carType: optionalRelationConnect(onboarding.carType),
    carTypeOther: onboarding.carTypeOther ?? undefined,
    isPurchased: onboarding.isPurchased,
    purchasePrice: onboarding.purchasePrice,
    proofOfPurchasePrice: onboarding.proofOfPurchasePrice,
    carValue: onboarding.carValue,
    carValueCounterProposal: onboarding.carValueCounterProposal,
    carValueCounterProposalMessage: onboarding.carValueCounterProposalMessage ?? undefined,
    carValueStatus: onboarding.carValueStatus,
    hasInsuranceContract: onboarding.hasInsuranceContract,
    insurer: optionalRelationConnect(onboarding.insurer),
    insurerStatus: onboarding.insurerStatus,
    insurerContractStartedAt: toDbDate(onboarding.insurerContractStartedAt) ?? undefined,
    insurerAnnouncedPriceIncrease: onboarding.insurerAnnouncedPriceIncrease,
    hasExistingRoadAssistancePlan: onboarding.hasExistingRoadAssistancePlan,
    existingRoadAssistancePlanEndDate: toDbDate(onboarding.existingRoadAssistancePlanEndDate),
    roadAssistancePlanDescription: onboarding.roadAssistancePlanDescription,
    roadAssistancePlan: optionalRelationConnect(onboarding.roadAssistancePlan),
    roadAssistancePlanStatus: onboarding.roadAssistancePlanStatus,
    infoSessionDate: onboarding.infoSessionDate,
    infoSessionPcId: onboarding.infoSessionPcId,
    infoSessionStatus: onboarding.infoSessionStatus,
    depreciationCostKm: onboarding.depreciationCostKm,
    isNewCar: onboarding.isNewCar,
    mileage: onboarding.mileage,
    vin: onboarding.vin ?? undefined,
    plate: onboarding.plate ?? undefined,
    firstRegisteredAt: toDbDate(onboarding.firstRegisteredAt) ?? undefined,
    seats: onboarding.seats,
    isVan: onboarding.isVan,
    owner: optionalRelationConnect(onboarding.owner),
    simulation: optionalRelationConnect(onboarding.simulation),
    registrationCertificateFront: optionalRelationConnect(onboarding.registrationCertificateFront),
    registrationCertificateBack: optionalRelationConnect(onboarding.registrationCertificateBack),
    inspectionCertificate: optionalRelationConnect(onboarding.inspectionCertificate),
    pinkForm: optionalRelationConnect(onboarding.pinkForm),
    proofOfPurchase: optionalRelationConnect(onboarding.proofOfPurchase),
    contract: optionalRelationConnect(onboarding.contract),
    stickerLinks: {
      deleteMany: {},
      create: onboarding.carStickers.map((sticker) => ({
        carSticker: { connect: { id: sticker.id } },
      })),
    },
    shareStartDate: toDbDate(onboarding.shareStartDate),
    carName: onboarding.carName,
    carPcId: onboarding.carPcId,
    gsheetRowNumber: onboarding.gsheetRowNumber,
    preparationConfirmedAt: onboarding.preparationConfirmedAt,
    lastPreparationNudgeEmail: onboarding.lastPreparationNudgeEmail,
    statusInPreparation: onboarding.statusInPreparation,
  };
};
