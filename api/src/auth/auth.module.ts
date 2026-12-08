import { Global, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtAuthGuard } from "./jwt-auth.guard";

/**
 * Globalan modul - JwtAuthGuard i AuthService su dostupni u cijeloj aplikaciji
 * (npr. PredracuniModule/SituacijeModule koriste @UseGuards(JwtAuthGuard) bez
 * potrebe da eksplicitno uvoze AuthModule), isti obrazac kao PrismaModule.
 */
@Global()
@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || "dev-tajna-promijeniti-u-produkciji",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
