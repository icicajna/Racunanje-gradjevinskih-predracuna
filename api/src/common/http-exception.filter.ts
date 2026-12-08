import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const poruka =
        typeof body === "string" ? body : (body as { message?: string | string[] }).message ?? "Greška.";
      res.status(status).json({
        statusCode: status,
        poruka: Array.isArray(poruka) ? poruka.join(" ") : poruka,
      });
      return;
    }

    console.error(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      poruka: "Došlo je do neočekivane greške na serveru.",
    });
  }
}
