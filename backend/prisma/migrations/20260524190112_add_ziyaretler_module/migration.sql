-- CreateEnum
CREATE TYPE "ZiyaretHedef" AS ENUM ('ON_BASVURU', 'IHTIYAC_SAHIBI');

-- CreateEnum
CREATE TYPE "ZiyaretDurum" AS ENUM ('PLANLANAN', 'TAMAMLANAN', 'IPTAL');

-- CreateEnum
CREATE TYPE "ZiyaretSonuc" AS ENUM ('VERILDI', 'KABUL', 'RED');

-- CreateTable
CREATE TABLE "Ziyaret" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hedefTip" "ZiyaretHedef" NOT NULL,
    "onBasvuruId" TEXT,
    "ihtiyacSahibiId" TEXT,
    "durum" "ZiyaretDurum" NOT NULL DEFAULT 'PLANLANAN',
    "sonuc" "ZiyaretSonuc",
    "tamamlananTarih" TIMESTAMP(3),
    "not" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ziyaret_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZiyaretIhtiyac" (
    "id" TEXT NOT NULL,
    "ziyaretId" TEXT NOT NULL,
    "ihtiyacId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ZiyaretIhtiyac_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Ziyaret_organizationId_durum_idx" ON "Ziyaret"("organizationId", "durum");

-- CreateIndex
CREATE INDEX "Ziyaret_userId_idx" ON "Ziyaret"("userId");

-- CreateIndex
CREATE INDEX "Ziyaret_ihtiyacSahibiId_idx" ON "Ziyaret"("ihtiyacSahibiId");

-- CreateIndex
CREATE INDEX "Ziyaret_onBasvuruId_idx" ON "Ziyaret"("onBasvuruId");

-- CreateIndex
CREATE INDEX "ZiyaretIhtiyac_ihtiyacId_idx" ON "ZiyaretIhtiyac"("ihtiyacId");

-- CreateIndex
CREATE UNIQUE INDEX "ZiyaretIhtiyac_ziyaretId_ihtiyacId_key" ON "ZiyaretIhtiyac"("ziyaretId", "ihtiyacId");

-- AddForeignKey
ALTER TABLE "Ziyaret" ADD CONSTRAINT "Ziyaret_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ziyaret" ADD CONSTRAINT "Ziyaret_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ziyaret" ADD CONSTRAINT "Ziyaret_onBasvuruId_fkey" FOREIGN KEY ("onBasvuruId") REFERENCES "OnBasvuru"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ziyaret" ADD CONSTRAINT "Ziyaret_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZiyaretIhtiyac" ADD CONSTRAINT "ZiyaretIhtiyac_ziyaretId_fkey" FOREIGN KEY ("ziyaretId") REFERENCES "Ziyaret"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZiyaretIhtiyac" ADD CONSTRAINT "ZiyaretIhtiyac_ihtiyacId_fkey" FOREIGN KEY ("ihtiyacId") REFERENCES "Ihtiyac"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Permission seed: ziyaretler sayfası için mevcut kullanıcılara yetki ekle
-- ORG_ADMIN: ziyaretler — tam yetki (canDelete kapalı, silme yok kararı)
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'ziyaretler', true, true, true, false
FROM "User" u WHERE u."role" = 'ORG_ADMIN'
ON CONFLICT ("userId", "page") DO NOTHING;

-- ORG_USER: ziyaretler — tam yetki (canDelete kapalı)
INSERT INTO "UserPermission" ("id", "userId", "page", "canView", "canCreate", "canEdit", "canDelete")
SELECT gen_random_uuid(), u."id", 'ziyaretler', true, true, true, false
FROM "User" u WHERE u."role" = 'ORG_USER'
ON CONFLICT ("userId", "page") DO NOTHING;
