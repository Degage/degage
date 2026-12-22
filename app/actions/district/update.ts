import * as z from 'zod';
import { District, districtSchema } from '@/domain/district.model';
import { dbDistrictUpdate } from '@/storage/district/district.update';

export const updateDistrict = async (district: District): Promise<District> => {
  const validated = districtSchema.parse(district);
  z.uuid().parse(validated.id);
  return dbDistrictUpdate(validated);
};
