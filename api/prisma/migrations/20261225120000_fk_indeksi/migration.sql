-- Aditivna migracija: indeksi na strane ključeve radi bržih spojeva/filtriranja.
-- Samo CREATE INDEX - ne mijenja ni briše nijedan podatak. Imena indeksa prate
-- Prisma konvenciju (<tabela>_<kolona>_idx) da schema i baza ostanu usklađene.
--
-- Napomena: Situacija.predracunId i StavkaSituacije.situacijaId NISU ovdje jer su
-- već pokriveni postojećim composite UNIQUE indeksima (prva kolona), pa bi zaseban
-- indeks bio duplikat.

-- CreateIndex
CREATE INDEX "stavke_predracuna_predracunId_idx" ON "stavke_predracuna"("predracunId");

-- CreateIndex
CREATE INDEX "stavke_predracuna_normativId_idx" ON "stavke_predracuna"("normativId");

-- CreateIndex
CREATE INDEX "stavke_situacije_stavkaPredracunaId_idx" ON "stavke_situacije"("stavkaPredracunaId");

-- CreateIndex
CREATE INDEX "racuni_predracunId_idx" ON "racuni"("predracunId");

-- CreateIndex
CREATE INDEX "dnevnik_unosi_predracunId_idx" ON "dnevnik_unosi"("predracunId");
