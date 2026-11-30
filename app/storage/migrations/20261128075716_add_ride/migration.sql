-- CreateEnum
CREATE TYPE "RideStatus" AS ENUM ('requested', 'confirmed', 'declined');

-- CreateTable
CREATE TABLE "ride" (
    "id" TEXT NOT NULL,
    "carId" TEXT NOT NULL,
    "borrowerId" TEXT,
    "status" "RideStatus" NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "reservationPcId" INTEGER,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ride_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ride_reservationPcId_key" ON "ride"("reservationPcId");

-- AddForeignKey
ALTER TABLE "ride" ADD CONSTRAINT "ride_carId_fkey" FOREIGN KEY ("carId") REFERENCES "car"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride" ADD CONSTRAINT "ride_borrowerId_fkey" FOREIGN KEY ("borrowerId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
