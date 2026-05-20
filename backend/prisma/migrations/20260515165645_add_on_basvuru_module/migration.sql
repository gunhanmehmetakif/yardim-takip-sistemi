-- CreateEnum
CREATE TYPE "OnBasvuruDurum" AS ENUM ('BEKLEMEDE', 'KABUL', 'RED');

-- CreateTable
CREATE TABLE "OnBasvuru" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ad_soyad" TEXT NOT NULL,
    "telefon" TEXT,
    "il" TEXT NOT NULL,
    "ilce" TEXT NOT NULL,
    "adres" TEXT,
    "referans" TEXT,
    "durum" "OnBasvuruDurum" NOT NULL DEFAULT 'BEKLEMEDE',
    "red_neden" TEXT,
    "ihtiyacSahibiId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OnBasvuru_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OnBasvuru_ihtiyacSahibiId_key" ON "OnBasvuru"("ihtiyacSahibiId");

-- AddForeignKey
ALTER TABLE "OnBasvuru" ADD CONSTRAINT "OnBasvuru_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OnBasvuru" ADD CONSTRAINT "OnBasvuru_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE SET NULL ON UPDATE CASCADE;
