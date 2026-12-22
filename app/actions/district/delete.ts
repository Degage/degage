import { dbDistrictDelete } from '@/storage/district/district.delete';

export const deleteDistrict = async (id: string): Promise<void> => {
  await dbDistrictDelete(id);
};
