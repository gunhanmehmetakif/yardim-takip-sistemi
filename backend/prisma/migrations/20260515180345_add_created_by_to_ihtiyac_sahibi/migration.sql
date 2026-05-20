-- AlterTable
ALTER TABLE "IhtiyacSahibi" ADD COLUMN     "createdByUserId" TEXT;

-- AddForeignKey
ALTER TABLE "IhtiyacSahibi" ADD CONSTRAINT "IhtiyacSahibi_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
