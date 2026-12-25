import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { Response } from "express";

/**
 * Globalni "hvatač" grešaka (registrovan u main.ts).
 *
 * Svaka greška koja iskoči bilo gdje u API-ju završi ovdje i pretvori se u
 * ujednačen JSON oblik { statusCode, poruka }. Zahvaljujući tome frontend uvijek
 * zna gdje da nađe tekst greške (polje "poruka") i može ga prikazati korisniku.
 *
 * @Catch() bez argumenata znači: hvataj SVE vrste grešaka.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>(); // Express objekat odgovora.

    // Slučaj 1: namjerna greška koju smo mi bacili (npr. 400 "već dodano",
    // 401 "niste prijavljeni", 402 "limit"). Poštujemo njen status i poruku.
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      // Poruka može biti string ili objekat { message } - izvučemo tekst.
      const poruka =
        typeof body === "string" ? body : (body as { message?: string | string[] }).message ?? "Greška.";
      res.status(status).json({
        statusCode: status,
        // class-validator vraća niz poruka - spojimo ih u jednu rečenicu.
        poruka: Array.isArray(poruka) ? poruka.join(" ") : poruka,
      });
      return;
    }

    // Slučaj 2: neočekivana greška (npr. pad baze, bug u kodu). Ne otkrivamo
    // detalje korisniku (sigurnost), nego ih ispišemo u server logove, a
    // korisniku vratimo generičku poruku uz status 500.
    console.error(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      poruka: "Došlo je do neočekivane greške na serveru.",
    });
  }
}
