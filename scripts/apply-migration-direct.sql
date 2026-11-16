-- Idempotent application of orders_foundation migration
-- Safe to run multiple times

-- CreateEnum (idempotent)
DO $$ BEGIN
  CREATE TYPE "OrderEventType" AS ENUM ('STATUS_CHANGE', 'NOTE', 'CONTACT', 'CONFIRMATION', 'FEE_CHANGE', 'PAYMENT', 'EMAIL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COLLECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "ConfirmationStatus" AS ENUM ('NOT_CONTACTED', 'NO_ANSWER', 'CONFIRMED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable: add new columns (idempotent)
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentCollectedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "paymentCollectedAmount" DOUBLE PRECISION;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "confirmationStatus" "ConfirmationStatus" NOT NULL DEFAULT 'NOT_CONTACTED';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "confirmedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "adminNote" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "lastEmailStatus" TEXT;

-- CreateTable: OrderEvent (idempotent)
CREATE TABLE IF NOT EXISTS "OrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "type" "OrderEventType" NOT NULL,
    "message" TEXT NOT NULL,
    "meta" TEXT,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "OrderEvent_orderId_createdAt_idx" ON "OrderEvent"("orderId", "createdAt");

-- AddForeignKey (idempotent)
DO $$ BEGIN
  ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Backfill: delivered orders get paymentStatus = COLLECTED
UPDATE "Order" SET "paymentStatus" = 'COLLECTED' WHERE "status" = 'DELIVERED' AND "paymentStatus" = 'PENDING';

-- Backfill: confirmed/processing/shipped/delivered orders get confirmationStatus = CONFIRMED
UPDATE "Order" SET "confirmationStatus" = 'CONFIRMED'
  WHERE "status" IN ('CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED')
  AND "confirmationStatus" = 'NOT_CONTACTED';
