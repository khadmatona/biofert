-- CreateTable
CREATE TABLE "PendingLandingOrder" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "clientIp" TEXT,
    "userAgent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "orderId" TEXT,
    "shopifyOrderName" TEXT,
    "verifiedFrom" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "PendingLandingOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PendingLandingOrder_idempotencyKey_key" ON "PendingLandingOrder"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "PendingLandingOrder_code_key" ON "PendingLandingOrder"("code");

-- CreateIndex
CREATE INDEX "PendingLandingOrder_phone_createdAt_idx" ON "PendingLandingOrder"("phone", "createdAt");

-- CreateIndex
CREATE INDEX "PendingLandingOrder_clientIp_createdAt_idx" ON "PendingLandingOrder"("clientIp", "createdAt");
