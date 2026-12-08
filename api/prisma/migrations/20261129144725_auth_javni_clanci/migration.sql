-- AlterTable
ALTER TABLE "predracuni" ADD COLUMN     "javni" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "zaposlenici" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "lozinkaHash" TEXT NOT NULL,
    "ime" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "zaposlenici_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clanci" (
    "id" TEXT NOT NULL,
    "naslov" TEXT NOT NULL,
    "kategorija" TEXT NOT NULL,
    "sadrzaj" TEXT NOT NULL,
    "objavljen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clanci_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "zaposlenici_email_key" ON "zaposlenici"("email");
