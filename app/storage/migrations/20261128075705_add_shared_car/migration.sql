/*
  Warnings:

  - A unique constraint covering the columns `[pcId]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "pcId" TEXT;

-- CreateTable
CREATE TABLE "car" (
    "id" TEXT NOT NULL,
    "pcId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "onboardingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "car_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "car_pcId_key" ON "car"("pcId");

-- CreateIndex
CREATE UNIQUE INDEX "car_onboardingId_key" ON "car"("onboardingId");

-- CreateIndex
CREATE UNIQUE INDEX "user_pcId_key" ON "user"("pcId");

-- AddForeignKey
ALTER TABLE "car" ADD CONSTRAINT "car_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "car" ADD CONSTRAINT "car_onboardingId_fkey" FOREIGN KEY ("onboardingId") REFERENCES "CarOnboarding"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
