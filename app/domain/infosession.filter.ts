import * as z from 'zod';

import { InfosessionStatus, InfosessionType } from '@/domain/infosession.model';
import { DefaultTake, MaxTake, SortOrder } from './utils';

export enum InfosessionWhen {
  UPCOMING = 'upcoming',
  PAST = 'past',
}

export enum InfosessionSortColumns {
  SCHEDULED_AT = 'scheduledAt',
  TYPE = 'type',
  CREATED_AT = 'createdAt',
}

const booleanParam = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true')
  .nullable()
  .default(null);

export const infosessionFilterSchema = z
  .object({
    query: z.string().nullable().default(null),
    when: z.enum(InfosessionWhen).nullable().default(null),
    type: z.enum(InfosessionType).nullable().default(null),
    status: z.enum(InfosessionStatus).nullable().default(null),
    districtId: z.uuid().nullable().default(null),
    hostId: z.string().min(1).nullable().default(null),
    needsAttendance: booleanParam,
    skip: z.coerce.number().int().min(0).default(0),
    take: z.coerce.number().int().min(0).max(MaxTake).default(DefaultTake),
    sortBy: z.enum(InfosessionSortColumns).default(InfosessionSortColumns.SCHEDULED_AT),
    sortOrder: z.enum(SortOrder).nullable().default(null),
  })
  .strict();

export type InfosessionFilter = z.infer<typeof infosessionFilterSchema>;

// Upcoming lists read soonest first, past lists read most recent first.
export const resolveInfosessionSortOrder = (filter: Pick<InfosessionFilter, 'sortOrder' | 'when'>): SortOrder => {
  if (filter.sortOrder) return filter.sortOrder;
  return filter.when === InfosessionWhen.PAST ? SortOrder.DESC : SortOrder.ASC;
};
