-- CreateEnum
CREATE TYPE "OrderEventType" AS ENUM ('STATUS_CHANGE', 'NOTE', 'CONTACT', 'CONFIRMATION', 'FEE_CHANGE', 'PAYMENT', 'EMAIL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'COLLECTED');

-- CreateEnum
CREATE TYPE "ConfirmationStatus" AS ENUM ('NOT_CONTACTED', 'NO_ANSWER', 'CONFIRMED');

-- AlterTable: add new columns to Order
ALTER TABLE "Order" ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Order" ADD COLUMN "paymentCollectedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "paymentCollectedAmount" DOUBLE PRECISION;
ALTER TABLE "Order" ADD COLUMN "confirmationStatus" "ConfirmationStatus" NOT NULL DEFAULT 'NOT_CONTACTED';
ALTER TABLE "Order" ADD COLUMN "confirmedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "adminNote" TEXT;
ALTER TABLE "Order" ADD COLUMN "lastEmailStatus" TEXT;

-- CreateTable: OrderEvent
CREATE TABLE "OrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "type" "OrderEventType" NOT NULL,
    "message" TEXT NOT NULL,
    "meta" TEXT,
    "actorEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderEvent_orderId_createdAt_idx" ON "OrderEvent"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: delivered orders get paymentStatus = COLLECTED
UPDATE "Order" SET "paymentStatus" = 'COLLECTED' WHERE "status" = 'DELIVERED';

-- Backfill: confirmed/processing/shipped/delivered orders get confirmationStatus = CONFIRMED
UPDATE "Order" SET "confirmationStatus" = 'CONFIRMED' WHERE "status" IN ('CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED');
