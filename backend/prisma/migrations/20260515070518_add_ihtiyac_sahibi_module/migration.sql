-- CreateEnum
CREATE TYPE "KayitTuru" AS ENUM ('BIREYSEL', 'AILE');

-- CreateEnum
CREATE TYPE "MedeniDurum" AS ENUM ('EVLI', 'BEKAR', 'DUL', 'BOSANMIS');

-- CreateEnum
CREATE TYPE "Cinsiyet" AS ENUM ('ERKEK', 'KADIN');

-- CreateEnum
CREATE TYPE "IhtiyacDurum" AS ENUM ('AKTIF', 'PASIF', 'BEKLEMEDE');

-- CreateEnum
CREATE TYPE "CalismaDurumu" AS ENUM ('CALISMIYOR', 'CALISIYOR', 'EMEKLI', 'OGRENCI');

-- CreateEnum
CREATE TYPE "KonutDurumu" AS ENUM ('KIRALIK', 'EV_SAHIBI', 'AKRABA_YANI', 'DIGER');

-- CreateEnum
CREATE TYPE "Yakinlik" AS ENUM ('ES', 'COCUK', 'ANNE_BABA', 'DIGER');

-- CreateEnum
CREATE TYPE "YardimKategori" AS ENUM ('GIDA', 'KIYAFET', 'NAKIT', 'BEYAZ_ESYA', 'MOBILYA', 'DIGER');

-- CreateEnum
CREATE TYPE "YardimBirim" AS ENUM ('ADET', 'TL', 'KG', 'PAKET');

-- CreateEnum
CREATE TYPE "YardimTip" AS ENUM ('IHTIYAC', 'VERILDI');

-- CreateTable
CREATE TABLE "UserActivityLog" (
    "id" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "targetUserId" TEXT NOT NULL,
    "targetName" TEXT NOT NULL,
    "targetUserCode" TEXT NOT NULL,
    "targetRole" TEXT NOT NULL,
    "performedById" TEXT NOT NULL,
    "performedByName" TEXT NOT NULL,
    "performedByCode" TEXT NOT NULL,
    "performedByRole" TEXT NOT NULL,
    "organizationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IhtiyacSahibi" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "kimlik_no" TEXT NOT NULL,
    "ad_soyad" TEXT NOT NULL,
    "telefon" TEXT,
    "kayit_turu" "KayitTuru" NOT NULL,
    "medeni_durum" "MedeniDurum" NOT NULL,
    "cinsiyet" "Cinsiyet",
    "dogum_tarihi" TIMESTAMP(3),
    "il" TEXT NOT NULL,
    "ilce" TEXT,
    "adres" TEXT,
    "durum" "IhtiyacDurum" NOT NULL DEFAULT 'BEKLEMEDE',
    "calisma_durumu" "CalismaDurumu",
    "konut_durumu" "KonutDurumu",
    "aylik_gelir" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IhtiyacSahibi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HaneBireyi" (
    "id" TEXT NOT NULL,
    "ihtiyacSahibiId" TEXT NOT NULL,
    "ad_soyad" TEXT,
    "kimlik_no" TEXT,
    "dogum_tarihi" TIMESTAMP(3),
    "yakinlik" "Yakinlik",
    "engelli" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HaneBireyi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YardimKalemi" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "kategori" "YardimKategori" NOT NULL,
    "birim" "YardimBirim" NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YardimKalemi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Yardim" (
    "id" TEXT NOT NULL,
    "ihtiyacSahibiId" TEXT NOT NULL,
    "kalemId" TEXT NOT NULL,
    "tip" "YardimTip" NOT NULL,
    "miktar" DECIMAL(65,30) NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL,
    "ekleyenUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Yardim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IhtiyacNotu" (
    "id" TEXT NOT NULL,
    "ihtiyacSahibiId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "icerik" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IhtiyacNotu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "IhtiyacSahibi_organizationId_kimlik_no_key" ON "IhtiyacSahibi"("organizationId", "kimlik_no");

-- AddForeignKey
ALTER TABLE "IhtiyacSahibi" ADD CONSTRAINT "IhtiyacSahibi_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HaneBireyi" ADD CONSTRAINT "HaneBireyi_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YardimKalemi" ADD CONSTRAINT "YardimKalemi_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Yardim" ADD CONSTRAINT "Yardim_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Yardim" ADD CONSTRAINT "Yardim_kalemId_fkey" FOREIGN KEY ("kalemId") REFERENCES "YardimKalemi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Yardim" ADD CONSTRAINT "Yardim_ekleyenUserId_fkey" FOREIGN KEY ("ekleyenUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IhtiyacNotu" ADD CONSTRAINT "IhtiyacNotu_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IhtiyacNotu" ADD CONSTRAINT "IhtiyacNotu_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
