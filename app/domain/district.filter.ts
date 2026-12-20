import * as z from 'zod';
import { DefaultTake, MaxTake, SortOrder } from './utils';

export enum DistrictSortColumns {
  NAME = 'name',
  PC_ID = 'pcId',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
}

export const districtFilterSchema = z
  .object({
    query: z.string().nullable().default(null),
    hubId: z.uuid().nullable().default(null),
    antennaId: z.string().min(1).nullable().default(null),
    skip: z.coerce.number().int().min(0).default(0),
    take: z.coerce.number().int().min(0).max(MaxTake).default(DefaultTake),
    sortBy: z.enum(Object.values(DistrictSortColumns) as [string, ...string[]]).default(DistrictSortColumns.NAME),
    sortOrder: z.enum(Object.values(SortOrder) as [string, ...string[]]).default(SortOrder.ASC),
  })
  .strict();

export type DistrictFilter = z.infer<typeof districtFilterSchema>;
