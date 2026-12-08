-- CreateEnum
CREATE TYPE "StatusRacuna" AS ENUM ('NEPLACEN', 'DJELIMICNO_PLACEN', 'PLACEN');

-- CreateTable
CREATE TABLE "racuni" (
    "id" TEXT NOT NULL,
    "situacijaId" TEXT NOT NULL,
    "predracunId" TEXT NOT NULL,
    "broj" TEXT NOT NULL,
    "datum" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rokPlacanja" TIMESTAMP(3),
    "iznos" DECIMAL(14,2) NOT NULL,
    "status" "StatusRacuna" NOT NULL DEFAULT 'NEPLACEN',
    "placenoIznos" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "napomena" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "racuni_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dnevnik_unosi" (
    "id" TEXT NOT NULL,
    "predracunId" TEXT NOT NULL,
    "datum" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vremenskiUslovi" TEXT,
    "brojRadnika" INTEGER,
    "mehanizacija" TEXT,
    "opisRadova" TEXT NOT NULL,
    "materijalIsporucen" TEXT,
    "napomena" TEXT,
    "autor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dnevnik_unosi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "racuni_situacijaId_key" ON "racuni"("situacijaId");

-- CreateIndex
CREATE UNIQUE INDEX "racuni_broj_key" ON "racuni"("broj");

-- AddForeignKey
ALTER TABLE "racuni" ADD CONSTRAINT "racuni_situacijaId_fkey" FOREIGN KEY ("situacijaId") REFERENCES "situacije"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "racuni" ADD CONSTRAINT "racuni_predracunId_fkey" FOREIGN KEY ("predracunId") REFERENCES "predracuni"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dnevnik_unosi" ADD CONSTRAINT "dnevnik_unosi_predracunId_fkey" FOREIGN KEY ("predracunId") REFERENCES "predracuni"("id") ON DELETE CASCADE ON UPDATE CASCADE;
