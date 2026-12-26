-- Backfill: midnight in Belgium was stored as 22:00 or 23:00 UTC on the day before. The cast to DATE below
-- drops the time, so move every value to its day in Belgium first. Midnight UTC already is the right day.
UPDATE "Contract" SET
  "startDate" = date_trunc('day', "startDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels'),
  "endDate" = date_trunc('day', "endDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels');

-- AlterTable
ALTER TABLE "Contract" ALTER COLUMN "startDate" SET DATA TYPE DATE,
ALTER COLUMN "endDate" SET DATA TYPE DATE;
