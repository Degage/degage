import { getTranslations } from 'next-intl/server';
import { searchDistricts } from '@/actions/district/search';
import { pageAll } from '@/actions/utils';
import { type DistrictFilter } from '@/domain/district.filter';
import { type District } from '@/domain/district.model';
import { type CsvColumn, buildCsvLinesFromColumns, encodeCsvDocument, formatExportValueByKey } from '@/domain/utils';
import { getRequestLocale } from '@/context/request-context';

export const exportDistricts = async (filter: DistrictFilter): Promise<District[]> => {
  return pageAll(searchDistricts, filter);
};

const buildDistrictExportColumns = async (locale: string): Promise<CsvColumn<District>[]> => {
  const t = await getTranslations('admin.districts');

  return [
    { label: t('columns.name'), format: (row) => formatExportValueByKey('name', row.name, locale) },
    { label: t('columns.hub'), format: (row) => formatExportValueByKey('hub', row.hub, locale) },
    { label: t('columns.antenna'), format: (row) => formatExportValueByKey('antenna', row.antenna, locale) },
    { label: t('columns.email'), format: (row) => formatExportValueByKey('email', row.email, locale) },
    { label: t('columns.description'), format: (row) => formatExportValueByKey('description', row.description, locale) },
    { label: t('columns.pcId'), format: (row) => formatExportValueByKey('pcId', row.pcId?.toString() ?? null, locale) },
    { label: t('columns.created'), format: (row) => formatExportValueByKey('createdAt', row.createdAt, locale) },
    { label: t('columns.updated'), format: (row) => formatExportValueByKey('updatedAt', row.updatedAt, locale) },
  ];
};

export const exportDistrictsCsv = async (filter: DistrictFilter): Promise<string> => {
  const records = await exportDistricts(filter);
  const locale = getRequestLocale();
  const columns = await buildDistrictExportColumns(locale);
  return encodeCsvDocument(buildCsvLinesFromColumns(records, columns));
};
