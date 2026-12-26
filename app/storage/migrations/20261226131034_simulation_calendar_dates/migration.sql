-- Backfill: midnight in Belgium was stored as 22:00 or 23:00 UTC on the day before. The cast to DATE below
-- drops the time, so move every value to its day in Belgium first. Midnight UTC already is the right day.
UPDATE "Simulation" SET
  "firstRegisteredAt" = date_trunc('day', "firstRegisteredAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels');

-- AlterTable
ALTER TABLE "Simulation" ALTER COLUMN "firstRegisteredAt" SET DATA TYPE DATE;
