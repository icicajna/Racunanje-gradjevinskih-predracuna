-- AlterTable
ALTER TABLE "normativi" ADD COLUMN     "grupe" TEXT,
ADD COLUMN     "poglavlje" TEXT;

-- CreateIndex
CREATE INDEX "normativi_grupaRadova_poglavlje_grupe_idx" ON "normativi"("grupaRadova", "poglavlje", "grupe");
