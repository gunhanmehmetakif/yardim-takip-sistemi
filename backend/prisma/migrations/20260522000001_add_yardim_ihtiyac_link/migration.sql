-- AlterTable: Yardim kaydını karşıladığı İhtiyaç kaydına bağla (1:1, opsiyonel)
ALTER TABLE "Yardim" ADD COLUMN "ihtiyacId" TEXT;

-- CreateIndex: bir ihtiyaç en fazla bir yardımla karşılanır
CREATE UNIQUE INDEX "Yardim_ihtiyacId_key" ON "Yardim"("ihtiyacId");

-- AddForeignKey: ihtiyaç silinirse yardım kaydı (geçmiş) korunur, bağ NULL'a düşer
ALTER TABLE "Yardim" ADD CONSTRAINT "Yardim_ihtiyacId_fkey" FOREIGN KEY ("ihtiyacId") REFERENCES "Ihtiyac"("id") ON DELETE SET NULL ON UPDATE CASCADE;
