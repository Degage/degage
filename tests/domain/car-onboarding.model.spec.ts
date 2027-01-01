import { describe, expect, it, vi } from 'vitest';
import { addCalendarMonths, addCalendarYears, calendarDateToday, startOfCalendarMonth } from '@/domain/calendar-date';
import {
  CarOnboardingCarValueStatus,
  CarOnboardingInPreparationStatus,
  CarOnboardingInfoSessionStatus,
  CarOnboardingInsurerStatus,
  CarOnboardingRoadAssistancePlanStatus,
  PREPARATION_NUDGE_COOLDOWN_MS,
  applyInsurerStatus,
  applyRoadAssistancePlanStatus,
  areCarInfoDocumentsComplete,
  canUpdateInsurer,
  carOnboardingCarInfoInputSchema,
  carOnboardingCarInfoSchema,
  carOnboardingCarValueCounterInputSchema,
  carOnboardingCarValueResolveInputSchema,
  carOnboardingCarValueSchema,
  carOnboardingCreateInputSchema,
  carOnboardingFromSimulation,
  carOnboardingInfoSessionEnrollInputSchema,
  carOnboardingInfoSessionSchema,
  carOnboardingInsurerInputSchema,
  carOnboardingInsurerSchema,
  carOnboardingSchema,
  carOnboardingUserInfoInputSchema,
  carOnboardingUserInfoSchema,
  ceilToFirstOfMonth,
  getEarliestShareStartDate,
  getLatestShareStartDate,
  isCarInfoSectionComplete,
  isCarOlderThanFourYears,
  isCarOnboardingDueForPreparationNudge,
  isCarOnboardingEligibleForPreparationNudge,
  isCarStickerSectionComplete,
  isInfoSessionEnrolled,
  isInfoSessionSectionComplete,
  isInsurerContractStartedInFuture,
  isInsurerContractStartedWithinLastYear,
  isInsurerSectionComplete,
  isPlayConnectorSectionComplete,
  isPreparationConfirmable,
  isPreparationConfirmed,
  isRoadAssistancePlanSectionComplete,
  isShareStartSectionComplete,
  isUserInfoSectionComplete,
  isValidShareStartDate,
  shouldClearShareStartOnInsurerChange,
} from '@/domain/car-onboarding.model';
import { carOnboarding, completeCarOnboarding } from '../builders/car-onboarding.builder';
import { simulation } from '../builders/simulation.builder';

describe('carOnboardingCarInfoSchema', () => {
  it('defaults nullable relation fields to null', () => {
    const result = carOnboardingCarInfoSchema.parse({});
    expect(result).toEqual({
      brand: null,
      fuelType: null,
      carType: null,
    });
  });
});

describe('carOnboardingUserInfoSchema', () => {
  it('defaults nullable fields to null', () => {
    const result = carOnboardingUserInfoSchema.parse({});
    expect(result).toEqual({
      street: null,
      houseNumber: null,
      town: null,
      phone: null,
    });
  });
});

describe('carOnboardingSchema', () => {
  it('merges section schemas and applies defaults', () => {
    const result = carOnboardingSchema.parse({
      id: '550e8400-e29b-41d4-a716-446655440000',
    });

    expect(result.brand).toBeNull();
    expect(result.fuelType).toBeNull();
    expect(result.carType).toBeNull();
    expect(result.street).toBeNull();
    expect(result.houseNumber).toBeNull();
    expect(result.town).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.mileage).toBe(0);
    expect(result.purchasePrice).toBe(0);
    expect(result.proofOfPurchasePrice).toBe(0);
    expect(result.carValue).toBe(0);
    expect(result.carValueCounterProposal).toBe(0);
    expect(result.carValueCounterProposalMessage).toBeNull();
    expect(result.carValueStatus).toBe(CarOnboardingCarValueStatus.TODO);
    expect(result.insurer).toBeNull();
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.TODO);
    expect(result.insurerContractStartedAt).toBeNull();
    expect(result.hasExistingRoadAssistancePlan).toBeNull();
    expect(result.existingRoadAssistancePlanEndDate).toBeNull();
    expect(result.roadAssistancePlanDescription).toBeNull();
    expect(result.roadAssistancePlan).toBeNull();
    expect(result.roadAssistancePlanStatus).toBe(CarOnboardingRoadAssistancePlanStatus.TODO);
    expect(result.infoSessionDate).toBeNull();
    expect(result.infoSessionPcId).toBeNull();
    expect(result.infoSessionStatus).toBe(CarOnboardingInfoSessionStatus.TODO);
    expect(result.depreciationCostKm).toBe(0);
    expect(result.seats).toBe(0);
    expect(result.owner).toBeNull();
    expect(result.simulation).toBeNull();
    expect(result.carStickers).toEqual([]);
    expect(result.shareStartDate).toBeNull();
    expect(result.carPcId).toBeNull();
    expect(result.statusInPreparation).toBe(CarOnboardingInPreparationStatus.OPEN);
    expect(result.lastPreparationNudgeEmail).toBeNull();
  });

  it('rejects unknown keys', () => {
    const result = carOnboardingSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      unknown: true,
    });
    expect(result.success).toBe(false);
  });

  it('accepts non-uuid owner ids', () => {
    const result = carOnboardingSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      owner: { id: 'better-auth-user-id' },
    });
    expect(result.success).toBe(true);
  });

  it('accepts read-only hasPlayConnector on owner', () => {
    const result = carOnboardingSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      owner: { id: 'better-auth-user-id', name: 'Jane Doe', hasPlayConnector: true },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.owner?.hasPlayConnector).toBe(true);
    }
  });

  it('accepts a positive carPcId and rejects zero', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(carOnboardingSchema.parse({ id, carPcId: 3961 }).carPcId).toBe(3961);
    expect(carOnboardingSchema.safeParse({ id, carPcId: 0 }).success).toBe(false);
  });

  it('accepts a positive gsheetRowNumber and rejects zero', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(carOnboardingSchema.parse({ id, gsheetRowNumber: 15 }).gsheetRowNumber).toBe(15);
    expect(carOnboardingSchema.safeParse({ id, gsheetRowNumber: 0 }).success).toBe(false);
  });
});

describe('carOnboardingCarInfoInputSchema', () => {
  it('requires non-null brand, fuelType, and carType', () => {
    const result = carOnboardingCarInfoInputSchema.safeParse({
      brand: { id: '550e8400-e29b-41d4-a716-446655440001' },
      fuelType: { id: '550e8400-e29b-41d4-a716-446655440002' },
      carType: { id: '550e8400-e29b-41d4-a716-446655440003' },
    });
    expect(result.success).toBe(true);
  });

  it('rejects missing carType', () => {
    const result = carOnboardingCarInfoInputSchema.safeParse({
      brand: { id: '550e8400-e29b-41d4-a716-446655440001' },
      fuelType: { id: '550e8400-e29b-41d4-a716-446655440002' },
    });
    expect(result.success).toBe(false);
  });
});

describe('carOnboardingUserInfoInputSchema', () => {
  it('requires town and allows nullable street, houseNumber and phone', () => {
    const result = carOnboardingUserInfoInputSchema.safeParse({
      street: null,
      houseNumber: null,
      town: { id: '550e8400-e29b-41d4-a716-446655440099' },
      phone: null,
    });
    expect(result.success).toBe(true);
  });

  it('rejects missing town', () => {
    const result = carOnboardingUserInfoInputSchema.safeParse({
      street: 'Main Street',
      houseNumber: '1',
      phone: '+32 470 00 00 00',
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid phone', () => {
    const result = carOnboardingUserInfoInputSchema.safeParse({
      street: 'Main Street',
      houseNumber: '1',
      town: { id: '550e8400-e29b-41d4-a716-446655440099' },
      phone: 'invalid',
    });
    expect(result.success).toBe(false);
  });
});

describe('carOnboardingInfoSessionSchema', () => {
  it('defaults info session fields', () => {
    const result = carOnboardingInfoSessionSchema.parse({});
    expect(result).toEqual({
      infoSessionDate: null,
      infoSessionPcId: null,
      infoSessionStatus: CarOnboardingInfoSessionStatus.TODO,
    });
  });
});

describe('carOnboardingInfoSessionEnrollInputSchema', () => {
  it('requires date and pc id', () => {
    const result = carOnboardingInfoSessionEnrollInputSchema.safeParse({
      infoSessionDate: '2026-06-20T09:25:00.000Z',
      infoSessionPcId: '1359',
    });
    expect(result.success).toBe(true);
  });

  it('rejects empty pc id', () => {
    const result = carOnboardingInfoSessionEnrollInputSchema.safeParse({
      infoSessionDate: '2026-06-20T09:25:00.000Z',
      infoSessionPcId: '',
    });
    expect(result.success).toBe(false);
  });
});

describe('carOnboardingInsurerSchema', () => {
  it('defaults insurer fields', () => {
    const result = carOnboardingInsurerSchema.parse({});
    expect(result).toEqual({
      hasInsuranceContract: false,
      insurer: null,
      insurerStatus: CarOnboardingInsurerStatus.TODO,
      insurerContractStartedAt: null,
      insurerAnnouncedPriceIncrease: false,
    });
  });
});

describe('carOnboardingInsurerInputSchema', () => {
  it('requires insurer and contract start date when hasInsuranceContract is true', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: true,
      insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
      insurerContractStartedAt: '2020-01-15',
    });
    expect(result.success).toBe(true);
  });

  it('accepts hasInsuranceContract false without insurer fields', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: false,
    });
    expect(result.success).toBe(true);
  });

  it('accepts hasInsuranceContract true without insurer fields', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: true,
    });
    expect(result.success).toBe(true);
  });

  it('accepts a contract start date of today', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: true,
      insurerContractStartedAt: calendarDateToday(),
    });
    expect(result.success).toBe(true);
  });

  it('rejects a contract start date in the future', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: true,
      insurerContractStartedAt: addCalendarMonths(calendarDateToday(), 1),
    });
    expect(result.success).toBe(false);
  });

  it('accepts a selected insurer without a contract start date', () => {
    const result = carOnboardingInsurerInputSchema.safeParse({
      hasInsuranceContract: true,
      insurer: { id: '550e8400-e29b-41d4-a716-446655440010', name: 'Ethias', supportsInstantOnboarding: false },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.insurer).toEqual({
        id: '550e8400-e29b-41d4-a716-446655440010',
        name: 'Ethias',
        supportsInstantOnboarding: false,
      });
    }
  });
});

describe('carOnboardingCarValueSchema', () => {
  it('defaults car value fields', () => {
    const result = carOnboardingCarValueSchema.parse({});
    expect(result).toEqual({
      carValue: 0,
      carValueCounterProposal: 0,
      carValueCounterProposalMessage: null,
      carValueStatus: CarOnboardingCarValueStatus.TODO,
    });
  });
});

describe('carOnboardingCarValueCounterInputSchema', () => {
  it('accepts counter proposal with nullable message', () => {
    const result = carOnboardingCarValueCounterInputSchema.safeParse({
      carValueCounterProposal: 15_000,
      carValueCounterProposalMessage: null,
    });
    expect(result.success).toBe(true);
  });
});

describe('carOnboardingCarValueResolveInputSchema', () => {
  it('accepts only resolved status', () => {
    const result = carOnboardingCarValueResolveInputSchema.safeParse({
      carValueStatus: CarOnboardingCarValueStatus.RESOLVED,
    });
    expect(result.success).toBe(true);
  });

  it('rejects other statuses', () => {
    const result = carOnboardingCarValueResolveInputSchema.safeParse({
      carValueStatus: CarOnboardingCarValueStatus.PROPOSAL,
    });
    expect(result.success).toBe(false);
  });
});

describe('carOnboardingCreateInputSchema', () => {
  it('accepts empty body', () => {
    const result = carOnboardingCreateInputSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('accepts simulation id', () => {
    const result = carOnboardingCreateInputSchema.safeParse({
      simulation: { id: '550e8400-e29b-41d4-a716-446655440000' },
    });
    expect(result.success).toBe(true);
  });

  it('accepts admin car type flags', () => {
    const result = carOnboardingCreateInputSchema.safeParse({
      isPurchased: true,
      isNewCar: true,
    });
    expect(result.success).toBe(true);
  });

  it('rejects isNewCar without isPurchased', () => {
    const result = carOnboardingCreateInputSchema.safeParse({
      isPurchased: false,
      isNewCar: true,
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown keys', () => {
    const result = carOnboardingCreateInputSchema.safeParse({ owner: { id: 'x' } });
    expect(result.success).toBe(false);
  });
});

describe('carOnboardingFromSimulation', () => {
  it('maps overlapping fields and links simulation', () => {
    const sim = simulation({
      id: '550e8400-e29b-41d4-a716-446655440010',
      isPurchased: true,
      isNewCar: true,
      purchasePrice: 25_000,
      resultEstimatedCarValue: 18_000,
      resultDepreciationCostKm: 0.12,
      carType: { id: '550e8400-e29b-41d4-a716-446655440003', name: 'A4' },
      carTypeOther: 'Custom',
    });

    const result = carOnboardingFromSimulation(sim, { ownerId: '550e8400-e29b-41d4-a716-446655440099' });

    expect(result.town).toEqual({ id: sim.town.id });
    expect(result.brand).toEqual({ id: sim.brand.id });
    expect(result.fuelType).toEqual({ id: sim.fuelType.id });
    expect(result.carType).toEqual({ id: sim.carType!.id });
    expect(result.carTypeOther).toBe('Custom');
    expect(result.mileage).toBe(sim.mileage);
    expect(result.seats).toBe(sim.seats);
    expect(result.firstRegisteredAt).toBe(sim.firstRegisteredAt);
    expect(result.isVan).toBe(sim.isVan);
    expect(result.isPurchased).toBe(true);
    expect(result.hasInsuranceContract).toBe(false);
    expect(result.isNewCar).toBe(true);
    expect(result.purchasePrice).toBe(25_000);
    expect(result.proofOfPurchasePrice).toBe(0);
    expect(result.carValue).toBe(18_000);
    expect(result.depreciationCostKm).toBe(0.12);
    expect(result.owner).toEqual({ id: '550e8400-e29b-41d4-a716-446655440099' });
    expect(result.simulation).toEqual({ id: sim.id });
    expect(result.street).toBeNull();
    expect(result.houseNumber).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.carValueStatus).toBe(CarOnboardingCarValueStatus.TODO);
    expect(result.insurer).toBeNull();
    expect(result.insurerContractStartedAt).toBeNull();
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.TODO);
    expect(result.hasExistingRoadAssistancePlan).toBeNull();
    expect(result.roadAssistancePlanStatus).toBe(CarOnboardingRoadAssistancePlanStatus.TODO);
    expect(result.infoSessionDate).toBeNull();
    expect(result.infoSessionPcId).toBeNull();
    expect(result.infoSessionStatus).toBe(CarOnboardingInfoSessionStatus.TODO);
    expect(result.carPcId).toBeNull();
    expect(result.statusInPreparation).toBe(CarOnboardingInPreparationStatus.OPEN);
    expect(result.lastPreparationNudgeEmail).toBeNull();
  });

  it('defaults null purchase price and result fields to zero', () => {
    const sim = simulation({
      purchasePrice: null,
      resultEstimatedCarValue: null,
      resultDepreciationCostKm: null,
    });

    const result = carOnboardingFromSimulation(sim, { ownerId: '550e8400-e29b-41d4-a716-446655440099' });

    expect(result.purchasePrice).toBe(0);
    expect(result.carValue).toBe(0);
    expect(result.depreciationCostKm).toBe(0);
  });

  it('rounds depreciation cost per km to 4 decimal places', () => {
    const sim = simulation({
      resultDepreciationCostKm: 0.123456789,
    });

    const result = carOnboardingFromSimulation(sim, { ownerId: '550e8400-e29b-41d4-a716-446655440099' });

    expect(result.depreciationCostKm).toBe(0.1235);
  });
});

describe('isCarInfoSectionComplete', () => {
  const catalogFields = {
    brand: { id: '550e8400-e29b-41d4-a716-446655440001' },
    fuelType: { id: '550e8400-e29b-41d4-a716-446655440002' },
    carType: { id: '550e8400-e29b-41d4-a716-446655440003' },
  };

  const registrationDocuments = {
    registrationCertificateFront: { id: '550e8400-e29b-41d4-a716-446655440020' },
    registrationCertificateBack: { id: '550e8400-e29b-41d4-a716-446655440021' },
  };

  it('returns false when any car relation is missing', () => {
    expect(isCarInfoSectionComplete(carOnboarding())).toBe(false);
    expect(
      isCarInfoSectionComplete(
        carOnboarding({
          brand: { id: '550e8400-e29b-41d4-a716-446655440001' },
          fuelType: { id: '550e8400-e29b-41d4-a716-446655440002' },
        }),
      ),
    ).toBe(false);
  });

  it('returns true when brand, fuelType, and carType are set with required documents', () => {
    expect(
      isCarInfoSectionComplete(
        carOnboarding({
          ...catalogFields,
          ...registrationDocuments,
        }),
      ),
    ).toBe(true);
  });

  it('returns true when car type other is set without catalog car type', () => {
    expect(
      isCarInfoSectionComplete(
        carOnboarding({
          brand: { id: '550e8400-e29b-41d4-a716-446655440001' },
          fuelType: { id: '550e8400-e29b-41d4-a716-446655440002' },
          carType: null,
          carTypeOther: 'Custom model',
          ...registrationDocuments,
        }),
      ),
    ).toBe(true);
  });

  it('returns false when catalog fields are set but required documents are missing', () => {
    expect(isCarInfoSectionComplete(carOnboarding(catalogFields))).toBe(false);
  });
});

describe('areCarInfoDocumentsComplete', () => {
  const registrationDocuments = {
    registrationCertificateFront: { id: '550e8400-e29b-41d4-a716-446655440020' },
    registrationCertificateBack: { id: '550e8400-e29b-41d4-a716-446655440021' },
  };

  describe('not purchased', () => {
    it('returns false when registration front or back is missing', () => {
      expect(areCarInfoDocumentsComplete(carOnboarding({ isPurchased: false }))).toBe(false);
      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: false,
            registrationCertificateFront: registrationDocuments.registrationCertificateFront,
          }),
        ),
      ).toBe(false);
    });

    it('returns true with registration front and back when car is 4 years old or less', () => {
      const recent = addCalendarYears(calendarDateToday(), -2);

      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: false,
            firstRegisteredAt: recent,
            ...registrationDocuments,
          }),
        ),
      ).toBe(true);
    });

    it('returns false when car is older than 4 years and inspection certificate is missing', () => {
      const old = addCalendarYears(calendarDateToday(), -5);

      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: false,
            firstRegisteredAt: old,
            ...registrationDocuments,
          }),
        ),
      ).toBe(false);
    });

    it('returns true when car is older than 4 years with all required documents', () => {
      const old = addCalendarYears(calendarDateToday(), -5);

      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: false,
            firstRegisteredAt: old,
            ...registrationDocuments,
            inspectionCertificate: { id: '550e8400-e29b-41d4-a716-446655440022' },
          }),
        ),
      ).toBe(true);
    });
  });

  describe('purchased, not new', () => {
    it('returns false when pink form is missing', () => {
      expect(areCarInfoDocumentsComplete(carOnboarding({ isPurchased: true, isNewCar: false }))).toBe(false);
    });

    it('returns true when pink form is present', () => {
      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: true,
            isNewCar: false,
            pinkForm: { id: '550e8400-e29b-41d4-a716-446655440023' },
          }),
        ),
      ).toBe(true);
    });
  });

  describe('purchased and new', () => {
    it('returns false when proof of purchase is missing', () => {
      expect(areCarInfoDocumentsComplete(carOnboarding({ isPurchased: true, isNewCar: true }))).toBe(false);
    });

    it('returns true when proof of purchase is present', () => {
      expect(
        areCarInfoDocumentsComplete(
          carOnboarding({
            isPurchased: true,
            isNewCar: true,
            proofOfPurchase: { id: '550e8400-e29b-41d4-a716-446655440024' },
          }),
        ),
      ).toBe(true);
    });
  });
});

describe('isInfoSessionSectionComplete', () => {
  it('returns true only when info session status is done', () => {
    expect(isInfoSessionSectionComplete(carOnboarding({ infoSessionStatus: CarOnboardingInfoSessionStatus.DONE }))).toBe(true);
    expect(isInfoSessionSectionComplete(carOnboarding({ infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED }))).toBe(false);
    expect(isInfoSessionSectionComplete(carOnboarding())).toBe(false);
  });
});

describe('isInfoSessionEnrolled', () => {
  it('returns true when status is enrolled or done', () => {
    expect(isInfoSessionEnrolled(carOnboarding({ infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED }))).toBe(true);
    expect(isInfoSessionEnrolled(carOnboarding({ infoSessionStatus: CarOnboardingInfoSessionStatus.DONE }))).toBe(true);
    expect(isInfoSessionEnrolled(carOnboarding())).toBe(false);
  });
});

describe('isPreparationConfirmed', () => {
  it('returns true when preparationConfirmedAt is set', () => {
    expect(isPreparationConfirmed(carOnboarding({ preparationConfirmedAt: new Date('2026-06-21T10:00:00') }))).toBe(true);
    expect(isPreparationConfirmed(carOnboarding())).toBe(false);
  });
});

describe('isCarOnboardingDueForPreparationNudge', () => {
  const now = new Date('2026-08-19T12:00:00Z');

  it('is due when preparation is open, unconfirmed, and never nudged', () => {
    expect(isCarOnboardingEligibleForPreparationNudge(carOnboarding())).toBe(true);
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding(), now)).toBe(true);
  });

  it('is not due when the owner confirmed, or preparation is ready or locked', () => {
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding({ preparationConfirmedAt: new Date('2026-08-18T00:00:00Z') }), now)).toBe(false);
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding({ statusInPreparation: CarOnboardingInPreparationStatus.READY }), now)).toBe(
      false,
    );
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding({ statusInPreparation: CarOnboardingInPreparationStatus.LOCKED }), now)).toBe(
      false,
    );
  });

  it('is not due when a nudge was sent within the last 7 days', () => {
    const recent = new Date(now.getTime() - PREPARATION_NUDGE_COOLDOWN_MS);
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding({ lastPreparationNudgeEmail: recent }), now)).toBe(false);
  });

  it('is due when the last nudge is older than 7 days', () => {
    const stale = new Date(now.getTime() - PREPARATION_NUDGE_COOLDOWN_MS - 1);
    expect(isCarOnboardingDueForPreparationNudge(carOnboarding({ lastPreparationNudgeEmail: stale }), now)).toBe(true);
  });
});

describe('isPreparationConfirmable', () => {
  it('returns true when sections are complete with info session enrolled and not yet confirmed', () => {
    expect(
      isPreparationConfirmable(
        completeCarOnboarding({
          preparationConfirmedAt: null,
          infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
        }),
      ),
    ).toBe(true);
  });

  it('returns false when already confirmed', () => {
    expect(isPreparationConfirmable(completeCarOnboarding())).toBe(false);
  });

  it('returns false when info session is not enrolled', () => {
    expect(
      isPreparationConfirmable(
        completeCarOnboarding({
          preparationConfirmedAt: null,
          infoSessionStatus: CarOnboardingInfoSessionStatus.TODO,
        }),
      ),
    ).toBe(false);
  });

  it('returns false when locked', () => {
    expect(
      isPreparationConfirmable(
        completeCarOnboarding({
          preparationConfirmedAt: null,
          infoSessionStatus: CarOnboardingInfoSessionStatus.ENROLLED,
          statusInPreparation: CarOnboardingInPreparationStatus.LOCKED,
        }),
      ),
    ).toBe(false);
  });
});

describe('isPlayConnectorSectionComplete', () => {
  it('returns true only when owner has play connector configured', () => {
    expect(isPlayConnectorSectionComplete(carOnboarding({ owner: { id: 'owner-1', hasPlayConnector: true } }))).toBe(true);
    expect(isPlayConnectorSectionComplete(carOnboarding({ owner: { id: 'owner-1' } }))).toBe(false);
    expect(isPlayConnectorSectionComplete(carOnboarding())).toBe(false);
  });
});

describe('isUserInfoSectionComplete', () => {
  it('returns false when street, houseNumber, town, or phone is missing', () => {
    expect(isUserInfoSectionComplete(carOnboarding())).toBe(false);
    expect(
      isUserInfoSectionComplete(
        carOnboarding({
          street: 'Main Street',
          houseNumber: '1',
          town: { id: '550e8400-e29b-41d4-a716-446655440099' },
        }),
      ),
    ).toBe(false);
    expect(
      isUserInfoSectionComplete(
        carOnboarding({
          street: 'Main Street',
          town: { id: '550e8400-e29b-41d4-a716-446655440099' },
          phone: '+32 470 00 00 00',
        }),
      ),
    ).toBe(false);
  });

  it('returns true when street, houseNumber, town, and phone are set', () => {
    expect(
      isUserInfoSectionComplete(
        carOnboarding({
          street: 'Main Street',
          houseNumber: '1',
          town: { id: '550e8400-e29b-41d4-a716-446655440099' },
          phone: '+32 470 00 00 00',
        }),
      ),
    ).toBe(true);
  });

  it('returns false when phone format is invalid', () => {
    expect(
      isUserInfoSectionComplete(
        carOnboarding({
          street: 'Main Street',
          houseNumber: '1',
          town: { id: '550e8400-e29b-41d4-a716-446655440099' },
          phone: 'invalid',
        }),
      ),
    ).toBe(false);
  });
});

describe('isInsurerSectionComplete', () => {
  it('returns false when insurer status is todo', () => {
    expect(isInsurerSectionComplete(carOnboarding({ insurerStatus: CarOnboardingInsurerStatus.TODO }))).toBe(false);
  });

  it('returns true when insurer status is ready or not applicable', () => {
    expect(isInsurerSectionComplete(carOnboarding({ insurerStatus: CarOnboardingInsurerStatus.READY }))).toBe(true);
    expect(isInsurerSectionComplete(carOnboarding({ insurerStatus: CarOnboardingInsurerStatus.NOT_APPLICABLE }))).toBe(true);
  });
});

describe('canUpdateInsurer', () => {
  it('returns true when insurer status is todo', () => {
    expect(canUpdateInsurer(carOnboarding({ insurerStatus: CarOnboardingInsurerStatus.TODO }))).toBe(true);
  });

  it('returns true for purchased cars without insurance when status is not applicable', () => {
    expect(
      canUpdateInsurer(
        carOnboarding({
          isPurchased: true,
          hasInsuranceContract: false,
          insurerStatus: CarOnboardingInsurerStatus.NOT_APPLICABLE,
        }),
      ),
    ).toBe(true);
  });

  it('returns false when insurer status is ready', () => {
    expect(canUpdateInsurer(carOnboarding({ insurerStatus: CarOnboardingInsurerStatus.READY }))).toBe(false);
  });

  it('returns false for existing cars when status is not applicable', () => {
    expect(
      canUpdateInsurer(
        carOnboarding({
          isPurchased: false,
          hasInsuranceContract: false,
          insurerStatus: CarOnboardingInsurerStatus.NOT_APPLICABLE,
        }),
      ),
    ).toBe(false);
  });
});

describe('isInsurerContractStartedWithinLastYear', () => {
  it('returns false without a start date', () => {
    expect(isInsurerContractStartedWithinLastYear(null)).toBe(false);
  });

  it('returns true when contract started within the last year', () => {
    const sixMonthsAgo = addCalendarMonths(calendarDateToday(), -6);
    expect(isInsurerContractStartedWithinLastYear(sixMonthsAgo)).toBe(true);
  });

  it('returns false when contract started more than a year ago', () => {
    expect(isInsurerContractStartedWithinLastYear('2020-01-15')).toBe(false);
  });

  it('returns false when contract starts in the future', () => {
    expect(isInsurerContractStartedWithinLastYear('2026-06-02', '2026-06-01')).toBe(false);
  });

  it('returns true when contract starts today', () => {
    expect(isInsurerContractStartedWithinLastYear('2026-06-01', '2026-06-01')).toBe(true);
  });
});

describe('isInsurerContractStartedInFuture', () => {
  it('returns true for a date after today', () => {
    expect(isInsurerContractStartedInFuture('2026-06-02', '2026-06-01')).toBe(true);
  });

  it('returns false for today or earlier', () => {
    expect(isInsurerContractStartedInFuture('2026-06-01', '2026-06-01')).toBe(false);
    expect(isInsurerContractStartedInFuture('2025-06-01', '2026-06-01')).toBe(false);
  });
});

describe('applyInsurerStatus', () => {
  it('sets not applicable and clears fields when hasInsuranceContract is false', () => {
    const result = applyInsurerStatus(
      carOnboarding({
        isPurchased: false,
        hasInsuranceContract: false,
        insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
        insurerContractStartedAt: '2020-01-15',
        insurerStatus: CarOnboardingInsurerStatus.READY,
      }),
    );
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.NOT_APPLICABLE);
    expect(result.insurer).toBeNull();
    expect(result.insurerContractStartedAt).toBeNull();
    expect(result.insurerAnnouncedPriceIncrease).toBe(false);
  });

  it('keeps todo for purchased cars until the insurer step is completed', () => {
    const result = applyInsurerStatus(
      carOnboarding({
        isPurchased: true,
        hasInsuranceContract: false,
        insurerStatus: CarOnboardingInsurerStatus.TODO,
      }),
    );
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.TODO);
  });

  it('sets not applicable for purchased cars after the insurer step is completed', () => {
    const result = applyInsurerStatus(
      carOnboarding({
        isPurchased: true,
        hasInsuranceContract: false,
        insurerStatus: CarOnboardingInsurerStatus.NOT_APPLICABLE,
      }),
    );
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.NOT_APPLICABLE);
    expect(result.insurer).toBeNull();
    expect(result.insurerContractStartedAt).toBeNull();
  });

  it('sets ready when insurer and date are set', () => {
    const result = applyInsurerStatus(
      carOnboarding({
        hasInsuranceContract: true,
        insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
        insurerContractStartedAt: '2020-01-15',
      }),
    );
    expect(result.insurerStatus).toBe(CarOnboardingInsurerStatus.READY);
  });

  it('sets todo when insurer or date is missing', () => {
    expect(
      applyInsurerStatus(
        carOnboarding({
          hasInsuranceContract: true,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
        }),
      ).insurerStatus,
    ).toBe(CarOnboardingInsurerStatus.TODO);
    expect(applyInsurerStatus(carOnboarding({ hasInsuranceContract: true })).insurerStatus).toBe(CarOnboardingInsurerStatus.TODO);
  });

  it('clears insurerAnnouncedPriceIncrease when contract is not within the last year', () => {
    const result = applyInsurerStatus(
      carOnboarding({
        hasInsuranceContract: true,
        insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
        insurerContractStartedAt: '2020-01-15',
        insurerAnnouncedPriceIncrease: true,
      }),
    );
    expect(result.insurerAnnouncedPriceIncrease).toBe(false);
  });

  it('keeps insurerAnnouncedPriceIncrease when contract is within the last year', () => {
    const sixMonthsAgo = addCalendarMonths(calendarDateToday(), -6);
    const result = applyInsurerStatus(
      carOnboarding({
        hasInsuranceContract: true,
        insurer: { id: '550e8400-e29b-41d4-a716-446655440010' },
        insurerContractStartedAt: sixMonthsAgo,
        insurerAnnouncedPriceIncrease: true,
      }),
    );
    expect(result.insurerAnnouncedPriceIncrease).toBe(true);
  });
});

describe('applyRoadAssistancePlanStatus', () => {
  it('stays todo and clears existing plan details when the choice is unanswered', () => {
    const result = applyRoadAssistancePlanStatus(
      carOnboarding({
        hasExistingRoadAssistancePlan: null,
        existingRoadAssistancePlanEndDate: '2026-12-31',
        roadAssistancePlanDescription: 'VAB Europa',
        roadAssistancePlan: { id: '550e8400-e29b-41d4-a716-446655440011' },
      }),
    );
    expect(result.existingRoadAssistancePlanEndDate).toBeNull();
    expect(result.roadAssistancePlanDescription).toBeNull();
    expect(result.roadAssistancePlan).toEqual({ id: '550e8400-e29b-41d4-a716-446655440011' });
    expect(result.roadAssistancePlanStatus).toBe(CarOnboardingRoadAssistancePlanStatus.TODO);
  });

  it('clears existing plan details when hasExistingRoadAssistancePlan is false', () => {
    const result = applyRoadAssistancePlanStatus(
      carOnboarding({
        hasExistingRoadAssistancePlan: false,
        existingRoadAssistancePlanEndDate: '2026-12-31',
        roadAssistancePlanDescription: 'VAB Europa',
        roadAssistancePlan: { id: '550e8400-e29b-41d4-a716-446655440011' },
      }),
    );
    expect(result.existingRoadAssistancePlanEndDate).toBeNull();
    expect(result.roadAssistancePlanDescription).toBeNull();
    expect(result.roadAssistancePlanStatus).toBe(CarOnboardingRoadAssistancePlanStatus.READY);
  });

  it('sets ready when existing details are complete even without a desired plan', () => {
    expect(
      applyRoadAssistancePlanStatus(
        carOnboarding({
          hasExistingRoadAssistancePlan: false,
          roadAssistancePlan: null,
        }),
      ).roadAssistancePlanStatus,
    ).toBe(CarOnboardingRoadAssistancePlanStatus.READY);

    expect(
      applyRoadAssistancePlanStatus(
        carOnboarding({
          hasExistingRoadAssistancePlan: true,
          existingRoadAssistancePlanEndDate: '2026-12-31',
          roadAssistancePlanDescription: 'VAB Europa',
        }),
      ).roadAssistancePlanStatus,
    ).toBe(CarOnboardingRoadAssistancePlanStatus.READY);
  });

  it('sets todo when existing end date is missing', () => {
    expect(
      applyRoadAssistancePlanStatus(
        carOnboarding({
          hasExistingRoadAssistancePlan: true,
          roadAssistancePlanDescription: 'VAB Europa',
          roadAssistancePlan: { id: '550e8400-e29b-41d4-a716-446655440011' },
        }),
      ).roadAssistancePlanStatus,
    ).toBe(CarOnboardingRoadAssistancePlanStatus.TODO);
  });

  it('sets todo when existing plan name is missing', () => {
    expect(
      applyRoadAssistancePlanStatus(
        carOnboarding({
          hasExistingRoadAssistancePlan: true,
          existingRoadAssistancePlanEndDate: '2026-12-31',
          roadAssistancePlanDescription: '   ',
        }),
      ).roadAssistancePlanStatus,
    ).toBe(CarOnboardingRoadAssistancePlanStatus.TODO);
  });

  it('trims the existing plan name when present', () => {
    const result = applyRoadAssistancePlanStatus(
      carOnboarding({
        hasExistingRoadAssistancePlan: true,
        existingRoadAssistancePlanEndDate: '2026-12-31',
        roadAssistancePlanDescription: '  VAB Europa  ',
      }),
    );
    expect(result.roadAssistancePlanDescription).toBe('VAB Europa');
    expect(result.roadAssistancePlanStatus).toBe(CarOnboardingRoadAssistancePlanStatus.READY);
  });
});

describe('isRoadAssistancePlanSectionComplete', () => {
  it('returns false when status is todo', () => {
    expect(isRoadAssistancePlanSectionComplete(carOnboarding())).toBe(false);
  });

  it('returns true when status is ready', () => {
    expect(isRoadAssistancePlanSectionComplete(carOnboarding({ roadAssistancePlanStatus: CarOnboardingRoadAssistancePlanStatus.READY }))).toBe(
      true,
    );
  });
});

describe('isCarStickerSectionComplete', () => {
  it('returns true when at least one extra sticker is saved', () => {
    expect(isCarStickerSectionComplete(carOnboarding({ carStickers: [{ id: '550e8400-e29b-41d4-a716-446655440012', name: 'Classic' }] }))).toBe(
      true,
    );
  });

  it('returns true when no extra stickers are saved', () => {
    expect(isCarStickerSectionComplete(carOnboarding({ carStickers: [] }))).toBe(true);
  });
});

describe('isCarOlderThanFourYears', () => {
  it('returns false when firstRegisteredAt is null', () => {
    expect(isCarOlderThanFourYears(null)).toBe(false);
  });

  it('returns false when car is less than 4 years old', () => {
    const recent = addCalendarYears(calendarDateToday(), -2);
    expect(isCarOlderThanFourYears(recent)).toBe(false);
  });

  it('returns true when car is older than 4 years', () => {
    const old = addCalendarYears(calendarDateToday(), -5);
    expect(isCarOlderThanFourYears(old)).toBe(true);
  });

  it('counts the car as older from the day it turns 4 in Belgium', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-29T21:59:00.000Z') });
    try {
      expect(isCarOlderThanFourYears('2022-06-30')).toBe(false);
      vi.setSystemTime(new Date('2026-06-29T22:00:00.000Z'));
      expect(isCarOlderThanFourYears('2022-06-30')).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('share start date helpers', () => {
  const today = '2026-08-07'; // 7 Aug 2026

  it('ceils to the first of the next month when not already the 1st', () => {
    expect(ceilToFirstOfMonth('2026-03-15')).toEqual('2026-04-01');
    expect(ceilToFirstOfMonth('2026-03-01')).toEqual('2026-03-01');
  });

  it('uses the first of this or next month when there is no insurance contract', () => {
    expect(getEarliestShareStartDate({ hasInsuranceContract: false, insurerContractStartedAt: null, insurer: null }, today)).toEqual(
      '2026-09-01',
    );
    expect(getEarliestShareStartDate({ hasInsuranceContract: false, insurerContractStartedAt: null, insurer: null }, '2026-08-01')).toEqual(
      '2026-08-01',
    );
  });

  it('uses contract start plus one year when the contract is less than a year old', () => {
    const contractStart = '2026-01-15'; // 15 Jan 2026
    expect(getEarliestShareStartDate({ hasInsuranceContract: true, insurerContractStartedAt: contractStart, insurer: null }, today)).toEqual(
      '2027-02-01',
    ); // ceil of 15 Jan 2027
  });

  it('uses today plus two months when the contract is a year or older', () => {
    const contractStart = '2024-01-15';
    expect(getEarliestShareStartDate({ hasInsuranceContract: true, insurerContractStartedAt: contractStart, insurer: null }, today)).toEqual(
      '2026-11-01',
    ); // ceil of 7 Oct 2026 → 1 Nov 2026
  });

  it('uses the first of this or next month when the insurer supports instant onboarding', () => {
    const contractStart = '2026-01-15';
    expect(
      getEarliestShareStartDate(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: true },
        },
        today,
      ),
    ).toEqual('2026-09-01');
  });

  it('keeps insurance wait rules when the insurer does not support instant onboarding', () => {
    const contractStart = '2026-01-15';
    expect(
      getEarliestShareStartDate(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: false },
        },
        today,
      ),
    ).toEqual('2027-02-01');
  });

  it('caps the latest share start at the first of the month 18 months out', () => {
    expect(getLatestShareStartDate(today)).toEqual('2028-02-01'); // Feb 2028
  });

  it('validates first-of-month dates within earliest and latest', () => {
    const onboarding = { hasInsuranceContract: false, insurerContractStartedAt: null, insurer: null };
    expect(isValidShareStartDate('2026-09-01', onboarding, today)).toBe(true);
    expect(isValidShareStartDate('2026-08-01', onboarding, today)).toBe(false);
    expect(isValidShareStartDate('2026-08-15', onboarding, today)).toBe(false);
    expect(isValidShareStartDate('2026-07-01', onboarding, today)).toBe(false);
    expect(isValidShareStartDate('2028-03-01', onboarding, today)).toBe(false);
  });

  it('keeps an already-saved current-month date valid after the 1st', () => {
    const shareStartDate = '2026-08-01';
    const onboarding = { hasInsuranceContract: false, insurerContractStartedAt: null, insurer: null, shareStartDate };
    expect(isValidShareStartDate(shareStartDate, onboarding, today)).toBe(true);
    expect(isValidShareStartDate('2026-08-01', { hasInsuranceContract: false, insurerContractStartedAt: null, insurer: null }, today)).toBe(
      false,
    );
  });

  it('marks the section complete when share start date and valid car name are set', () => {
    expect(isShareStartSectionComplete({ shareStartDate: null, carName: null })).toBe(false);
    expect(isShareStartSectionComplete({ shareStartDate: startOfCalendarMonth(today), carName: null })).toBe(false);
    expect(isShareStartSectionComplete({ shareStartDate: startOfCalendarMonth(today), carName: 'ab' })).toBe(false);
    expect(isShareStartSectionComplete({ shareStartDate: startOfCalendarMonth(today), carName: 'abc' })).toBe(true);
    expect(isShareStartSectionComplete({ shareStartDate: startOfCalendarMonth(today), carName: 'a!' })).toBe(false);
  });

  it('clears share start when insurance fields that affect earliest date change', () => {
    const shareStartDate = '2026-11-01';
    expect(
      shouldClearShareStartOnInsurerChange(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: '2020-01-15',
          insurer: null,
          shareStartDate,
        },
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: '2021-06-01',
          insurer: null,
        },
        today,
      ),
    ).toBe(true);

    expect(
      shouldClearShareStartOnInsurerChange(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: '2020-01-15',
          insurer: null,
          shareStartDate,
        },
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: '2020-01-15',
          insurer: null,
        },
        today,
      ),
    ).toBe(false);
  });

  it('clears share start when switching to or from instant onboarding', () => {
    const shareStartDate = '2026-11-01';
    const contractStart = '2020-01-15';
    expect(
      shouldClearShareStartOnInsurerChange(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: false },
          shareStartDate,
        },
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: true },
        },
        today,
      ),
    ).toBe(true);

    expect(
      shouldClearShareStartOnInsurerChange(
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: true },
          shareStartDate,
        },
        {
          hasInsuranceContract: true,
          insurerContractStartedAt: contractStart,
          insurer: { id: '550e8400-e29b-41d4-a716-446655440010', supportsInstantOnboarding: true },
        },
        today,
      ),
    ).toBe(false);
  });

  it('does not clear a grandfathered current-month date when insurance fields are unchanged', () => {
    const shareStartDate = '2026-08-01';
    expect(
      shouldClearShareStartOnInsurerChange(
        {
          hasInsuranceContract: false,
          insurerContractStartedAt: null,
          insurer: null,
          shareStartDate,
        },
        {
          hasInsuranceContract: false,
          insurerContractStartedAt: null,
          insurer: null,
        },
        today,
      ),
    ).toBe(false);
  });
});
