-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "CabinClass" AS ENUM ('ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST');

-- CreateEnum
CREATE TYPE "MaxStops" AS ENUM ('NONSTOP', 'UP_TO_ONE', 'ANY');

-- CreateEnum
CREATE TYPE "DepartureTimePreference" AS ENUM ('ANY', 'MORNING', 'AFTERNOON', 'EVENING');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('NEW_LOW', 'DOLLAR_DROP', 'PERCENT_DROP');

-- CreateEnum
CREATE TYPE "AlertChannel" AS ENUM ('EMAIL', 'LOG');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('SENT', 'LOGGED', 'SKIPPED', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightWatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "earliestDepartureDate" DATE NOT NULL,
    "latestReturnDate" DATE NOT NULL,
    "blockedDatesJson" JSONB NOT NULL DEFAULT '[]',
    "minTripDays" INTEGER NOT NULL,
    "maxTripDays" INTEGER NOT NULL,
    "travelers" INTEGER NOT NULL DEFAULT 1,
    "cabinClass" "CabinClass" NOT NULL DEFAULT 'ECONOMY',
    "maxStops" "MaxStops" NOT NULL DEFAULT 'ANY',
    "maxBudgetCents" INTEGER,
    "departureTimePreference" "DepartureTimePreference" NOT NULL DEFAULT 'ANY',
    "preferredAirlinesJson" JSONB NOT NULL DEFAULT '[]',
    "checkedBagRequired" BOOLEAN NOT NULL DEFAULT false,
    "alertType" "AlertType" NOT NULL DEFAULT 'NEW_LOW',
    "alertDollarThresholdCents" INTEGER,
    "alertPercentThreshold" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "historicalLowestPriceCents" INTEGER,
    "currentBestPriceCents" INTEGER,
    "lastCheckedAt" TIMESTAMP(3),
    "lastAlertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlightWatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DatePair" (
    "id" TEXT NOT NULL,
    "flightWatchId" TEXT NOT NULL,
    "departureDate" DATE NOT NULL,
    "returnDate" DATE NOT NULL,
    "tripLengthDays" INTEGER NOT NULL,
    "isValid" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DatePair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlightOffer" (
    "id" TEXT NOT NULL,
    "flightWatchId" TEXT NOT NULL,
    "datePairId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerOfferId" TEXT NOT NULL,
    "totalPriceCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "airline" TEXT NOT NULL,
    "flightNumber" TEXT,
    "cabinClass" "CabinClass" NOT NULL,
    "outboundDepartureTime" TIMESTAMP(3),
    "outboundArrivalTime" TIMESTAMP(3),
    "returnDepartureTime" TIMESTAMP(3),
    "returnArrivalTime" TIMESTAMP(3),
    "outboundDurationMinutes" INTEGER,
    "returnDurationMinutes" INTEGER,
    "numberOfStops" INTEGER NOT NULL,
    "layoverMinutes" INTEGER,
    "hasCheckedBag" BOOLEAN,
    "rawOfferJson" JSONB,
    "observedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlightOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyPriceSnapshot" (
    "id" TEXT NOT NULL,
    "flightWatchId" TEXT NOT NULL,
    "bestOfferId" TEXT,
    "bestPriceCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "bestDepartureDate" DATE,
    "bestReturnDate" DATE,
    "isNewHistoricalLow" BOOLEAN NOT NULL DEFAULT false,
    "priceChangeFromPreviousSnapshotCents" INTEGER,
    "priceChangePercentFromPreviousSnapshot" DOUBLE PRECISION,
    "checkedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyPriceSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "flightWatchId" TEXT NOT NULL,
    "dailyPriceSnapshotId" TEXT NOT NULL,
    "type" "AlertType" NOT NULL,
    "channel" "AlertChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "status" "AlertStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "FlightWatch_userId_idx" ON "FlightWatch"("userId");

-- CreateIndex
CREATE INDEX "FlightWatch_isActive_idx" ON "FlightWatch"("isActive");

-- CreateIndex
CREATE INDEX "DatePair_flightWatchId_idx" ON "DatePair"("flightWatchId");

-- CreateIndex
CREATE UNIQUE INDEX "DatePair_flightWatchId_departureDate_returnDate_key" ON "DatePair"("flightWatchId", "departureDate", "returnDate");

-- CreateIndex
CREATE INDEX "FlightOffer_flightWatchId_observedAt_idx" ON "FlightOffer"("flightWatchId", "observedAt");

-- CreateIndex
CREATE INDEX "FlightOffer_datePairId_idx" ON "FlightOffer"("datePairId");

-- CreateIndex
CREATE INDEX "DailyPriceSnapshot_flightWatchId_checkedAt_idx" ON "DailyPriceSnapshot"("flightWatchId", "checkedAt");

-- CreateIndex
CREATE INDEX "Alert_flightWatchId_createdAt_idx" ON "Alert"("flightWatchId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_dailyPriceSnapshotId_type_channel_key" ON "Alert"("dailyPriceSnapshotId", "type", "channel");

-- AddForeignKey
ALTER TABLE "FlightWatch" ADD CONSTRAINT "FlightWatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DatePair" ADD CONSTRAINT "DatePair_flightWatchId_fkey" FOREIGN KEY ("flightWatchId") REFERENCES "FlightWatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlightOffer" ADD CONSTRAINT "FlightOffer_flightWatchId_fkey" FOREIGN KEY ("flightWatchId") REFERENCES "FlightWatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlightOffer" ADD CONSTRAINT "FlightOffer_datePairId_fkey" FOREIGN KEY ("datePairId") REFERENCES "DatePair"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyPriceSnapshot" ADD CONSTRAINT "DailyPriceSnapshot_flightWatchId_fkey" FOREIGN KEY ("flightWatchId") REFERENCES "FlightWatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyPriceSnapshot" ADD CONSTRAINT "DailyPriceSnapshot_bestOfferId_fkey" FOREIGN KEY ("bestOfferId") REFERENCES "FlightOffer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_flightWatchId_fkey" FOREIGN KEY ("flightWatchId") REFERENCES "FlightWatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_dailyPriceSnapshotId_fkey" FOREIGN KEY ("dailyPriceSnapshotId") REFERENCES "DailyPriceSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
