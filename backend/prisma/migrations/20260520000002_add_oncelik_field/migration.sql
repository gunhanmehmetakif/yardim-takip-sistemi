-- CreateEnum
CREATE TYPE "Oncelik" AS ENUM ('ACIL', 'NORMAL', 'DUSUK');

-- AlterTable: IhtiyacSahibi — durum -> oncelik (veri dönüşümü ile)
ALTER TABLE "IhtiyacSahibi" ADD COLUMN "oncelik" "Oncelik" NOT NULL DEFAULT 'NORMAL';

-- DataMigration: AKTIF -> NORMAL, BEKLEMEDE -> NORMAL, PASIF -> DUSUK
UPDATE "IhtiyacSahibi" SET "oncelik" = 'NORMAL' WHERE "durum" = 'AKTIF';
UPDATE "IhtiyacSahibi" SET "oncelik" = 'NORMAL' WHERE "durum" = 'BEKLEMEDE';
UPDATE "IhtiyacSahibi" SET "oncelik" = 'DUSUK'  WHERE "durum" = 'PASIF';

-- AlterTable: eski durum kolonu kaldır
ALTER TABLE "IhtiyacSahibi" DROP COLUMN "durum";

-- DropEnum
DROP TYPE "IhtiyacDurum";

-- AlterTable: OnBasvuru — oncelik alanı ekle
ALTER TABLE "OnBasvuru" ADD COLUMN "oncelik" "Oncelik" NOT NULL DEFAULT 'NORMAL';
