import * as z from 'zod';

import { DefaultTake, MaxTake, SortOrder } from './utils';

export enum RoleSortColumns {
  NAME = 'name',
  CODE = 'code',
  UPDATED_AT = 'updatedAt',
}

export const roleFilterSchema = z
  .object({
    query: z.string().nullable().default(null),
    skip: z.coerce.number().int().min(0).default(0),
    take: z.coerce.number().int().min(0).max(MaxTake).default(DefaultTake),
    sortBy: z.enum(Object.values(RoleSortColumns) as [string, ...string[]]).default(RoleSortColumns.NAME),
    sortOrder: z.enum(Object.values(SortOrder) as [string, ...string[]]).default(SortOrder.ASC),
  })
  .strict();

export type RoleFilter = z.infer<typeof roleFilterSchema>;
