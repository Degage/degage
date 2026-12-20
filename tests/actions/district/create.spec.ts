import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/district/district.create', () => ({
  dbDistrictCreate: vi.fn(),
}));

import { createDistrict } from '@/actions/district/create';
import { dbDistrictCreate } from '@/storage/district/district.create';
import { district } from '../../builders/district.builder';

describe('createDistrict', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('validates and stores the district', async () => {
    const input = district({ id: null, name: 'Gent - Wondelgem' });
    vi.mocked(dbDistrictCreate).mockResolvedValueOnce({ ...input, id: '550e8400-e29b-41d4-a716-446655440000' });

    const result = await createDistrict(input);

    expect(dbDistrictCreate).toHaveBeenCalledWith(expect.objectContaining({ name: 'Gent - Wondelgem' }));
    expect(result.id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('rejects an invalid district without storing it', async () => {
    await expect(createDistrict(district({ id: null, email: 'nope' }))).rejects.toThrow();
    expect(dbDistrictCreate).not.toHaveBeenCalled();
  });
});
