-- Prošireni dnevni list (zvanični obrazac građevinskog dnevnika).
-- AlterTable: dodatna polja dnevne stranice. Sve je dodavanje (nullable kolone),
-- postojeći redovi ostaju netaknuti.
ALTER TABLE "dnevnik_unosi" ADD COLUMN "listBroj" INTEGER;
ALTER TABLE "dnevnik_unosi" ADD COLUMN "temperaturaZraka" DECIMAL(4,1);
ALTER TABLE "dnevnik_unosi" ADD COLUMN "vodostaj" TEXT;
ALTER TABLE "dnevnik_unosi" ADD COLUMN "temperaturaGradiva" DECIMAL(4,1);
ALTER TABLE "dnevnik_unosi" ADD COLUMN "radnaSnaga" TEXT;
ALTER TABLE "dnevnik_unosi" ADD COLUMN "upisNadzora" TEXT;
ALTER TABLE "dnevnik_unosi" ADD COLUMN "potpisVoditelj" TEXT;
ALTER TABLE "dnevnik_unosi" ADD COLUMN "potpisNadzor" TEXT;

-- CreateTable: zaglavlje (naslovne stranice) dnevnika, 1:1 s predračunom.
CREATE TABLE "dnevnik_zaglavlja" (
    "id" TEXT NOT NULL,
    "predracunId" TEXT NOT NULL,
    "izvodjacNaziv" TEXT,
    "izvodjacAdresa" TEXT,
    "izvodjacOIB" TEXT,
    "investitorAdresa" TEXT,
    "gradjevinaOpis" TEXT,
    "dozvolaKlasa" TEXT,
    "dozvolaUrbroj" TEXT,
    "dozvolaDatum" TIMESTAMP(3),
    "odgovornaOsobaIme" TEXT,
    "odgovornaOsobaAkt" TEXT,
    "nadzorniInzenjeri" JSONB,
    "glavniNadzorniIme" TEXT,
    "glavniNadzorniAkt" TEXT,
    "nadzorFirmaNaziv" TEXT,
    "nadzorFirmaOIB" TEXT,
    "prijavaPocetka" TIMESTAMP(3),
    "pocetakRadova" TIMESTAMP(3),
    "zavrsetakRadova" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dnevnik_zaglavlja_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dnevnik_zaglavlja_predracunId_key" ON "dnevnik_zaglavlja"("predracunId");

-- AddForeignKey
ALTER TABLE "dnevnik_zaglavlja" ADD CONSTRAINT "dnevnik_zaglavlja_predracunId_fkey" FOREIGN KEY ("predracunId") REFERENCES "predracuni"("id") ON DELETE CASCADE ON UPDATE CASCADE;
