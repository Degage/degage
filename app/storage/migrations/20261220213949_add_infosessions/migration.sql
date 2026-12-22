-- CreateEnum
CREATE TYPE "InfosessionType" AS ENUM ('borrower', 'owner', 'bicycle', 'other');

-- CreateEnum
CREATE TYPE "InfosessionStatus" AS ENUM ('scheduled', 'cancelled', 'completed');

-- CreateEnum
CREATE TYPE "InfosessionEnrollmentStatus" AS ENUM ('enrolled', 'cancelled', 'present', 'absent');

-- CreateEnum
CREATE TYPE "InfosessionEnrollmentSource" AS ENUM ('self', 'host', 'admin', 'import');

-- AlterTable
ALTER TABLE "CarOnboarding" ADD COLUMN     "infoSessionEnrollmentId" TEXT;

-- CreateTable
CREATE TABLE "Infosession" (
    "id" TEXT NOT NULL,
    "pcId" INTEGER,
    "type" "InfosessionType" NOT NULL,
    "typeDescription" TEXT,
    "status" "InfosessionStatus" NOT NULL DEFAULT 'scheduled',
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 90,
    "maxParticipants" INTEGER,
    "comments" TEXT,
    "hostId" TEXT,
    "districtId" TEXT,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "meetingUrl" TEXT,
    "street" TEXT,
    "houseNumber" TEXT,
    "postalCode" TEXT,
    "city" TEXT,
    "countryCode" TEXT DEFAULT 'BE',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "attendanceCompletedAt" TIMESTAMP(3),
    "attendanceCompletedById" TEXT,
    "reminderSentAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Infosession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InfosessionEnrollment" (
    "id" TEXT NOT NULL,
    "infosessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "InfosessionEnrollmentStatus" NOT NULL DEFAULT 'enrolled',
    "source" "InfosessionEnrollmentSource" NOT NULL DEFAULT 'self',
    "staffNote" TEXT,
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" TIMESTAMP(3),
    "attendanceMarkedAt" TIMESTAMP(3),
    "attendanceMarkedById" TEXT,
    "confirmationSentAt" TIMESTAMP(3),
    "reminderSentAt" TIMESTAMP(3),
    "followUpSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InfosessionEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Infosession_pcId_key" ON "Infosession"("pcId");

-- CreateIndex
CREATE INDEX "Infosession_status_scheduledAt_idx" ON "Infosession"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "Infosession_hostId_scheduledAt_idx" ON "Infosession"("hostId", "scheduledAt");

-- CreateIndex
CREATE INDEX "Infosession_districtId_scheduledAt_idx" ON "Infosession"("districtId", "scheduledAt");

-- CreateIndex
CREATE INDEX "InfosessionEnrollment_userId_status_idx" ON "InfosessionEnrollment"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InfosessionEnrollment_infosessionId_userId_key" ON "InfosessionEnrollment"("infosessionId", "userId");

-- AddForeignKey
ALTER TABLE "CarOnboarding" ADD CONSTRAINT "CarOnboarding_infoSessionEnrollmentId_fkey" FOREIGN KEY ("infoSessionEnrollmentId") REFERENCES "InfosessionEnrollment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Infosession" ADD CONSTRAINT "Infosession_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Infosession" ADD CONSTRAINT "Infosession_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Infosession" ADD CONSTRAINT "Infosession_attendanceCompletedById_fkey" FOREIGN KEY ("attendanceCompletedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Infosession" ADD CONSTRAINT "Infosession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InfosessionEnrollment" ADD CONSTRAINT "InfosessionEnrollment_infosessionId_fkey" FOREIGN KEY ("infosessionId") REFERENCES "Infosession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InfosessionEnrollment" ADD CONSTRAINT "InfosessionEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InfosessionEnrollment" ADD CONSTRAINT "InfosessionEnrollment_attendanceMarkedById_fkey" FOREIGN KEY ("attendanceMarkedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
