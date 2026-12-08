-- CreateEnum
CREATE TYPE "TipResursa" AS ENUM ('MATERIJAL', 'RAD', 'MASINA');

-- CreateEnum
CREATE TYPE "StatusPredracuna" AS ENUM ('NACRT', 'SACUVAN');

-- CreateTable
CREATE TABLE "resursi" (
    "id" TEXT NOT NULL,
    "tip" "TipResursa" NOT NULL,
    "sifra" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "jedinica" TEXT NOT NULL,
    "cijena" DECIMAL(14,2) NOT NULL,
    "demo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resursi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "normativi" (
    "id" TEXT NOT NULL,
    "sifra" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "opis" TEXT,
    "jedinica" TEXT NOT NULL,
    "grupaRadova" TEXT NOT NULL,
    "demo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "normativi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stavke_normativa" (
    "id" TEXT NOT NULL,
    "normativId" TEXT NOT NULL,
    "resursId" TEXT NOT NULL,
    "utrosak" DECIMAL(14,4) NOT NULL,

    CONSTRAINT "stavke_normativa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predracuni" (
    "id" TEXT NOT NULL,
    "broj" TEXT NOT NULL,
    "nazivObjekta" TEXT NOT NULL,
    "investitor" TEXT NOT NULL,
    "datum" TIMESTAMP(3) NOT NULL,
    "koeficijent" DECIMAL(6,4) NOT NULL DEFAULT 1.075,
    "status" "StatusPredracuna" NOT NULL DEFAULT 'NACRT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "predracuni_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stavke_predracuna" (
    "id" TEXT NOT NULL,
    "predracunId" TEXT NOT NULL,
    "normativId" TEXT,
    "rb" INTEGER NOT NULL,
    "sifra" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "jedinica" TEXT NOT NULL,
    "grupaRadova" TEXT NOT NULL,
    "kolicina" DECIMAL(14,3) NOT NULL,
    "jedinicnaCijena" DECIMAL(14,2) NOT NULL,
    "ukupno" DECIMAL(14,2) NOT NULL,
    "rucnaStavka" BOOLEAN NOT NULL DEFAULT false,
    "koeficijent" DECIMAL(6,4) NOT NULL DEFAULT 1.075,
    "trosakMaterijal" DECIMAL(14,2),
    "trosakRad" DECIMAL(14,2),
    "trosakMasine" DECIMAL(14,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stavke_predracuna_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "resursi_sifra_key" ON "resursi"("sifra");

-- CreateIndex
CREATE UNIQUE INDEX "normativi_sifra_key" ON "normativi"("sifra");

-- CreateIndex
CREATE UNIQUE INDEX "stavke_normativa_normativId_resursId_key" ON "stavke_normativa"("normativId", "resursId");

-- CreateIndex
CREATE UNIQUE INDEX "predracuni_broj_key" ON "predracuni"("broj");

-- AddForeignKey
ALTER TABLE "stavke_normativa" ADD CONSTRAINT "stavke_normativa_normativId_fkey" FOREIGN KEY ("normativId") REFERENCES "normativi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stavke_normativa" ADD CONSTRAINT "stavke_normativa_resursId_fkey" FOREIGN KEY ("resursId") REFERENCES "resursi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stavke_predracuna" ADD CONSTRAINT "stavke_predracuna_predracunId_fkey" FOREIGN KEY ("predracunId") REFERENCES "predracuni"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stavke_predracuna" ADD CONSTRAINT "stavke_predracuna_normativId_fkey" FOREIGN KEY ("normativId") REFERENCES "normativi"("id") ON DELETE SET NULL ON UPDATE CASCADE;
