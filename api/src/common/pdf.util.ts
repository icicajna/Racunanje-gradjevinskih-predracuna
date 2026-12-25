import { InternalServerErrorException } from "@nestjs/common";
import puppeteer from "puppeteer";

/**
 * Zajednički generator PDF-a iz HTML-a.
 *
 * Flagovi su podešeni da Chromium stabilno radi unutar Docker/Render kontejnera:
 * - `--disable-dev-shm-usage`: kontejner ima mali /dev/shm (default 64 MB), pa
 *   bi se Chromium srušio pri renderovanju; ovo ga tjera da koristi /tmp.
 * - `--no-sandbox` / `--disable-setuid-sandbox`: nema sandbox okruženja u kontejneru.
 * - `--disable-gpu`: nema GPU-a u kontejneru, pa se gasi da ne troši resurse.
 */
export async function generisiPdfIzHtml(html: string): Promise<Buffer> {
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    });
    const page = await browser.newPage();
    // HTML je potpuno samostalan (inline CSS, bez vanjskih resursa), pa čekamo na
    // "load" umjesto "networkidle0" - ovaj drugi u Render headless okruženju nikad
    // ne okine i istekne nakon 30s ("Navigation timeout exceeded").
    await page.setContent(html, { waitUntil: "load" });
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "18mm", bottom: "16mm", left: "14mm", right: "14mm" },
    });
    return Buffer.from(pdfBuffer);
  } catch (greska) {
    // Stvarni uzrok logujemo na server (za dijagnostiku), a korisniku vraćamo
    // generičku poruku - ne otkrivamo interne detalje kroz HTTP odgovor.
    console.error("PDF generisanje nije uspjelo:", greska);
    throw new InternalServerErrorException(
      "Došlo je do greške prilikom generisanja PDF-a.",
    );
  } finally {
    if (browser) await browser.close();
  }
}
