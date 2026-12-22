import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/storage/district/district.update', () => ({
  dbDistrictUpdate: vi.fn(),
}));

import { updateDistrict } from '@/actions/district/update';
import { dbDistrictUpdate } from '@/storage/district/district.update';
import { district } from '../../builders/district.builder';

describe('updateDistrict', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('validates and updates the district', async () => {
    const input = district({ name: 'Gent - Ledeberg' });
    vi.mocked(dbDistrictUpdate).mockResolvedValueOnce(input);

    await updateDistrict(input);

    expect(dbDistrictUpdate).toHaveBeenCalledWith(expect.objectContaining({ id: input.id, name: 'Gent - Ledeberg' }));
  });

  it('requires an id', async () => {
    await expect(updateDistrict(district({ id: null }))).rejects.toThrow();
    expect(dbDistrictUpdate).not.toHaveBeenCalled();
  });
});
