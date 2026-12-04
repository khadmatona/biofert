-- AlterTable
ALTER TABLE "Order" ADD COLUMN "clientIp" TEXT,
ADD COLUMN "userAgent" TEXT;

-- CreateIndex
CREATE INDEX "Order_customerPhone_createdAt_idx" ON "Order"("customerPhone", "createdAt");

-- CreateIndex
CREATE INDEX "Order_clientIp_createdAt_idx" ON "Order"("clientIp", "createdAt");
