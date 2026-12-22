import { DistrictFilter } from '@/domain/district.filter';
import { District } from '@/domain/district.model';
import { Page } from '@/domain/page.model';
import { dbDistrictSearch } from '@/storage/district/district.search';

export const searchDistricts = async (filter: DistrictFilter): Promise<Page<District>> => {
  return dbDistrictSearch(filter);
};
