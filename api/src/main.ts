// Ulazna tačka cijelog backend (API) servera. Ovdje se NestJS aplikacija
// sastavlja, podešava i pokreće. Sve ostalo u api/ visi s ovog fajla.

import "reflect-metadata"; // Nužno za NestJS/class-validator dekoratore; mora biti prvi import.
import cookieParser from "cookie-parser";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/http-exception.filter";

/**
 * bootstrap() podiže server: kreira NestJS aplikaciju iz korijenskog modula
 * (AppModule), uključuje globalne "slojeve" (cookie, CORS, validaciju, hvatanje
 * grešaka) i počinje slušati HTTP zahtjeve. Pozove se jednom, pri startu procesa.
 */
async function bootstrap() {
  // Sastavi aplikaciju iz AppModule-a (koji povezuje sve module aplikacije).
  const app = await NestFactory.create(AppModule);

  // Omogući čitanje kolačića iz zahtjeva (npr. JWT token za prijavu stoji u
  // httpOnly kolačiću "token" - ovaj middleware ga parsira u req.cookies).
  app.use(cookieParser());

  // CORS: dozvoli da nam se frontend (web) obraća s druge adrese.
  // origin se u produkciji postavlja preko CORS_ORIGIN (adresa Vercel sajta),
  // a lokalno je Vite dev server na :5173.
  // credentials:true je OBAVEZNO da bi browser slao/primao kolačić s prijavom.
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  });

  // Globalna validacija svih dolaznih tijela zahtjeva prema DTO klasama:
  // - whitelist: izbaci polja koja nisu deklarisana u DTO-u (sigurnost),
  // - transform: pretvori JSON u instance DTO klasa i tipove (npr. string -> number),
  // - forbidNonWhitelisted:false: višak polja se tiho briše umjesto da baca grešku.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Globalni filter koji svaku grešku pretvara u uredan JSON { statusCode, poruka }.
  app.useGlobalFilters(new HttpExceptionFilter());

  // Port: u produkciji ga daje hosting (Render) kroz PORT, lokalno je 3001.
  const port = process.env.PORT ? Number(process.env.PORT) : 3001;
  await app.listen(port);
  console.log(`API pokrenut na portu ${port}`);
}

bootstrap();
