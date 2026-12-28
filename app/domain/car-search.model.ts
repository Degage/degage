import * as z from 'zod';

const periodPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export const DEFAULT_CAR_SEARCH_LIMIT = 10;

export const carSearchPeriodSchema = z
  .object({
    from: z.string().regex(periodPattern),
    until: z.string().regex(periodPattern),
    limit: z.number().int().min(1).max(50).default(DEFAULT_CAR_SEARCH_LIMIT),
  })
  .strict()
  .refine((period) => period.until > period.from, { path: ['until'] });

export type CarSearchPeriod = z.input<typeof carSearchPeriodSchema>;

export const carPcIdSchema = z.coerce.number().int().positive();

export const carSearchResultSchema = z
  .object({
    pcId: z.number().int().positive(),
    name: z.string().min(1),
    distanceKm: z.number().nonnegative(),
    isAvailable: z.boolean().nullable().default(true),
    isFavourite: z.boolean().default(false),
    brandModel: z.string().min(1).nullable().default(null),
    category: z.string().min(1).nullable().default(null),
    vehicleKind: z.string().min(1).nullable().default(null),
    seats: z.number().int().positive().nullable().default(null),
    doors: z.number().int().positive().nullable().default(null),
    year: z.number().int().nullable().default(null),
    fuel: z.string().min(1).nullable().default(null),
    features: z.array(z.string().min(1)).default([]),
  })
  .strict();

export type CarSearchResult = z.infer<typeof carSearchResultSchema>;

export const toPlayPeriod = (value: string): string => value.replace('T', ' ');
