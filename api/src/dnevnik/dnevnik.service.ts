import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { PredracuniService } from "../predracuni/predracuni.service";
import { CreateDnevnikUnosDto } from "./dto/create-dnevnik-unos.dto";
import { UpsertDnevnikZaglavljeDto } from "./dto/upsert-dnevnik-zaglavlje.dto";

/**
 * Građevinski dnevnik: hronološki zapis rada na gradilištu (datum, vrijeme,
 * broj radnika, mehanizacija, opis radova...). Zamišljen kao "append-only" -
 * unosi se dodaju, a brisati se smije samo posljednji, da zapis ostane pouzdan.
 *
 * Uz dnevne stranice (DnevnikUnos) postoji i zaglavlje (DnevnikZaglavlje) -
 * naslovne stranice zvaničnog obrasca (izvođač, dozvola, nadzor, datumi), 1:1 s
 * predračunom, popunjava se jednom.
 */
@Injectable()
export class DnevnikService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly predracuniService: PredracuniService,
  ) {}

  // Pretvara opcioni ISO datum (string) u Date; prazno -> null (briše polje).
  private uDatum(iso?: string): Date | null {
    return iso ? new Date(iso) : null;
  }

  // Novi unos (dnevna stranica) za projekat. "autor" je ime prijavljenog
  // zaposlenika (dolazi iz kontrolera). listBroj se dodjeljuje automatski kao
  // sljedeći redni broj lista za ovaj predračun.
  async create(predracunId: string, dto: CreateDnevnikUnosDto, autor: string) {
    await this.predracuniService.ensureExists(predracunId);
    const agregat = await this.prisma.dnevnikUnos.aggregate({
      where: { predracunId },
      _max: { listBroj: true },
    });
    const sljedeciListBroj = (agregat._max.listBroj ?? 0) + 1;
    return this.prisma.dnevnikUnos.create({
      data: {
        predracunId,
        listBroj: sljedeciListBroj,
        datum: dto.datum ? new Date(dto.datum) : new Date(),
        vremenskiUslovi: dto.vremenskiUslovi,
        temperaturaZraka: dto.temperaturaZraka,
        vodostaj: dto.vodostaj,
        temperaturaGradiva: dto.temperaturaGradiva,
        brojRadnika: dto.brojRadnika,
        radnaSnaga: dto.radnaSnaga,
        mehanizacija: dto.mehanizacija,
        opisRadova: dto.opisRadova,
        materijalIsporucen: dto.materijalIsporucen,
        upisNadzora: dto.upisNadzora,
        napomena: dto.napomena,
        potpisVoditelj: dto.potpisVoditelj,
        potpisNadzor: dto.potpisNadzor,
        autor,
      },
    });
  }

  // Svi unosi projekta, najnoviji prvo (po datumu, pa po trenutku unosa).
  async findAllZaPredracun(predracunId: string) {
    await this.predracuniService.ensureExists(predracunId);
    return this.prisma.dnevnikUnos.findMany({
      where: { predracunId },
      orderBy: [{ datum: "desc" }, { createdAt: "desc" }],
    });
  }

  /** Dozvoljava brisanje samo posljednjeg (hronološki najnovijeg) unosa - dnevnik je append-only. */
  async remove(id: string) {
    const unos = await this.prisma.dnevnikUnos.findUnique({ where: { id } });
    if (!unos) {
      throw new NotFoundException("Unos u dnevnik nije pronađen.");
    }
    const najnoviji = await this.prisma.dnevnikUnos.findFirst({
      where: { predracunId: unos.predracunId },
      orderBy: { createdAt: "desc" },
    });
    if (najnoviji?.id !== unos.id) {
      throw new BadRequestException(
        "Može se obrisati samo posljednji unos u dnevniku (da ostane pouzdan hronološki zapis).",
      );
    }
    await this.prisma.dnevnikUnos.delete({ where: { id } });
  }

  // Zaglavlje (naslovne stranice) dnevnika za predračun - može biti null ako
  // još nije popunjeno.
  async getZaglavlje(predracunId: string) {
    await this.predracuniService.ensureExists(predracunId);
    return this.prisma.dnevnikZaglavlje.findUnique({ where: { predracunId } });
  }

  // Upis/izmjena zaglavlja. Frontend šalje cijelu formu, pa prazna polja znače
  // "obriši"; datumi se normalizuju u Date, lista nadzora u čisti JSON niz.
  async upsertZaglavlje(predracunId: string, dto: UpsertDnevnikZaglavljeDto) {
    await this.predracuniService.ensureExists(predracunId);
    const nadzor: Prisma.InputJsonValue | undefined = dto.nadzorniInzenjeri
      ? dto.nadzorniInzenjeri.map((n) => ({ ime: n.ime ?? "", akt: n.akt ?? "" }))
      : undefined;
    const podaci = {
      izvodjacNaziv: dto.izvodjacNaziv,
      izvodjacAdresa: dto.izvodjacAdresa,
      izvodjacOIB: dto.izvodjacOIB,
      investitorAdresa: dto.investitorAdresa,
      gradjevinaOpis: dto.gradjevinaOpis,
      dozvolaKlasa: dto.dozvolaKlasa,
      dozvolaUrbroj: dto.dozvolaUrbroj,
      dozvolaDatum: this.uDatum(dto.dozvolaDatum),
      odgovornaOsobaIme: dto.odgovornaOsobaIme,
      odgovornaOsobaAkt: dto.odgovornaOsobaAkt,
      nadzorniInzenjeri: nadzor,
      glavniNadzorniIme: dto.glavniNadzorniIme,
      glavniNadzorniAkt: dto.glavniNadzorniAkt,
      nadzorFirmaNaziv: dto.nadzorFirmaNaziv,
      nadzorFirmaOIB: dto.nadzorFirmaOIB,
      prijavaPocetka: this.uDatum(dto.prijavaPocetka),
      pocetakRadova: this.uDatum(dto.pocetakRadova),
      zavrsetakRadova: this.uDatum(dto.zavrsetakRadova),
    };
    return this.prisma.dnevnikZaglavlje.upsert({
      where: { predracunId },
      create: { predracunId, ...podaci },
      update: podaci,
    });
  }

  // Svi sirovi podaci potrebni za PDF zvaničnog obrasca: sam predračun (zbog
  // naziva objekta/investitora/broja), zaglavlje i svi dnevni unosi.
  async getPodatkeZaPdf(predracunId: string) {
    const predracun = await this.prisma.predracun.findUnique({ where: { id: predracunId } });
    if (!predracun) {
      throw new NotFoundException("Predračun nije pronađen.");
    }
    const [zaglavlje, unosi] = await Promise.all([
      this.prisma.dnevnikZaglavlje.findUnique({ where: { predracunId } }),
      this.prisma.dnevnikUnos.findMany({
        where: { predracunId },
        orderBy: [{ datum: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    return { predracun, zaglavlje, unosi };
  }
}
