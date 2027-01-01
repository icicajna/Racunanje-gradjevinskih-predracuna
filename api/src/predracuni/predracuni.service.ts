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
import { PredracunResponse } from "./predracun-response";

// Početni koeficijent (režija+dobit) za novi predračun: 1.075 = +7,5% na
// direktni trošak. Korisnik ga kasnije može promijeniti u zaglavlju.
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

/**
 * Centralni servis za predračune i njihove stavke. Ovdje je sva logika:
 * kreiranje i numeracija, dodavanje/izmjena/brisanje/preuređivanje stavki,
 * zaključavanje izdatih predračuna i kaskadno preračunavanje kad se promijeni
 * cijena resursa. Koristi ga i firmini i javni kontroler, te export i situacije.
 */
@Injectable()
export class PredracuniService {
  constructor(
    private readonly prisma: PrismaService, // baza
    private readonly normativiService: NormativiService, // dohvat pozicija iz šifarnika
    private readonly obracun: ObracunService, // matematika cijena/PDV-a
  ) {}

  /**
   * `javni` razlikuje firmine predračune (brojani "PR-YYYY-NNN", vidljivi u
   * firminoj listi) od javnih - napravljenih bez prijave radi poređenja cijena
   * (brojani "IZR-YYYY-NNN", posebno brojanje, nikad u firminoj listi).
   */
  async create(dto: CreatePredracunDto, javni = false) {
    const godina = new Date().getFullYear();
    const prefiks = javni ? "IZR" : "PR";
    // Sljedeći redni broj u godini = koliko ih već ima + 1 (brojano odvojeno za
    // javne i firmine). Npr. treći firmin u 2026. -> "PR-2026-003".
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

  // Puni predračun sa svim stavkama (poredanim po rb) i, za normativne stavke,
  // podacima iz šifarnika (naziv/poglavlje/grupa) radi dvorednog prikaza u tabeli.
  // toResponseDto onda sve to pretvori u oblik koji frontend koristi.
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

  // Izmjena zaglavlja predračuna (naziv objekta, investitor, datum, koeficijent,
  // avans/garancija). Dozvoljeno samo dok nije izdat. Spread "...(uslov && {polje})"
  // znači: upiši polje SAMO ako je stiglo u zahtjevu - ostala ostaju netaknuta.
  async update(id: string, dto: UpdatePredracunDto) {
    const predracun = await this.ensureExists(id);
    this.ensureEditable(predracun);
    await this.prisma.predracun.update({
      where: { id },
      data: {
        ...(dto.nazivObjekta !== undefined && { nazivObjekta: dto.nazivObjekta }),
        ...(dto.investitor !== undefined && { investitor: dto.investitor }),
        ...(dto.investitorAdresa !== undefined && { investitorAdresa: dto.investitorAdresa }),
        ...(dto.investitorId !== undefined && { investitorId: dto.investitorId }),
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
    // Ako je stavka iz normativa (nije ručna), dohvati je po šifri. Mala IIFE
    // funkcija "(): never" služi samo da baci grešku ako šifra fali, a da izraz
    // ?? i dalje bude validan TypeScript.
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
    // Novi redni broj = najveći postojeći rb + 1 (stavka ide na kraj liste).
    const maxRb = await this.prisma.stavkaPredracuna.aggregate({
      where: { predracunId },
      _max: { rb: true },
    });
    const rb = (maxRb._max.rb ?? 0) + 1;

    // Dvije vrste stavki: RUČNA (korisnik sam upisuje opis i cijenu) ili
    // NORMATIVNA (cijena se izračuna iz utrošaka resursa × njihovih cijena).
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

  // Izmjena jedne stavke (količina i, samo za ručne, jedinična cijena).
  // findFirst s { id, predracunId } ujedno provjerava da stavka pripada baš
  // ovom predračunu (sigurnost). Kod normativnih se cijena ne dira ručno -
  // ona dolazi iz obračuna; mijenja se samo količina.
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

    // Uzmi nove vrijednosti ako su stigle, inače zadrži postojeće, pa preračunaj ukupno.
    const kolicina = dto.kolicina ?? stavka.kolicina.toString();
    const jedinicnaCijena = dto.jedinicnaCijena ?? stavka.jedinicnaCijena.toString();
    const ukupno = this.obracun.izracunajUkupnoStavke(kolicina, jedinicnaCijena);

    await this.prisma.stavkaPredracuna.update({
      where: { id: stavkaId },
      data: { kolicina, jedinicnaCijena, ukupno },
    });

    return this.findOne(predracunId);
  }

  // Brisanje stavke (uz istu provjeru pripadnosti i mogućnosti izmjene).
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

  // Preuređivanje redoslijeda stavki (povlačenjem gore/dolje u tabeli). Frontend
  // pošalje novi rb za svaku stavku. Prvo provjerimo da svi id-evi zaista pripadaju
  // ovom predračunu, pa sve izmjene izvršimo kao JEDNU transakciju ($transaction)
  // - ili prođu sve ili nijedna, da redoslijed nikad ne ostane napola promijenjen.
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

    // 1) Koji normativi uopšte koriste ove resurse? (distinct da se ne ponavljaju)
    const stavkeNormativa = await this.prisma.stavkaNormativa.findMany({
      where: { resursId: { in: resursIds } },
      select: { normativId: true },
      distinct: ["normativId"],
    });
    const normativIds = stavkeNormativa.map((s) => s.normativId);
    if (normativIds.length === 0) {
      return { azuriranoStavki: 0, azuriranoPredracuna: 0 };
    }

    // 2) Nađi sve stavke predračuna koje koriste te normative, a NISU ručne i
    //    pripadaju predračunu "u izradi" (izdati su zaključani).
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

    // 3) Za svaku takvu stavku iznova izračunaj cijenu po trenutnim cijenama
    //    resursa (ne izvršavamo odmah - pravimo listu update operacija).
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

    // 4) "Pipni" svaki pogođeni predračun praznim update-om samo da mu se osvježi
    //    updatedAt (da izbije na vrh liste i da se zna da je preračunat).
    const pogodjeniPredracunIds = Array.from(new Set(stavke.map((s) => s.predracunId)));
    const azuriranjaPredracuna = pogodjeniPredracunIds.map((id) =>
      this.prisma.predracun.update({ where: { id }, data: {} }),
    );

    // 5) Sve izmjene (stavke + predračuni) u jednoj transakciji - sve ili ništa.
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

  // Čuvar: baca grešku ako je predračun izdat (zaključan). Zove se prije svake izmjene.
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

  // Pretvara zapis iz baze (s Decimal/Date poljima) u oblik koji frontend koristi:
  // - Decimal -> string (tačnost), analiza cijene za normativne stavke,
  // - stavke grupisane po "grupaRadova" uz međuzbir svake grupe,
  // - ukupni iznosi (bez PDV-a, PDV, sa PDV-om).
  private toResponseDto(
    predracun: Predracun & {
      stavke: (StavkaPredracuna & {
        normativ?: { naziv: string; poglavlje: string | null; grupe: string | null } | null;
      })[];
    },
  ): PredracunResponse {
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

    // Grupiši stavke po grupi radova (Map: naziv grupe -> njene stavke), pa za
    // svaku grupu izračunaj međuzbir. Ovako frontend/PDF prikazuju radove po grupama.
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
      investitorAdresa: predracun.investitorAdresa ?? null,
      investitorId: predracun.investitorId ?? null,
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
