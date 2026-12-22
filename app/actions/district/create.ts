import { District, districtSchema } from '@/domain/district.model';
import { dbDistrictCreate } from '@/storage/district/district.create';

export const createDistrict = async (district: District): Promise<District> => {
  const validated = districtSchema.parse(district);
  return dbDistrictCreate(validated);
};
