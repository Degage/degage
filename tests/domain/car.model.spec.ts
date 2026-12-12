import { describe, expect, it } from 'vitest';

import { carSchema } from '@/domain/car.model';
import { car } from '../builders/car.builder';

describe('carSchema', () => {
  it('accepts a car without an owner', () => {
    const result = carSchema.safeParse(car({ ownerUserId: null, onboardingId: null }));
    expect(result.success).toBe(true);
  });

  it('fails when the name is empty', () => {
    const result = carSchema.safeParse(car({ name: '' }));
    expect(result.success).toBe(false);
  });

  it('fails when the Play car id is not positive', () => {
    const result = carSchema.safeParse(car({ pcId: 0 }));
    expect(result.success).toBe(false);
  });
});
