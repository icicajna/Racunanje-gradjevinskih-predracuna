// Korijenski modul aplikacije. U NestJS-u je aplikacija "stablo" modula:
// AppModule povezuje sve pojedinačne module (svaki pokriva jednu temu/domen:
// prijava, normativi, predračuni, situacije...). Ovdje se ništa ne "radi" -
// ovo je samo spisak dijelova od kojih je backend sastavljen.

import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { ZaposleniciModule } from "./zaposlenici/zaposlenici.module";
import { NormativiModule } from "./normativi/normativi.module";
import { ObracunModule } from "./obracun/obracun.module";
import { PredracuniModule } from "./predracuni/predracuni.module";
import { ExportModule } from "./export/export.module";
import { CijeneModule } from "./cijene/cijene.module";
import { SituacijeModule } from "./situacije/situacije.module";
import { JavniModule } from "./javni/javni.module";
import { ClanciModule } from "./clanci/clanci.module";
import { RacuniModule } from "./racuni/racuni.module";
import { DnevnikModule } from "./dnevnik/dnevnik.module";
import { PostavkeFirmeModule } from "./postavke-firme/postavke-firme.module";

@Module({
  imports: [
    // Učitava varijable okruženja (.env) i čini ih globalno dostupnim (process.env).
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule, // Pristup bazi (Prisma klijent) - koriste ga svi ostali moduli.
    AuthModule, // Prijava/odjava, JWT kolačić, promjena lozinke.
    ZaposleniciModule, // Upravljanje zaposlenicima firme (dodaje ih admin).
    NormativiModule, // Katalog normativa/resursa (šifarnik radova i cijena).
    ObracunModule, // Čista matematika obračuna cijene stavke (bez baze).
    PredracuniModule, // Predračuni i njihove stavke (jezgro aplikacije).
    ExportModule, // Izvoz predračuna u PDF i Excel.
    CijeneModule, // Uvoz/izvoz cjenovnika resursa.
    SituacijeModule, // Građevinske situacije (obračun izvedenih radova).
    JavniModule, // Javni alat za "pojedince" (bez prijave, uz limit stavki).
    ClanciModule, // Informativni članci/tekstovi u aplikaciji.
    RacuniModule, // Računi vezani za situacije.
    DnevnikModule, // Građevinski dnevnik (dnevni unosi).
    PostavkeFirmeModule, // Podaci firme (izdavača) za zaglavlje/podnožje računa.
  ],
})
export class AppModule {}
