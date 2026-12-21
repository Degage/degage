import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/infosession/actor', () => ({
  isNativeInfosessionsEnabled: vi.fn().mockResolvedValue(false),
}));

vi.mock('@/actions/infosession/car-onboarding-sync', () => ({
  syncCarOnboardingFromAttendanceHistory: vi.fn(),
}));

vi.mock('@/actions/simulation/read', () => ({
  readSimulation: vi.fn(),
}));

vi.mock('@/actions/user/caller-has-permission', () => ({
  callerHasPermission: vi.fn(async (caller: { role?: string } | null) => caller?.role === 'admin'),
}));

vi.mock('@/actions/feature-flag/read', () => ({
  isFeatureFlagEnabled: vi.fn(),
}));

vi.mock('@/storage/car-onboarding/car-onboarding.find-by-simulation', () => ({
  dbCarOnboardingFindBySimulationId: vi.fn(),
}));

vi.mock('@/storage/car-onboarding/car-onboarding.create', () => ({
  dbCarOnboardingCreate: vi.fn(),
}));

vi.mock('@/actions/car-onboarding/read', () => ({
  readCarOnboarding: vi.fn(),
}));

vi.mock('@/actions/car-onboarding/notify-notification-emails', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/actions/car-onboarding/notify-notification-emails')>();
  return {
    ...actual,
    notifyCarOnboardingCreated: vi.fn(),
  };
});

import { createCarOnboarding } from '@/actions/car-onboarding/create';
import { notifyCarOnboardingCreated } from '@/actions/car-onboarding/notify-notification-emails';
import { readCarOnboarding } from '@/actions/car-onboarding/read';
import { isFeatureFlagEnabled } from '@/actions/feature-flag/read';
import { readSimulation } from '@/actions/simulation/read';
import { CarOnboardingForbiddenError } from '@/actions/car-onboarding/car-onboarding-forbidden.error';
import { CarOnboardingSimulationTakenError } from '@/actions/car-onboarding/car-onboarding-simulation-taken.error';
import { SimulationResultCode } from '@/domain/simulation.model';
import { dbCarOnboardingCreate } from '@/storage/car-onboarding/car-onboarding.create';
import { dbCarOnboardingFindBySimulationId } from '@/storage/car-onboarding/car-onboarding.find-by-simulation';
import { carOnboarding } from '../../builders/car-onboarding.builder';
import { simulation } from '../../builders/simulation.builder';

describe('createCarOnboarding', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const ownerId = '550e8400-e29b-41d4-a716-446655440099';
  const mockUser = { id: ownerId, role: 'user', banned: false };
  const mockAdmin = { id: '550e8400-e29b-41d4-a716-446655440098', role: 'admin', banned: false };
  const simulationId = '550e8400-e29b-41d4-a716-446655440010';
  const createdId = '550e8400-e29b-41d4-a716-446655440000';

  it('creates from simulation with owner set to caller and notifies', async () => {
    const sim = simulation({ id: simulationId, isPurchased: true, resultCode: SimulationResultCode.CATEGORY_A });
    const createdOnboarding = carOnboarding({ id: createdId, owner: { id: ownerId, name: 'User' } });
    vi.mocked(isFeatureFlagEnabled).mockResolvedValueOnce(true);
    vi.mocked(dbCarOnboardingFindBySimulationId).mockResolvedValueOnce([]);
    vi.mocked(readSimulation).mockResolvedValueOnce(sim);
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(createdOnboarding);

    const result = await createCarOnboarding({ simulation: { id: simulationId } }, mockUser);

    expect(readSimulation).toHaveBeenCalledWith(simulationId);
    expect(dbCarOnboardingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: { id: ownerId },
        simulation: { id: simulationId },
        isPurchased: true,
        town: { id: sim.town.id },
      }),
    );
    expect(readCarOnboarding).toHaveBeenCalledWith(createdId);
    expect(notifyCarOnboardingCreated).toHaveBeenCalledWith(createdOnboarding);
    expect(result.id).toBe(createdId);
  });

  it('creates from simulation when caller id is not a uuid', async () => {
    const nonUuidCaller = { id: 'better-auth-admin-id', role: 'admin', banned: false };
    const sim = simulation({ id: simulationId });
    vi.mocked(readSimulation).mockResolvedValueOnce(sim);
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: createdId, owner: { id: nonUuidCaller.id } }));

    await createCarOnboarding({ simulation: { id: simulationId } }, nonUuidCaller);

    expect(dbCarOnboardingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: { id: nonUuidCaller.id },
      }),
    );
    expect(notifyCarOnboardingCreated).toHaveBeenCalled();
  });

  it('allows admin to create empty shell without simulation and still notifies', async () => {
    const createdOnboarding = carOnboarding({ id: createdId });
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(createdOnboarding);

    const result = await createCarOnboarding({}, mockAdmin);

    expect(readSimulation).not.toHaveBeenCalled();
    expect(dbCarOnboardingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: null,
        simulation: null,
        statusInPreparation: 'open',
      }),
    );
    expect(notifyCarOnboardingCreated).toHaveBeenCalledWith(createdOnboarding);
    expect(result.id).toBe(createdId);
  });

  it('applies admin car type flags when creating empty shell', async () => {
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: createdId, isPurchased: true, isNewCar: true }));

    await createCarOnboarding({ isPurchased: true, isNewCar: true }, mockAdmin);

    expect(dbCarOnboardingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        isPurchased: true,
        isNewCar: true,
        hasInsuranceContract: false,
        insurerStatus: 'todo',
        hasExistingRoadAssistancePlan: null,
        roadAssistancePlanStatus: 'todo',
      }),
    );
  });

  it('forces isNewCar false when creating existing car shell', async () => {
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: createdId }));

    await createCarOnboarding({ isPurchased: false, isNewCar: false }, mockAdmin);

    expect(dbCarOnboardingCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        isPurchased: false,
        isNewCar: false,
        hasInsuranceContract: true,
      }),
    );
  });

  it('throws when non-admin creates without simulation', async () => {
    await expect(createCarOnboarding({}, mockUser)).rejects.toThrow(CarOnboardingForbiddenError);
    expect(dbCarOnboardingCreate).not.toHaveBeenCalled();
    expect(notifyCarOnboardingCreated).not.toHaveBeenCalled();
  });

  it('refuses a regular user when the flag is off', async () => {
    vi.mocked(isFeatureFlagEnabled).mockResolvedValueOnce(false);

    await expect(createCarOnboarding({ simulation: { id: simulationId } }, mockUser)).rejects.toThrow(CarOnboardingForbiddenError);
    expect(readSimulation).not.toHaveBeenCalled();
    expect(dbCarOnboardingCreate).not.toHaveBeenCalled();
  });

  it('refuses a regular user when the simulation does not qualify', async () => {
    vi.mocked(isFeatureFlagEnabled).mockResolvedValueOnce(true);
    vi.mocked(readSimulation).mockResolvedValueOnce(simulation({ id: simulationId, resultCode: SimulationResultCode.NOT_OK }));

    await expect(createCarOnboarding({ simulation: { id: simulationId } }, mockUser)).rejects.toThrow(CarOnboardingForbiddenError);
    expect(dbCarOnboardingFindBySimulationId).not.toHaveBeenCalled();
    expect(dbCarOnboardingCreate).not.toHaveBeenCalled();
  });

  it('refuses a regular user when the simulation already has an onboarding', async () => {
    vi.mocked(isFeatureFlagEnabled).mockResolvedValueOnce(true);
    vi.mocked(readSimulation).mockResolvedValueOnce(simulation({ id: simulationId, resultCode: SimulationResultCode.CATEGORY_B }));
    vi.mocked(dbCarOnboardingFindBySimulationId).mockResolvedValueOnce([{ id: createdId, ownerId: 'someone-else' }]);

    await expect(createCarOnboarding({ simulation: { id: simulationId } }, mockUser)).rejects.toThrow(CarOnboardingSimulationTakenError);
    expect(dbCarOnboardingCreate).not.toHaveBeenCalled();
  });

  it('lets an admin start from any simulation without the public checks', async () => {
    const sim = simulation({ id: simulationId, resultCode: SimulationResultCode.MANUAL_REVIEW });
    vi.mocked(readSimulation).mockResolvedValueOnce(sim);
    vi.mocked(dbCarOnboardingCreate).mockImplementationOnce(async (draft) => carOnboarding({ ...draft, id: createdId }));
    vi.mocked(readCarOnboarding).mockResolvedValueOnce(carOnboarding({ id: createdId }));

    await createCarOnboarding({ simulation: { id: simulationId } }, mockAdmin);

    expect(isFeatureFlagEnabled).not.toHaveBeenCalled();
    expect(dbCarOnboardingFindBySimulationId).not.toHaveBeenCalled();
    expect(dbCarOnboardingCreate).toHaveBeenCalled();
  });
});
