// The car-sharing page shows the Degapp civil clock (`PLAY_TIME_ZONE`). `@date-fns/tz` converts
// the period and the week columns. This file only pins that zone and the formats the grid shows.

import { tz } from '@date-fns/tz';
import { format, isValid, parse } from 'date-fns';
import { enGB } from 'date-fns/locale';

import { PLAY_TIME_ZONE } from '@/domain/play-connector.model';

const degapp = tz(PLAY_TIME_ZONE);

const instant = (value: Date): Date | null => (isValid(value) ? new Date(value.getTime()) : null);

export const degappDateTime = (value: string): Date | null =>
  instant(parse(value.trim().replace('T', ' '), 'yyyy-MM-dd HH:mm', new Date(), { in: degapp }));

export const formatDegappTime = (value: Date): string => format(value, 'HH:mm', { in: degapp, locale: enGB });

export const formatDegappDay = (value: Date): string => format(value, 'EEE d MMM', { in: degapp, locale: enGB });

export const degappWeekdayShort = (value: Date): string => format(value, 'EEE', { in: degapp, locale: enGB });
