import { getTranslations } from 'next-intl/server';

import { type InfosessionActor } from '@/actions/infosession/actor';
import { InfosessionForbiddenError } from '@/actions/infosession/infosession.errors';
import { searchInfosessionsForActor } from '@/actions/infosession/manage';
import { pageAll } from '@/actions/utils';
import { getRequestLocale } from '@/context/request-context';
import { type InfosessionFilter } from '@/domain/infosession.filter';
import { type Infosession, formatInfosessionAddress } from '@/domain/infosession.model';
import { formatInfosessionDateTime } from '@/domain/infosession-time';
import { type CsvColumn, buildCsvLinesFromColumns, encodeCsvDocument, formatExportValueByKey } from '@/domain/utils';

export const exportInfosessions = async (actor: InfosessionActor, filter: InfosessionFilter): Promise<Infosession[]> => {
  if (!actor.isAdmin) throw new InfosessionForbiddenError();
  return pageAll((paged: InfosessionFilter) => searchInfosessionsForActor(actor, paged), filter);
};

const buildColumns = async (locale: string): Promise<CsvColumn<Infosession>[]> => {
  const t = await getTranslations('infosessions');
  return [
    { label: t('fields.scheduledAt'), format: (row) => formatInfosessionDateTime(row.scheduledAt, locale) },
    { label: t('fields.type'), format: (row) => row.typeDescription ?? t(`types.${row.type}`) },
    { label: t('fields.status'), format: (row) => t(`statuses.${row.status}`) },
    { label: t('fields.district'), format: (row) => formatExportValueByKey('district', row.district, locale) },
    { label: t('fields.host'), format: (row) => formatExportValueByKey('host', row.host, locale) },
    { label: t('fields.registrations'), format: (row) => String(row.enrolledCount) },
    { label: t('fields.maxParticipants'), format: (row) => (row.maxParticipants == null ? '' : String(row.maxParticipants)) },
    { label: t('fields.place'), format: (row) => (row.isOnline ? t('online') : (formatInfosessionAddress(row) ?? '')) },
    { label: t('fields.legacyId'), format: (row) => (row.pcId == null ? '' : String(row.pcId)) },
  ];
};

export const exportInfosessionsCsv = async (actor: InfosessionActor, filter: InfosessionFilter): Promise<string> => {
  const records = await exportInfosessions(actor, filter);
  const locale = getRequestLocale();
  return encodeCsvDocument(buildCsvLinesFromColumns(records, await buildColumns(locale)));
};
