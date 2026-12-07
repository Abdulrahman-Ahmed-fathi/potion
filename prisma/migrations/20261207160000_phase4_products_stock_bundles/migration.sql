-- Phase 4: Products (alt text, low-stock threshold, bundle schedule window) and StockEvent history
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "imageAlt" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "imageAltAr" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "lowStockThreshold" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP(3);
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "endsAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "StockEvent" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "variantId" TEXT,
  "delta" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "orderId" TEXT,
  "actorEmail" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "StockEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "StockEvent_productId_createdAt_idx" ON "StockEvent"("productId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockEvent_variantId_createdAt_idx" ON "StockEvent"("variantId", "createdAt");
CREATE INDEX IF NOT EXISTS "StockEvent_createdAt_idx" ON "StockEvent"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StockEvent_productId_fkey'
  ) THEN
    ALTER TABLE "StockEvent"
      ADD CONSTRAINT "StockEvent_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'StockEvent_variantId_fkey'
  ) THEN
    ALTER TABLE "StockEvent"
      ADD CONSTRAINT "StockEvent_variantId_fkey"
      FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "StockEvent" ENABLE ROW LEVEL SECURITY;
