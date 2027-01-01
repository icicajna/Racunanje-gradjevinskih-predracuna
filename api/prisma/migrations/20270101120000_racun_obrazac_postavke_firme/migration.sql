-- Postavke firme (izdavača) + podaci kupca na predračunu, za zvanični izgled računa.
-- Aditivna migracija: samo dodaje novu tabelu i nove (nullable) kolone.

-- Nova polja kupca (investitora) na predračunu.
ALTER TABLE "predracuni" ADD COLUMN "investitorAdresa" TEXT;
ALTER TABLE "predracuni" ADD COLUMN "investitorId" TEXT;

-- Postavke firme: jedinstveni red (id = 'firma').
CREATE TABLE "postavke_firme" (
    "id" TEXT NOT NULL,
    "naziv" TEXT,
    "djelatnost" TEXT,
    "adresa" TEXT,
    "postanskiGrad" TEXT,
    "telefon" TEXT,
    "fax" TEXT,
    "mobitel" TEXT,
    "email" TEXT,
    "web" TEXT,
    "ziroRacun" TEXT,
    "idBroj" TEXT,
    "pdvBroj" TEXT,
    "sastavioZadano" TEXT,
    "podnozje" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "postavke_firme_pkey" PRIMARY KEY ("id")
);
