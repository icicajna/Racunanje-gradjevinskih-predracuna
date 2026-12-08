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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ZaposleniciModule,
    NormativiModule,
    ObracunModule,
    PredracuniModule,
    ExportModule,
    CijeneModule,
    SituacijeModule,
    JavniModule,
    ClanciModule,
    RacuniModule,
    DnevnikModule,
  ],
})
export class AppModule {}
