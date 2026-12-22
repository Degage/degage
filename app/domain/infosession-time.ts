import { tz } from '@date-fns/tz';
import { format, isValid, parse } from 'date-fns';

import { INFOSESSION_TIME_ZONE } from '@/domain/infosession.model';

const brussels = tz(INFOSESSION_TIME_ZONE);

const LOCAL_INPUT_FORMAT = "yyyy-MM-dd'T'HH:mm";

// Hosts enter the Brussels civil time in a datetime-local field, whatever the browser's own zone is.
export const infosessionLocalInputToDate = (value: string): Date | null => {
  const parsed = parse(value.trim(), LOCAL_INPUT_FORMAT, new Date(), { in: brussels });
  return isValid(parsed) ? new Date(parsed.getTime()) : null;
};

export const infosessionDateToLocalInput = (value: Date | string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return format(date, LOCAL_INPUT_FORMAT, { in: brussels });
};

const intlLocale = (locale: string): string => {
  if (locale === 'nl') return 'nl-BE';
  if (locale === 'fr') return 'fr-BE';
  return 'en-GB';
};

export const formatInfosessionDateTime = (value: Date | string, locale: string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: INFOSESSION_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const formatInfosessionLongDateTime = (value: Date | string, locale: string): string => {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: INFOSESSION_TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};
