---
name: domain-models
description: >-
  Domain model conventions for app/domain/: Zod entity schemas, filter schemas
  for search/pagination, and IdName relations instead of flat IDs. Use when
  creating or editing any file under app/domain/, adding a new entity, or
  changing how an entity references another (brand, fuel type, region, etc.).
---

# Domain Models

Domain models in `app/domain/` are shared between backend and frontend.

Reuse the existing model when the data has the same identity and lifecycle. Rescheduling an infosession updates the same session. An enrollment
has its own identity and attendance status.

Prefer the shared domain model for ordinary API reads and writes. Keep form-specific state in the UI. Use a separate request or response
schema when an operation needs different data. For example, signing up for an infosession during onboarding requires only the session ID.

Validate inputs at the boundary that accepts them. Define writable states directly when reads can also expose read-only states. Reuse shared
fields and validation when the rules match, and infer types from schemas when callers need them.

## Structure

Each entity needs:

- `{entity}.model.ts` — Zod schema + TypeScript type
- `{entity}.filter.ts` — Search/pagination filter schema

## Model Pattern

```typescript
import * as z from 'zod';

export const exampleSchema = z.object({
  id: z.uuid().nullable(),
  name: z.string().min(1).max(100),
  createdAt: z.date().nullable().default(null),
  updatedAt: z.date().nullable().default(null),
});

export type Example = z.infer<typeof exampleSchema>;
```

## Filter Pattern

```typescript
import z from 'zod';
import { DefaultTake, MaxTake, SortOrder } from './utils';

export enum ExampleSortColumns {
  NAME = 'name',
  CREATED_AT = 'createdAt',
  UPDATED_AT = 'updatedAt',
}

export const exampleFilterSchema = z
  .object({
    query: z.string().nullable().default(null),
    skip: z.coerce.number().int().min(0).default(0),
    take: z.coerce.number().int().min(0).max(MaxTake).default(DefaultTake),
    sortBy: z.enum(Object.values(ExampleSortColumns)).default(ExampleSortColumns.UPDATED_AT),
    sortOrder: z.enum(SortOrder).default(SortOrder.DESC),
  })
  .strict();

export type ExampleFilter = z.infer<typeof exampleFilterSchema>;
```

## Dates: a day is not a moment

- A **moment** (`createdAt`, `scheduledAt`, `cancelledAt`) is a `z.date()` / `z.coerce.date()` and a Prisma `DateTime`.
- A **day** someone reads off a calendar or a document (a start date, an end date, a first registration) is a `calendarDateSchema` from
  `@/domain/calendar-date` and a Prisma `DateTime @db.Date`. It is a `YYYY-MM-DD` string everywhere outside storage. Mappers convert it
  with `calendarDateToDb` and `dbDateToCalendarDate`.

A day stored as a moment moves: midnight in Belgium is still the day before on the UTC server.

## Relations: use IdName objects, not flat IDs

There is a single **entity schema** per entity. When that entity references others (brand, fuel type, car type, province, etc.), define those relations as **idName objects** (`{ id, name? }`) on the entity schema so the API can return display-ready data without extra lookups.

- Import and use **`idNameSchema`** from `@/domain/id-name.model.ts` for any relation the UI should show by name.
- On the entity schema, use nested idName: e.g. `brand: idNameSchema`, `fuelType: idNameSchema`, or `brand: idNameSchema.optional()` if the relation is optional.
- **Do not** model relations as flat IDs only (`brandId: z.uuid()` with no `brand`). The entity schema should have the idName relation; storage fills it when loading (e.g. `dbXToDomainWithRelations` with request locale for translated names).
- **Storage**: When loading entities for list/detail, include relations in the Prisma query and map them to idName in the mapper. Do not return entities with only relation IDs and no names.

**Examples:** `CarType` has `brand: idNameSchema`, `fuelType: idNameSchema`. `Simulation` has `town`/`brand`/`fuelType` as `idNameSchema` and `carType` as `idNameSchema.nullable()`. `Town` has `province: idNameSchema`, `hub: idNameSchema`.

### Do not duplicate the same relation as both `*Id` and IdName

Modeling `fuelTypeId: z.uuid()` and `fuelType: idNameSchema` on the same domain object duplicates the foreign key and can drift. **Use only the IdName field**; the id lives on `fuelType.id`. The database and Prisma layer still use `fuelTypeId` columns—mappers translate `domain.fuelType.id` ↔ `db.fuelTypeId` on read and write. For an optional relation, use `idNameSchema.nullable()` (or optional/nullable as appropriate), not a parallel `optionalId` field.

Wrong:

```typescript
z.object({
  fuelTypeId: z.uuid(),
  fuelType: idNameSchema.optional(),
});
```

Right:

```typescript
z.object({
  fuelType: idNameSchema,
});
```

## Key Points

- Use `z.uuid().nullable()` for IDs (null before creation)
- Use `.strict()` on filter schemas to reject unknown params
- Export both the schema and inferred type
- For relations: use `idNameSchema` (id + optional name) on API-returned entity models, not flat `relationId` only
