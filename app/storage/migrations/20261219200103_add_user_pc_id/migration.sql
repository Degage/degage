/*
  Warnings:

  - A unique constraint covering the columns `[pcId]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "pcId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "user_pcId_key" ON "user"("pcId");
