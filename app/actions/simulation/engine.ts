import {
  type PriceRange,
  type SimulationEngineResult,
  SimulationPhase,
  type SimulationResultBuilder,
  SimulationResultCode,
  type SimulationRunInput,
  SimulationStepCode,
  SimulationStepIcon,
} from '@/domain/simulation.model';
import { getMessage } from '@/i18n/get-message';
import { carValueEstimator } from '@/actions/car-price-estimate/car-price-estimator';
import { InvalidCarPriceEstimateError } from '@/actions/car-price-estimate/invalid-car-price-estimate.error';
import { carInfoEstimator } from '@/actions/simulation/car-info-estimator';
import { calculateCarInsurance } from '@/actions/simulation/car-insurance-calculator';
import { calculateCarTax } from '@/actions/simulation/car-tax-calculator';
import { CarTaxOutOfCoverageError } from '@/actions/simulation/car-tax-out-of-coverage.error';
import {
  addErrorMessage,
  addInfoMessage,
  addStep,
  addSuccessMessage,
  getSimulationMessage,
  setCurrentStep,
} from '@/actions/simulation/simulation-utils';
import { type CalendarDate, addCalendarYears, calendarDateToday, calendarYear } from '@/domain/calendar-date';
import { formatPriceInThousands } from '@/domain/utils';
import { isElectricFuelType } from '@/domain/fuel-type.model';
import { dbEuroNormFindByCode } from '@/storage/euro-norm/euro-norm.read';
import { dbFiscalRegionRead } from '@/storage/fiscal-region/fiscal-region.read';
import { dbHubRead } from '@/storage/hub/hub.read';
import { dbFuelTypeRead } from '@/storage/fuel-type/fuel-type.read';
import { dbTownRead } from '@/storage/town/town.read';
import { dbProvinceRead } from '@/storage/province/province.read';
import { dbCarTypeRead } from '@/storage/car-type/car-type.read';
import type { Hub } from '@/domain/hub.model';
import { logger } from '@/lib/logger';

type AcceptanceResultCode = SimulationResultCode.CATEGORY_A | SimulationResultCode.CATEGORY_B;

function elapsedWholeSeconds(sinceMs: number): number {
  return Math.max(0, Math.round((Date.now() - sinceMs) / 1000));
}

async function resolveAcceptanceOrMaxPriceReview(
  result: SimulationEngineResult,
  hub: Hub,
  wouldHaveBeen: AcceptanceResultCode,
): Promise<SimulationEngineResult> {
  if (hub.simMaxPrice != null && result.resultEstimatedCarValue != null && result.resultEstimatedCarValue > hub.simMaxPrice) {
    const outcomeLabel = await getMessage(`simulation.resultCode.${wouldHaveBeen}`);
    const reviewMessage = await getSimulationMessage(SimulationStepCode.CAR_PRICE_MANUAL_REVIEW_WOULD_ACCEPT, {
      outcome: outcomeLabel,
      maxPrice: formatPriceInThousands(hub.simMaxPrice),
      estimatedPrice: formatPriceInThousands(result.resultEstimatedCarValue),
    });
    addInfoMessage(result, reviewMessage);
    result.resultCode = SimulationResultCode.MANUAL_REVIEW;
    result.rejectionReason = reviewMessage;
    return result;
  }
  result.resultCode = wouldHaveBeen;
  return result;
}

export async function passesMileageRule(result: SimulationResultBuilder, mileage: number, maxMileage: number): Promise<boolean> {
  const passed = mileage <= maxMileage;
  logger.debug('passesMileageRule', { mileage, maxMileage, passed });
  const status = passed ? SimulationStepIcon.OK : SimulationStepIcon.NOT_OK;
  addStep(result, status, await getSimulationMessage(SimulationStepCode.MILEAGE_LIMIT, { maxMileage }), SimulationStepCode.MILEAGE_LIMIT);
  return passed;
}

export async function passesAgeRule(result: SimulationResultBuilder, firstRegisteredAt: CalendarDate, maxAgeYears: number): Promise<boolean> {
  const params = { maxYears: maxAgeYears };
  const passed = addCalendarYears(firstRegisteredAt, maxAgeYears) > calendarDateToday();
  const status = passed ? SimulationStepIcon.OK : SimulationStepIcon.NOT_OK;
  addStep(result, status, await getSimulationMessage(SimulationStepCode.CAR_LIMIT, params), SimulationStepCode.CAR_LIMIT);
  return passed;
}

export async function runSimulationEngine(input: SimulationRunInput): Promise<SimulationEngineResult> {
  logger.debug('runSimulationEngine', {
    townId: input.town.id,
    brandId: input.brand.id,
    fuelTypeId: input.fuelType.id,
    mileage: input.mileage,
    isPurchased: input.isPurchased,
    isVan: input.isVan,
    seats: input.seats,
  });
  const startedAt = Date.now();
  const result: SimulationEngineResult = {
    resultCode: SimulationResultCode.MANUAL_REVIEW,
    steps: [],
    carInfo: null,
    currentStep: null,
  };
  try {
    const simulationResult = await tryRunSimulationEngine(input, result);
    simulationResult.duration = elapsedWholeSeconds(startedAt);
    return simulationResult;
  } catch (err) {
    result.error = err instanceof Error ? err.message : String(err);
    const stepKey = result.currentStep ?? SimulationPhase.UNKNOWN;
    const stepLabel = await getMessage(stepKey);
    const message = await getSimulationMessage(SimulationStepCode.ERROR_DURING_STEP, { step: stepLabel });
    addErrorMessage(result, message);
    result.resultCode = SimulationResultCode.MANUAL_REVIEW;
    result.duration = elapsedWholeSeconds(startedAt);
    logger.exception(err, { simulationPhase: stepKey });
    return result;
  }
}

const simulationCarIsCategoryBCandidate = (input: SimulationRunInput): boolean => {
  return input.seats >= 7 || input.isVan;
};

export async function tryRunSimulationEngine(input: SimulationRunInput, result: SimulationEngineResult): Promise<SimulationEngineResult> {
  setCurrentStep(result, SimulationPhase.INITIAL_CHECKS);
  const town = await dbTownRead(input.town.id);
  const hub = await dbHubRead(town.hub.id);
  const maxAgeYears = hub.simMaxAge;
  const maxKm = hub.simMaxKm;

  const fuelType = await dbFuelTypeRead(input.fuelType.id);
  const depreciationKm = isElectricFuelType(fuelType) ? hub.simDepreciationKmElectric : hub.simDepreciationKm;
  const kmToDepreciation = Math.max(0, depreciationKm - input.mileage);

  if (!(await passesMileageRule(result, input.mileage, maxKm))) {
    result.resultCode = SimulationResultCode.NOT_OK;
    result.rejectionReason = await getSimulationMessage(SimulationStepCode.MILEAGE_LIMIT, { maxMileage: maxKm });
    return result;
  }

  if (!(await passesAgeRule(result, input.firstRegisteredAt, maxAgeYears))) {
    result.resultCode = SimulationResultCode.NOT_OK;
    result.rejectionReason = await getSimulationMessage(SimulationStepCode.CAR_LIMIT, { maxYears: maxAgeYears });
    return result;
  }

  if (!input.isPurchased) {
    setCurrentStep(result, SimulationPhase.PRICE_ESTIMATION);
    let priceRange: PriceRange;
    try {
      priceRange = await carValueEstimator(
        input.brand.id,
        fuelType,
        input.carType?.id ?? null,
        input.carTypeOther,
        input.firstRegisteredAt,
        depreciationKm,
        input.backtestYear,
      );
    } catch (err) {
      if (err instanceof InvalidCarPriceEstimateError) {
        const message = await getSimulationMessage(SimulationStepCode.PRICE_ESTIMATION_FAILED);
        addErrorMessage(result, message);
        result.resultCode = SimulationResultCode.MANUAL_REVIEW;
        result.rejectionReason = message;
        return result;
      }
      throw err;
    }
    result.estimate = priceRange;
    const percentageDepreciated = Math.min(input.mileage, depreciationKm) / depreciationKm;
    const estimatedCarValue = priceRange.min + (priceRange.price - priceRange.min) * (1 - percentageDepreciated);

    result.resultEstimatedCarValue = Math.round(estimatedCarValue);
    if (result.resultEstimatedCarValue <= 0) {
      const message = await getSimulationMessage(SimulationStepCode.PRICE_ESTIMATION_FAILED);
      addErrorMessage(result, message);
      result.resultCode = SimulationResultCode.MANUAL_REVIEW;
      result.rejectionReason = message;
      return result;
    }
    const priceParams = { price: formatPriceInThousands(estimatedCarValue) };
    addInfoMessage(result, await getSimulationMessage(SimulationStepCode.PRICE_ESTIMATED, priceParams));
  } else {
    result.resultEstimatedCarValue = input.purchasePrice;
  }

  setCurrentStep(result, SimulationPhase.CAR_INFO);
  const estimatedBuildYear = input.isPurchased && input.isNewCar ? new Date().getFullYear() : calendarYear(input.firstRegisteredAt);
  const carInfo = await carInfoEstimator(input.brand.id, fuelType, input.carType?.id ?? null, input.carTypeOther, estimatedBuildYear);
  addInfoMessage(
    result,
    await getSimulationMessage(SimulationStepCode.CAR_INFO_ESTIMATED, {
      cylinderCc: carInfo.cylinderCc,
      co2: carInfo.co2Emission,
      ecoscore: carInfo.ecoscore,
      euroNorm: carInfo.euroNormCode ?? '—',
    }),
  );
  result.carInfo = carInfo;
  result.resultEuroNorm = carInfo.euroNormCode;
  result.resultConsumption = carInfo.consumption;
  result.resultCc = carInfo.cylinderCc;
  result.resultCo2 = carInfo.co2Emission;

  setCurrentStep(result, SimulationPhase.CAR_TAX);
  const province = await dbProvinceRead(town.province.id);
  const fiscalRegion = await dbFiscalRegionRead(province.fiscalRegion.id);
  const euroNorm = carInfo?.euroNormCode != null ? await dbEuroNormFindByCode(carInfo.euroNormCode) : null;
  let taxRate: number;
  try {
    taxRate = await calculateCarTax(result, {
      fiscalRegion,
      fuelType,
      firstRegistrationDate: input.firstRegisteredAt,
      cc: carInfo?.cylinderCc,
      co2Emission: carInfo?.co2Emission,
      euroNorm,
    });
  } catch (err) {
    if (err instanceof CarTaxOutOfCoverageError) {
      const message = await getSimulationMessage(SimulationStepCode.CAR_TAX_FAILED);
      addErrorMessage(result, message);
      result.resultCode = SimulationResultCode.MANUAL_REVIEW;
      result.rejectionReason = message;
      return result;
    }
    throw err;
  }
  result.resultTaxCostPerYear = taxRate;

  setCurrentStep(result, SimulationPhase.CAR_INSURANCE);
  const insurancePrice = await calculateCarInsurance(result, result.resultEstimatedCarValue!, new Date());
  result.resultInsuranceCostPerYear = insurancePrice;

  setCurrentStep(result, SimulationPhase.KM_RATE);
  result.resultInspectionCostPerYear = hub.simInspectionCostPerYear;
  result.resultMaintenanceCostPerYear = hub.simMaintenanceCostPerYear;

  result.resultMinSharedKm = hub.minSharedKm;
  result.resultAvgSharedKm = hub.avgSharedKm;
  result.resultMaxSharedKm = hub.maxSharedKm;
  const estimatedTotalYearlyMileage = input.ownerKmPerYear + hub.avgSharedKm;

  addInfoMessage(
    result,
    await getSimulationMessage(SimulationStepCode.ESTIMATED_TOTAL_YEARLY_MILEAGE, {
      estimatedTotalYearlyMileage: formatPriceInThousands(estimatedTotalYearlyMileage),
      ownerKmPerYear: formatPriceInThousands(input.ownerKmPerYear),
    }),
  );

  const fixedYearCost = hub.simInspectionCostPerYear + hub.simMaintenanceCostPerYear + insurancePrice! + taxRate;
  addInfoMessage(
    result,
    await getSimulationMessage(SimulationStepCode.FIXED_YEAR_COST, { fixedYearCost: formatPriceInThousands(fixedYearCost) }),
  );

  const fuelCostPerKm = (fuelType.pricePer * carInfo.consumption) / 100;
  addInfoMessage(
    result,
    await getSimulationMessage(SimulationStepCode.FUEL_COST_PER_KM, { fuelCostPerKm: Math.round(fuelCostPerKm * 100) / 100 }),
  );

  let depreciationCostKm = kmToDepreciation > 0 ? result.resultEstimatedCarValue! / kmToDepreciation : 0;
  if (depreciationCostKm < hub.simMinDepreciationCostKm) {
    depreciationCostKm = hub.simMinDepreciationCostKm;
  }
  result.resultDepreciationCostKm = depreciationCostKm;

  addInfoMessage(
    result,
    await getSimulationMessage(SimulationStepCode.DEPRECIATION_COST_PER_KM, {
      depreciationCostPerKm: Math.round(depreciationCostKm * 10000) / 10000,
    }),
  );

  // Depreciation cost criteria rejection
  const isCategoryBOrElectric = simulationCarIsCategoryBCandidate(input) || isElectricFuelType(fuelType);
  if (
    (isCategoryBOrElectric && depreciationCostKm > hub.simAcceptedElectricDepreciationCostKm) ||
    (!isCategoryBOrElectric && depreciationCostKm > hub.simAcceptedDepreciationCostKm)
  ) {
    // Modify car value within bounds to reach acceptance criteria if possible
    const maxDepreciationCostKm = isCategoryBOrElectric ? hub.simAcceptedElectricDepreciationCostKm : hub.simAcceptedDepreciationCostKm;
    const maxCarValue = kmToDepreciation * maxDepreciationCostKm;

    if (result.estimate?.min && result.estimate?.max && maxCarValue >= result.estimate.min && maxCarValue <= result.estimate.max) {
      // Lower depreciation cost
      const values = {
        carValueBefore: result.resultEstimatedCarValue ?? 0,
        depreciationCostKmBefore: depreciationCostKm,
      };
      result.resultEstimatedCarValue = maxCarValue;
      depreciationCostKm = maxDepreciationCostKm;
      result.resultDepreciationCostKm = depreciationCostKm;
      addInfoMessage(
        result,
        await getSimulationMessage(SimulationStepCode.CAR_VALUE_ADAPTED, {
          carValueBefore: formatPriceInThousands(values.carValueBefore),
          depreciationCostKmBefore: Math.round(values.depreciationCostKmBefore * 10000) / 10000,
          carValueAfter: formatPriceInThousands(result.resultEstimatedCarValue),
          depreciationCostKmAfter: Math.round(depreciationCostKm * 10000) / 10000,
        }),
      );
    } else {
      const priceFailure = await getSimulationMessage(SimulationStepCode.PRICE_CRITERIA_NOT_MET);
      addErrorMessage(result, priceFailure, SimulationStepCode.PRICE_CRITERIA_NOT_MET);
      result.resultCode = SimulationResultCode.NOT_OK;
      result.rejectionReason = priceFailure;
      return result;
    }
  }

  const kmCost = fuelCostPerKm + fixedYearCost / estimatedTotalYearlyMileage + depreciationCostKm;
  const roundedKmCost = Math.round(kmCost * 10000) / 10000;
  result.resultRoundedKmCost = roundedKmCost;
  addInfoMessage(result, await getSimulationMessage(SimulationStepCode.KM_RATE_ESTIMATED, { estimated: roundedKmCost }));

  // Quality criteria:
  let bonusPoints = 0;
  const carType = input.carType?.id ? await dbCarTypeRead(input.carType.id) : null;
  const ecoScore = carType?.ecoscore ?? carInfo.ecoscore;
  result.resultEcoScore = ecoScore;
  if (ecoScore >= hub.simMinEcoScoreForBonus) {
    bonusPoints += 1;
    addSuccessMessage(result, await getSimulationMessage(SimulationStepCode.ECO_SCORE_BONUS, { ecoScore }));
  }

  if (input.mileage <= hub.simMaxKmForBonus) {
    bonusPoints += 1;
    addSuccessMessage(result, await getSimulationMessage(SimulationStepCode.MILEAGE_BONUS, { mileage: input.mileage }));
  }

  const age = new Date().getFullYear() - estimatedBuildYear;
  if (age <= hub.simMaxAgeForBonus) {
    bonusPoints += 1;
    addSuccessMessage(result, await getSimulationMessage(SimulationStepCode.BUILD_YEAR_BONUS, { buildYear: estimatedBuildYear }));
  }

  // Extra Bonus Rules
  if (bonusPoints < 2) {
    const bonusPointsBefore = bonusPoints;
    if (ecoScore > 68) {
      bonusPoints += 1;
    } else if (ecoScore < 58) {
      bonusPoints -= 1;
    }
    if (input.mileage < 100_000) {
      bonusPoints += 1;
    } else if (input.mileage > 160_000) {
      bonusPoints -= 1;
    }
    if (age < 5) {
      bonusPoints += 1;
    } else if (age > 10) {
      bonusPoints -= 1;
    }
    if (town.highDemand) {
      bonusPoints += 1;
    }
    if (bonusPoints !== bonusPointsBefore) {
      addSuccessMessage(result, await getSimulationMessage(SimulationStepCode.EXTRA_BONUS_POINTS, { bonusPoints }));
    }
  }

  if (bonusPoints < 2) {
    const qualityFailure = await getSimulationMessage(SimulationStepCode.QUALITY_CRITERIA_NOT_MET);
    addErrorMessage(result, qualityFailure, SimulationStepCode.QUALITY_CRITERIA_NOT_MET);
    result.resultCode = SimulationResultCode.NOT_OK;
    result.rejectionReason = qualityFailure;
    return result;
  }

  // First round of acceptances based of quality criteria
  if (roundedKmCost <= hub.simAcceptedPriceCategoryA && input.seats < 7) {
    return await resolveAcceptanceOrMaxPriceReview(result, hub, SimulationResultCode.CATEGORY_A);
  }
  if (simulationCarIsCategoryBCandidate(input) && roundedKmCost <= hub.simAcceptedPriceCategoryB) {
    return await resolveAcceptanceOrMaxPriceReview(result, hub, SimulationResultCode.CATEGORY_B);
  }

  const priceFailure = await getSimulationMessage(SimulationStepCode.PRICE_CRITERIA_NOT_MET);
  addErrorMessage(result, priceFailure, SimulationStepCode.PRICE_CRITERIA_NOT_MET);
  result.resultCode = SimulationResultCode.NOT_OK;
  result.rejectionReason = priceFailure;

  return result;
}
