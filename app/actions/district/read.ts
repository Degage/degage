import { District } from '@/domain/district.model';
import { dbDistrictRead } from '@/storage/district/district.read';

export const readDistrict = async (id: string): Promise<District> => {
  return dbDistrictRead(id);
};
