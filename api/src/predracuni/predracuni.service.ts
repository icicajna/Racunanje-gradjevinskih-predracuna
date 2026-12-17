import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException } from "@nestjs/common";
import { Predracun, StatusPredracuna, StavkaPredracuna } from "@prisma/client";
import Decimal from "decimal.js";
import { PrismaService } from "../prisma/prisma.service";
import { NormativiService } from "../normativi/normativi.service";
import { ObracunService } from "../obracun/obracun.service";
import { CreatePredracunDto } from "./dto/create-predracun.dto";
import { UpdatePredracunDto } from "./dto/update-predracun.dto";
import { CreateStavkaDto } from "./dto/create-stavka.dto";
import { UpdateStavkaDto } from "./dto/update-stavka.dto";
import { ReorderStavkeDto } from "./dto/reorder-stavke.dto";

const DEFAULT_KOEFICIJENT = "1.075";

/**
 * Besplatan (javni) predračun smije imati najviše ovoliko pozicija. Firmini
 * (prijavljeni) predračuni nemaju ograničenje. Za dodavanje preko limita javna
 * ruta vraća HTTP 402 (Payment Required) - frontend to prepoznaje i umjesto
 * obične greške prikazuje poziv na pretplatu.
 */
export const JAVNI_MAX_STAVKI = 20;

/**
 * Sastavlja čitljiv, samostalan opis pozicije iz hijerarhije normativa
 * (poglavlje - grupa - operacija). Pojedinačni dijelovi su fragmenti; tek
 * zajedno opisuju na šta se stavka odnosi. Snima se u StavkaPredracuna.opis
 * pa ga koriste i tabela i PDF/Excel izvoz.
 */
export function sastaviOpisPozicije(
  poglavlje: string | null,
  grupe: string | null,
  operacija: string,
): string {
  const o = (s: string | null) =>
    (s ?? "")
      .trim()
      .replace(/^[-–•\s]+/, "")
      .replace(/[\s,;]+$/, "")
      .trim();
  const dijelovi = [o(poglavlje), o(grupe), o(operacija)].filter(Boolean);
  return dijelovi.join(" – ") || o(operacija) || "Pozicija";
}

@Injectable()
export class PredracuniService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly normativiService: NormativiService,
    private readonly obracun: ObracunService,
  ) {}

  /**
   * `javni` razlikuje firmine predračune (brojani "PR-YYYY-NNN", vidljivi u
   * firminoj listi) od javnih - napravljenih bez prijave radi poređenja cijena
   * (brojani "IZR-YYYY-NNN", posebno brojanje, nikad u firminoj listi).
   */
  async create(dto: CreatePredracunDto, javni = false) {
    const godina = new Date().getFullYear();
    const prefiks = javni ? "IZR" : "PR";
    const brojaUGodini = await this.prisma.predracun.count({
      where: { broj: { startsWith: `${prefiks}-${godina}-` }, javni },
    });
    const broj = this.obracun.generisiBrojPredracuna(godina, brojaUGodini + 1, prefiks);

    const predracun = await this.prisma.predracun.create({
      data: {
        broj,
        nazivObjekta: dto.nazivObjekta ?? "",
        investitor: dto.investitor ?? "",
        datum: dto.datum ? new Date(dto.datum) : new Date(),
        koeficijent: DEFAULT_KOEFICIJENT,
        status: "NACRT",
        javni,
      },
    });

    return this.findOne(predracun.id);
  }

  /** Posljednji ažurirani FIRMIN predračun - za automatsko učitavanje na pokretanju stranice. */
  async findLatest() {
    const predracun = await this.prisma.predracun.findFirst({
      where: { javni: false },
      orderBy: { updatedAt: "desc" },
    });
    return predracun ? this.findOne(predracun.id) : null;
  }

  async findOne(id: string) {
    const predracun = await this.prisma.predracun.findUnique({
      where: { id },
      include: {
        stavke: {
          orderBy: { rb: "asc" },
          include: { normativ: { select: { naziv: true, poglavlje: true, grupe: true } } },
        },
      },
    });
    if (!predracun) {
      throw new NotFoundException(`Predračun nije pronađen.`);
    }
    return this.toResponseDto(predracun);
  }

  async update(id: string, dto: UpdatePredracunDto) {
    const predracun = await this.ensureExists(id);
    this.ensureEditable(predracun);
    await this.prisma.predracun.update({
      where: { id },
      data: {
        ...(dto.nazivObjekta !== undefined && { nazivObjekta: dto.nazivObjekta }),
        ...(dto.investitor !== undefined && { investitor: dto.investitor }),
        ...(dto.datum !== undefined && { datum: new Date(dto.datum) }),
        ...(dto.koeficijent !== undefined && { koeficijent: dto.koeficijent }),
        ...(dto.avansProcenat !== undefined && { avansProcenat: dto.avansProcenat }),
        ...(dto.garancijaProcenat !== undefined && { garancijaProcenat: dto.garancijaProcenat }),
      },
    });
    return this.findOne(id);
  }

  /**
   * Lagana lista FIRMINIH predračuna (bez stavki) za pregled - opciono
   * filtrirana po statusu. Javni predračuni se ovdje nikad ne prikazuju.
   */
  async findAll(status?: StatusPredracuna) {
    const predracuni = await this.prisma.predracun.findMany({
      where: { javni: false, ...(status && { status }) },
      include: {
        stavke: { select: { ukupno: true } },
        situacije: { select: { tip: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return predracuni.map((p) => ({
      id: p.id,
      broj: p.broj,
      nazivObjekta: p.nazivObjekta,
      investitor: p.investitor,
      datum: p.datum,
      status: p.status,
      fazaRealizacije: this.izracunajFazuRealizacije(p.status, p.situacije),
      updatedAt: p.updatedAt,
      totals: this.obracun.izracunajTotals(p.stavke),
    }));
  }

  /**
   * Izvedena faza realizacije projekta (prikazuje se u listi projekata) - ne
   * postoji kao kolona u bazi, nego se računa iz statusa predračuna i toga da
   * li projekat ima situacije/okončanu situaciju.
   */
  private izracunajFazuRealizacije(
    status: StatusPredracuna,
    situacije: { tip: string }[],
  ): "U_IZRADI" | "IZDATO" | "U_REALIZACIJI" | "ZAVRSENO" {
    if (status === "NACRT") return "U_IZRADI";
    if (situacije.some((s) => s.tip === "OKONCANA")) return "ZAVRSENO";
    if (situacije.length > 0) return "U_REALIZACIJI";
    return "IZDATO";
  }

  /** Finalizuje predračun - predat klijentu, zaključan za sve izmjene i izuzet iz kaskadnog preračunavanja. */
  async izdaj(id: string) {
    await this.ensureExists(id);
    await this.prisma.predracun.update({ where: { id }, data: { status: "IZDAT" } });
    return this.findOne(id);
  }

  /** Vraća izdat predračun u status "u izradi" - ponovo postaje editabilan i prati cijene resursa. */
  async vratiUIzradu(id: string) {
    await this.ensureExists(id);
    await this.prisma.predracun.update({ where: { id }, data: { status: "NACRT" } });
    return this.findOne(id);
  }

  async addStavka(predracunId: string, dto: CreateStavkaDto, maxStavki?: number) {
    const predracun = await this.ensureExists(predracunId);
    this.ensureEditable(predracun);

    // Pozicije iz normativa dohvati odmah i spriječi dvostruko dodavanje iste
    // pozicije (duplikat ima prioritet nad porukom o limitu). Ručne stavke nemaju
    // ovo ograničenje jer su slobodan unos.
    const normativ = dto.rucnaStavka
      ? null
      : await this.normativiService.getBySifra(
          dto.normativSifra ??
            ((): never => {
              throw new BadRequestException("Šifra normativa je obavezna.");
            })(),
        );
    if (normativ) {
      const vecDodana = await this.prisma.stavkaPredracuna.findFirst({
        where: { predracunId, normativId: normativ.id },
        select: { id: true },
      });
      if (vecDodana) {
        throw new BadRequestException(
          "Ova pozicija je već dodana u predračun. Promijenite količinu postojeće stavke umjesto ponovnog dodavanja.",
        );
      }
    }

    if (maxStavki !== undefined) {
      const brojStavki = await this.prisma.stavkaPredracuna.count({ where: { predracunId } });
      if (brojStavki >= maxStavki) {
        throw new HttpException(
          `Besplatna verzija dozvoljava najviše ${maxStavki} pozicija po predračunu. Za neograničen broj pozicija potrebna je pretplata.`,
          HttpStatus.PAYMENT_REQUIRED,
        );
      }
    }

    const kolicina = dto.kolicina;
    const maxRb = await this.prisma.stavkaPredracuna.aggregate({
      where: { predracunId },
      _max: { rb: true },
    });
    const rb = (maxRb._max.rb ?? 0) + 1;

    if (dto.rucnaStavka) {
      if (!dto.opis || !dto.jedinica || !dto.grupaRadova || !dto.jedinicnaCijena) {
        throw new BadRequestException(
          "Za ručnu stavku su obavezni opis, jedinica mjere, grupa radova i jedinična cijena.",
        );
      }
      const ukupno = this.obracun.izracunajUkupnoStavke(kolicina, dto.jedinicnaCijena);
      await this.prisma.stavkaPredracuna.create({
        data: {
          predracunId,
          rb,
          sifra: dto.sifra ?? "RUČNO",
          opis: dto.opis,
          jedinica: dto.jedinica,
          grupaRadova: dto.grupaRadova,
          kolicina,
          jedinicnaCijena: dto.jedinicnaCijena,
          ukupno,
          rucnaStavka: true,
          koeficijent: predracun.koeficijent.toString(),
        },
      });
    } else if (normativ) {
      // normativ je već dohvaćen i provjeren na duplikat iznad.
      const analiza = this.obracun.izracunajAnalizuCijene(
        normativ.stavke.map((s) => ({
          tip: s.resurs.tip,
          utrosak: s.utrosak,
          cijena: s.resurs.cijena,
        })),
        predracun.koeficijent.toString(),
      );
      const ukupno = this.obracun.izracunajUkupnoStavke(kolicina, analiza.jedinicnaCijena);
      await this.prisma.stavkaPredracuna.create({
        data: {
          predracunId,
          normativId: normativ.id,
          rb,
          sifra: normativ.sifra,
          opis: sastaviOpisPozicije(normativ.poglavlje, normativ.grupe, normativ.naziv),
          jedinica: normativ.jedinica,
          grupaRadova: normativ.grupaRadova,
          kolicina,
          jedinicnaCijena: analiza.jedinicnaCijena,
          ukupno,
          rucnaStavka: false,
          koeficijent: predracun.koeficijent.toString(),
          trosakMaterijal: analiza.materijal,
          trosakRad: analiza.rad,
          trosakMasine: analiza.masine,
        },
      });
    }

    return this.findOne(predracunId);
  }

  async updateStavka(predracunId: string, stavkaId: string, dto: UpdateStavkaDto) {
    const predracun = await this.ensureExists(predracunId);
    this.ensureEditable(predracun);
    const stavka = await this.prisma.stavkaPredracuna.findFirst({
      where: { id: stavkaId, predracunId },
    });
    if (!stavka) {
      throw new NotFoundException("Stavka nije pronađena.");
    }
    if (dto.jedinicnaCijena !== undefined && !stavka.rucnaStavka) {
      throw new BadRequestException(
        "Jedinična cijena pozicije iz normativa se ne mijenja ručno - izmijenite količinu.",
      );
    }

    const kolicina = dto.kolicina ?? stavka.kolicina.toString();
    const jedinicnaCijena = dto.jedinicnaCijena ?? stavka.jedinicnaCijena.toString();
    const ukupno = this.obracun.izracunajUkupnoStavke(kolicina, jedinicnaCijena);

    await this.prisma.stavkaPredracuna.update({
      where: { id: stavkaId },
      data: { kolicina, jedinicnaCijena, ukupno },
    });

    return this.findOne(predracunId);
  }

  async removeStavka(predracunId: string, stavkaId: string) {
    const predracun = await this.ensureExists(predracunId);
    this.ensureEditable(predracun);
    const stavka = await this.prisma.stavkaPredracuna.findFirst({
      where: { id: stavkaId, predracunId },
    });
    if (!stavka) {
      throw new NotFoundException("Stavka nije pronađena.");
    }
    await this.prisma.stavkaPredracuna.delete({ where: { id: stavkaId } });
    return this.findOne(predracunId);
  }

  async reorderStavke(predracunId: string, dto: ReorderStavkeDto) {
    const predracun = await this.ensureExists(predracunId);
    this.ensureEditable(predracun);
    const postojeceIds = new Set(
      (await this.prisma.stavkaPredracuna.findMany({ where: { predracunId }, select: { id: true } })).map(
        (s) => s.id,
      ),
    );
    for (const s of dto.stavke) {
      if (!postojeceIds.has(s.id)) {
        throw new BadRequestException(`Stavka ${s.id} ne pripada ovom predračunu.`);
      }
    }
    await this.prisma.$transaction(
      dto.stavke.map((s) => this.prisma.stavkaPredracuna.update({ where: { id: s.id }, data: { rb: s.rb } })),
    );
    return this.findOne(predracunId);
  }

  /** Vraća sirov predračun (sa Decimal poljima) - koristi ga npr. export modul. */
  async getRawForExport(id: string) {
    const predracun = await this.prisma.predracun.findUnique({
      where: { id },
      include: {
        stavke: {
          orderBy: { rb: "asc" },
          include: { normativ: { select: { naziv: true, poglavlje: true, grupe: true } } },
        },
      },
    });
    if (!predracun) {
      throw new NotFoundException(`Predračun nije pronađen.`);
    }
    return predracun;
  }

  /**
   * Kaskadno preračunava jediničnu cijenu/raščlanu/ukupno za sve pozicije iz normativa
   * (ne ručne stavke) koje koriste neki od datih resursa, u svim predračunima koji su
   * još uvijek "u izradi" (NACRT). Izdati predračuni (IZDAT) se namjerno isključuju -
   * njihove cijene su zaključane u trenutku izdavanja klijentu.
   */
  async preracunajStavkeZaResurse(
    resursIds: string[],
  ): Promise<{ azuriranoStavki: number; azuriranoPredracuna: number }> {
    if (resursIds.length === 0) {
      return { azuriranoStavki: 0, azuriranoPredracuna: 0 };
    }

    const stavkeNormativa = await this.prisma.stavkaNormativa.findMany({
      where: { resursId: { in: resursIds } },
      select: { normativId: true },
      distinct: ["normativId"],
    });
    const normativIds = stavkeNormativa.map((s) => s.normativId);
    if (normativIds.length === 0) {
      return { azuriranoStavki: 0, azuriranoPredracuna: 0 };
    }

    const stavke = await this.prisma.stavkaPredracuna.findMany({
      where: {
        normativId: { in: normativIds },
        rucnaStavka: false,
        predracun: { status: "NACRT" },
      },
      include: {
        normativ: { include: { stavkeNormativa: { include: { resurs: true } } } },
      },
    });

    if (stavke.length === 0) {
      return { azuriranoStavki: 0, azuriranoPredracuna: 0 };
    }

    const azuriranjaStavki = stavke.map((s) => {
      const analiza = this.obracun.izracunajAnalizuCijene(
        s.normativ!.stavkeNormativa.map((sn) => ({
          tip: sn.resurs.tip,
          utrosak: sn.utrosak.toString(),
          cijena: sn.resurs.cijena.toString(),
        })),
        s.koeficijent.toString(),
      );
      const ukupno = this.obracun.izracunajUkupnoStavke(s.kolicina.toString(), analiza.jedinicnaCijena);
      return this.prisma.stavkaPredracuna.update({
        where: { id: s.id },
        data: {
          jedinicnaCijena: analiza.jedinicnaCijena,
          trosakMaterijal: analiza.materijal,
          trosakRad: analiza.rad,
          trosakMasine: analiza.masine,
          ukupno,
        },
      });
    });

    const pogodjeniPredracunIds = Array.from(new Set(stavke.map((s) => s.predracunId)));
    const azuriranjaPredracuna = pogodjeniPredracunIds.map((id) =>
      this.prisma.predracun.update({ where: { id }, data: {} }),
    );

    await this.prisma.$transaction([...azuriranjaStavki, ...azuriranjaPredracuna]);

    return { azuriranoStavki: stavke.length, azuriranoPredracuna: pogodjeniPredracunIds.length };
  }

  /** Dohvata predračun ili baca 404 - koristi ga i SituacijeService. */
  async ensureExists(id: string) {
    const predracun = await this.prisma.predracun.findUnique({ where: { id } });
    if (!predracun) {
      throw new NotFoundException(`Predračun nije pronađen.`);
    }
    return predracun;
  }

  private ensureEditable(predracun: Predracun) {
    if (predracun.status === "IZDAT") {
      throw new BadRequestException(
        "Predračun je izdat i zaključan za izmjene. Vratite ga u izradu da biste nastavili uređivanje.",
      );
    }
  }

  /** Suprotno od ensureEditable - situacije se prave samo za izdate predračune. */
  ensureIzdat(predracun: Predracun) {
    if (predracun.status !== "IZDAT") {
      throw new BadRequestException(
        "Situacije se mogu praviti samo za izdate predračune - izdajte predračun prije kreiranja situacije.",
      );
    }
  }

  /** Koristi JavniPredracuniController da spriječi pristup firminim predračunima preko javnih ruta. */
  ensureJavni(predracun: Predracun) {
    if (!predracun.javni) {
      throw new NotFoundException(`Predračun nije pronađen.`);
    }
  }

  private toResponseDto(
    predracun: Predracun & {
      stavke: (StavkaPredracuna & {
        normativ?: { naziv: string; poglavlje: string | null; grupe: string | null } | null;
      })[];
    },
  ) {
    const stavkeDto = predracun.stavke.map((s) => ({
      id: s.id,
      rb: s.rb,
      normativId: s.normativId,
      sifra: s.sifra,
      opis: s.opis,
      /** Operacija (list hijerarhije) + poglavlje/grupa - za dvoredni prikaz u tabeli. */
      operacija: s.normativ?.naziv ?? null,
      poglavlje: s.normativ?.poglavlje ?? null,
      grupe: s.normativ?.grupe ?? null,
      jedinica: s.jedinica,
      grupaRadova: s.grupaRadova,
      kolicina: s.kolicina.toString(),
      jedinicnaCijena: s.jedinicnaCijena.toString(),
      ukupno: s.ukupno.toString(),
      rucnaStavka: s.rucnaStavka,
      analiza: s.rucnaStavka
        ? null
        : {
            materijal: s.trosakMaterijal?.toString() ?? "0.00",
            rad: s.trosakRad?.toString() ?? "0.00",
            masine: s.trosakMasine?.toString() ?? "0.00",
            direktniTrosak: this.obracun
              .round2(
                new Decimal(s.trosakMaterijal?.toString() ?? "0")
                  .plus(s.trosakRad?.toString() ?? "0")
                  .plus(s.trosakMasine?.toString() ?? "0"),
              )
              .toFixed(2),
            koeficijent: s.koeficijent.toString(),
            jedinicnaCijena: s.jedinicnaCijena.toString(),
          },
    }));

    const grupeMap = new Map<string, typeof stavkeDto>();
    for (const s of stavkeDto) {
      const lista = grupeMap.get(s.grupaRadova) ?? [];
      lista.push(s);
      grupeMap.set(s.grupaRadova, lista);
    }
    const grupe = Array.from(grupeMap.entries()).map(([grupaRadova, stavke]) => ({
      grupaRadova,
      stavke,
      meduzbir: this.obracun.izracunajMeduzbirGrupe(stavke),
    }));

    const totals = this.obracun.izracunajTotals(stavkeDto);

    return {
      id: predracun.id,
      broj: predracun.broj,
      nazivObjekta: predracun.nazivObjekta,
      investitor: predracun.investitor,
      datum: predracun.datum,
      koeficijent: predracun.koeficijent.toString(),
      status: predracun.status,
      javni: predracun.javni,
      avansProcenat: predracun.avansProcenat?.toString() ?? null,
      garancijaProcenat: predracun.garancijaProcenat?.toString() ?? null,
      updatedAt: predracun.updatedAt,
      stavke: stavkeDto,
      grupe,
      totals,
    };
  }
}
