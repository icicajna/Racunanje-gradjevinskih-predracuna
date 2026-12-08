-- CreateEnum
CREATE TYPE "TipSituacije" AS ENUM ('PRIVREMENA', 'OKONCANA');

-- AlterTable
ALTER TABLE "predracuni" ADD COLUMN     "avansProcenat" DECIMAL(5,2),
ADD COLUMN     "garancijaProcenat" DECIMAL(5,2);

-- CreateTable
CREATE TABLE "situacije" (
    "id" TEXT NOT NULL,
    "predracunId" TEXT NOT NULL,
    "broj" INTEGER NOT NULL,
    "tip" "TipSituacije" NOT NULL,
    "datum" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "periodOd" TIMESTAMP(3),
    "periodDo" TIMESTAMP(3),
    "napomena" TEXT,
    "ukupnoBezPdv" DECIMAL(14,2) NOT NULL,
    "pdv" DECIMAL(14,2) NOT NULL,
    "ukupnoSaPdv" DECIMAL(14,2) NOT NULL,
    "avansOdbijenOvajPut" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "garancijaZadrzanaOvajPut" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "zaIsplatu" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "situacije_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stavke_situacije" (
    "id" TEXT NOT NULL,
    "situacijaId" TEXT NOT NULL,
    "stavkaPredracunaId" TEXT NOT NULL,
    "izvedenoOvajPut" DECIMAL(14,3) NOT NULL,
    "kumulativnoIzvedeno" DECIMAL(14,3) NOT NULL,
    "jedinicnaCijena" DECIMAL(14,2) NOT NULL,
    "iznosOvajPut" DECIMAL(14,2) NOT NULL,
    "iznosKumulativno" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "stavke_situacije_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "situacije_predracunId_broj_key" ON "situacije"("predracunId", "broj");

-- CreateIndex
CREATE UNIQUE INDEX "stavke_situacije_situacijaId_stavkaPredracunaId_key" ON "stavke_situacije"("situacijaId", "stavkaPredracunaId");

-- AddForeignKey
ALTER TABLE "situacije" ADD CONSTRAINT "situacije_predracunId_fkey" FOREIGN KEY ("predracunId") REFERENCES "predracuni"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stavke_situacije" ADD CONSTRAINT "stavke_situacije_situacijaId_fkey" FOREIGN KEY ("situacijaId") REFERENCES "situacije"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stavke_situacije" ADD CONSTRAINT "stavke_situacije_stavkaPredracunaId_fkey" FOREIGN KEY ("stavkaPredracunaId") REFERENCES "stavke_predracuna"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
