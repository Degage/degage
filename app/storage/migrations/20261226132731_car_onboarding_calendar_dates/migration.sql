-- Backfill: midnight in Belgium was stored as 22:00 or 23:00 UTC on the day before. The cast to DATE below
-- drops the time, so move every value to its day in Belgium first. Midnight UTC already is the right day.
UPDATE "CarOnboarding" SET
  "firstRegisteredAt" = date_trunc('day', "firstRegisteredAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels'),
  "insurerContractStartedAt" = date_trunc('day', "insurerContractStartedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels'),
  "existingRoadAssistancePlanEndDate" = date_trunc('day', "existingRoadAssistancePlanEndDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels'),
  "shareStartDate" = date_trunc('day', "shareStartDate" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Brussels');

-- AlterTable
ALTER TABLE "CarOnboarding" ALTER COLUMN "firstRegisteredAt" SET DATA TYPE DATE,
ALTER COLUMN "insurerContractStartedAt" SET DATA TYPE DATE,
ALTER COLUMN "existingRoadAssistancePlanEndDate" SET DATA TYPE DATE,
ALTER COLUMN "shareStartDate" SET DATA TYPE DATE;
