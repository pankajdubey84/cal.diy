-- CreateEnum
CREATE TYPE "public"."BookingActivityCategory" AS ENUM ('lifecycle', 'attendee', 'reminder', 'integration');

-- CreateEnum
CREATE TYPE "public"."BookingActivityStatus" AS ENUM ('success', 'failed', 'pending');

-- CreateTable
CREATE TABLE "public"."BookingActivity" (
    "id" UUID NOT NULL,
    "bookingUid" TEXT NOT NULL,
    "category" "public"."BookingActivityCategory" NOT NULL,
    "eventType" TEXT NOT NULL,
    "status" "public"."BookingActivityStatus" NOT NULL DEFAULT 'success',
    "timestamp" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorType" TEXT,
    "actorName" TEXT,
    "actorEmail" TEXT,
    "source" TEXT,
    "titleKey" TEXT NOT NULL,
    "titleParams" JSONB,
    "details" JSONB,

    CONSTRAINT "BookingActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookingActivity_bookingUid_idx" ON "public"."BookingActivity"("bookingUid");

-- CreateIndex
CREATE INDEX "BookingActivity_bookingUid_timestamp_idx" ON "public"."BookingActivity"("bookingUid", "timestamp");
