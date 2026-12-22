-- CreateTable
CREATE TABLE "District" (
    "id" TEXT NOT NULL,
    "pcId" INTEGER,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "email" TEXT,
    "hubId" TEXT,
    "antennaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "District_pcId_key" ON "District"("pcId");

-- CreateIndex
CREATE INDEX "District_hubId_idx" ON "District"("hubId");

-- CreateIndex
CREATE INDEX "District_antennaId_idx" ON "District"("antennaId");

-- AddForeignKey
ALTER TABLE "District" ADD CONSTRAINT "District_hubId_fkey" FOREIGN KEY ("hubId") REFERENCES "Hub"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "District" ADD CONSTRAINT "District_antennaId_fkey" FOREIGN KEY ("antennaId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
