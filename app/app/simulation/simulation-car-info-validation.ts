import { formatDateForInput, parseDateInput } from '@/app/components/form/date-input-helpers';

export const CAR_TYPE_OTHER = '__other__';

export type SimulationCarInfoValues = {
  isCommercialVehicle: boolean;
  townId: string;
  brandId: string;
  fuelTypeId: string;
  carTypeId: string;
  carTypeOther: string;
  seats: string;
  carChoice: 'existing' | 'newCar' | null;
  isNewCar: boolean;
  mileage: string;
  firstRegisteredAt: string;
  ownerKmPerYear: string;
  purchaseAmountInclVat: string;
};

export type SimulationCarInfoFieldErrors = {
  townId?: 'required';
  brandId?: 'required';
  fuelTypeId?: 'required';
  carTypeId?: 'required';
  carTypeOther?: 'required';
  seats?: 'invalid';
  purchaseAmountInclVat?: 'invalid';
  mileage?: 'invalid';
  firstRegisteredAt?: 'required' | 'invalid' | 'future';
  ownerKmPerYear?: 'invalid';
};

function parsePositiveInt(value: string): number | null {
  const n = value.trim() ? parseInt(value.trim(), 10) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseNonNegativeInt(value: string): number | null {
  const n = value.trim() ? parseInt(value.trim(), 10) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : null;
}

function parsePositiveAmount(value: string): number | null {
  const n = value.trim() ? parseFloat(value.replace(/,/g, '.')) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

function firstRegistrationError(value: string, todayIso: string): 'required' | 'invalid' | 'future' | undefined {
  const trimmed = value.trim();
  if (!trimmed) return 'required';
  const date = parseDateInput(trimmed);
  if (!date) return 'invalid';
  if (formatDateForInput(date) > todayIso) return 'future';
  return undefined;
}

export function getSimulationCarInfoFieldErrors(values: SimulationCarInfoValues, now: Date = new Date()): SimulationCarInfoFieldErrors {
  if (values.isCommercialVehicle) return {};

  const errors: SimulationCarInfoFieldErrors = {};
  const todayIso = formatDateForInput(now);
  const needsMileageAndRegistration = values.carChoice === 'existing' || (values.carChoice === 'newCar' && !values.isNewCar);

  if (!values.townId) errors.townId = 'required';
  if (!values.brandId) errors.brandId = 'required';
  if (!values.fuelTypeId) errors.fuelTypeId = 'required';
  if (!values.carTypeId) errors.carTypeId = 'required';

  if (values.carTypeId === CAR_TYPE_OTHER && !values.carTypeOther.trim()) {
    errors.carTypeOther = 'required';
  }

  const seatsNum = parseInt(values.seats.trim(), 10);
  if (!Number.isInteger(seatsNum) || seatsNum < 1) {
    errors.seats = 'invalid';
  }

  if (values.carChoice === 'newCar' && parsePositiveAmount(values.purchaseAmountInclVat) === null) {
    errors.purchaseAmountInclVat = 'invalid';
  }

  if (needsMileageAndRegistration) {
    if (parseNonNegativeInt(values.mileage) === null) {
      errors.mileage = 'invalid';
    }
    const dateError = firstRegistrationError(values.firstRegisteredAt, todayIso);
    if (dateError) errors.firstRegisteredAt = dateError;
  }

  if (parsePositiveInt(values.ownerKmPerYear) === null) {
    errors.ownerKmPerYear = 'invalid';
  }

  return errors;
}

export function isSimulationCarInfoComplete(values: SimulationCarInfoValues, now: Date = new Date()): boolean {
  if (values.isCommercialVehicle) return false;
  return Object.keys(getSimulationCarInfoFieldErrors(values, now)).length === 0;
}
