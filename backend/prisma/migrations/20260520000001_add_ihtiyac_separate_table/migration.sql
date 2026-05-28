-- CreateEnum
CREATE TYPE "IhtiyacKayitDurum" AS ENUM ('BEKLEMEDE', 'KARSILANDI', 'KISMI');

-- CreateTable (önce tablo oluştur, sonra veri taşı)
CREATE TABLE "Ihtiyac" (
    "id" TEXT NOT NULL,
    "ihtiyacSahibiId" TEXT NOT NULL,
    "kalemId" TEXT NOT NULL,
    "miktar" DECIMAL(65,30) NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL,
    "durum" "IhtiyacKayitDurum" NOT NULL DEFAULT 'BEKLEMEDE',
    "ekleyenUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ihtiyac_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Ihtiyac" ADD CONSTRAINT "Ihtiyac_ihtiyacSahibiId_fkey" FOREIGN KEY ("ihtiyacSahibiId") REFERENCES "IhtiyacSahibi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ihtiyac" ADD CONSTRAINT "Ihtiyac_kalemId_fkey" FOREIGN KEY ("kalemId") REFERENCES "YardimKalemi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ihtiyac" ADD CONSTRAINT "Ihtiyac_ekleyenUserId_fkey" FOREIGN KEY ("ekleyenUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DataMigration: Yardim.tip=IHTIYAC kayitlarini Ihtiyac tablosuna tasi
INSERT INTO "Ihtiyac" ("id", "ihtiyacSahibiId", "kalemId", "miktar", "tarih", "durum", "ekleyenUserId", "createdAt", "updatedAt")
SELECT "id", "ihtiyacSahibiId", "kalemId", "miktar", "tarih", 'BEKLEMEDE'::"IhtiyacKayitDurum", "ekleyenUserId", "createdAt", "updatedAt"
FROM "Yardim"
WHERE "tip" = 'IHTIYAC';

-- DataMigration: Tasınan kayıtları Yardim tablosundan sil
DELETE FROM "Yardim" WHERE "tip" = 'IHTIYAC';

-- AlterTable: tip kolonunu kaldir
ALTER TABLE "Yardim" DROP COLUMN "tip";

-- DropEnum
DROP TYPE "YardimTip";
