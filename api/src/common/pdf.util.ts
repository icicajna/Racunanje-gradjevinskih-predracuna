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
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "18mm", bottom: "16mm", left: "14mm", right: "14mm" },
    });
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}
