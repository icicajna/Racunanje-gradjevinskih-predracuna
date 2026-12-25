import { Global, Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { randomBytes } from "crypto";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtAuthGuard } from "./jwt-auth.guard";

/**
 * Globalan modul - JwtAuthGuard i AuthService su dostupni u cijeloj aplikaciji
 * (npr. PredracuniModule/SituacijeModule koriste @UseGuards(JwtAuthGuard) bez
 * potrebe da eksplicitno uvoze AuthModule), isti obrazac kao PrismaModule.
 *
 * JWT secret se čita iz okruženja (ConfigService), bez ukucanog fallbacka:
 * - U PRODUKCIJI (NODE_ENV=production, kako Dockerfile postavlja) JWT_SECRET je
 *   obavezan - ako fali, aplikacija se NAMJERNO ne podiže (fail-fast), jer bi
 *   bez tajne tokeni bili falsifikovatelj­ni.
 * - U razvoju, ako JWT_SECRET nije postavljen, generiše se nasumična privremena
 *   tajna po pokretanju (uz upozorenje). Nije ukucana i nije javna; posljedica je
 *   samo da prijave ne preživljavaju restart dev servera. Sama tajna se NE loguje.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>("JWT_SECRET");
        const produkcija = config.get<string>("NODE_ENV") === "production";

        if (!secret) {
          if (produkcija) {
            throw new Error(
              "JWT_SECRET nije postavljen. U produkciji je obavezan - postavite varijablu okruženja i ponovo pokrenite servis.",
            );
          }
          // Razvoj: nasumična, privremena tajna (ne ukucana, ne javna).
          console.warn(
            "[auth] JWT_SECRET nije postavljen - koristi se privremena nasumična tajna za razvoj. " +
              "Prijave neće preživjeti restart. Postavite JWT_SECRET u .env za trajne sesije.",
          );
          return { secret: randomBytes(32).toString("hex"), signOptions: { expiresIn: "7d" } };
        }

        return { secret, signOptions: { expiresIn: "7d" } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
