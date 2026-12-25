// LandingPage — javna početna/marketinška stranica (ruta "/").
// Objašnjava šta alat radi i vodi posjetioca u jedan od dva toka:
//  - "Napravite predračun" (/izracunaj) — besplatan javni alat bez prijave,
//  - "Prijava za zaposlenike" (/prijava) — ulaz za firme.
// Sadržaj je statičan: nizovi KORACI i MOGUCNOSTI se renderuju u sekcijama ispod.
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calculator,
  FileSpreadsheet,
  FolderKanban,
  HardHat,
  Layers,
  Newspaper,
  Receipt,
  Search,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroIlustracija } from "@/components/HeroIlustracija";

// Tri koraka "Kako radi" — prikazani kao numerisane kartice u sekciji ispod.
const KORACI = [
  {
    icon: Search,
    naslov: "Izaberite radove iz normativa",
    opis:
      "Pretražite stavke po šifri ili nazivu - zemljani, betonski, armirački, zidarski i drugi radovi, grupisani kao u pravom predračunu.",
  },
  {
    icon: Calculator,
    naslov: "Cijena se računa automatski",
    opis:
      "Sistem obračuna utrošak materijala, rada i mašina po svakoj stavci i primijeni koeficijent režije i dobiti - bez ručnog sabiranja.",
  },
  {
    icon: FileSpreadsheet,
    naslov: "Preuzmite i uporedite",
    opis:
      "Izvezite gotov predračun u PDF ili Excel i uporedite ga sa ponudom izvođača prije nego što potpišete ugovor.",
  },
];

// Ključne mogućnosti alata ("Šta dobijate") — kartice u sekciji ispod.
const MOGUCNOSTI = [
  {
    icon: Layers,
    naslov: "Normativi utroška",
    opis: "Materijal, rad i mašine po svakoj poziciji - ne samo jedinična cijena iz glave.",
  },
  {
    icon: Wallet,
    naslov: "Ažurne cijene resursa",
    opis: "Prosječne tržišne cijene materijala, rada i mašina na jednom mjestu.",
  },
  {
    icon: Receipt,
    naslov: "Situacije i avans",
    opis: "Za firme: privremene i okončana situacija, praćenje avansa i garancije.",
  },
  {
    icon: FolderKanban,
    naslov: "Pregled projekata",
    opis: "Firma vidi sve svoje predračune na jednom mjestu, od ponude do realizacije.",
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b bg-card/95 px-6 py-4 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <HardHat className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate text-base font-semibold tracking-tight sm:text-lg">
            <span className="sm:hidden">Predračun</span>
            <span className="hidden sm:inline">Predračun građevinskih radova</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="icon" className="sm:hidden" aria-label="Korisne informacije">
            <Link to="/informacije">
              <Newspaper className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/informacije">Korisne informacije</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/prijava">Prijava za zaposlenike</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/izracunaj">
              Napravite predračun
              <ArrowRight className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b bg-gradient-to-b from-primary/5 to-transparent px-6 py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
            <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
              <span className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                Besplatan alat za procjenu troškova gradnje
              </span>
              <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
                Saznajte tačnu cijenu gradnje prije nego potpišete ugovor
              </h1>
              <p className="max-w-xl text-pretty text-muted-foreground sm:text-lg">
                Izradite predračun na osnovu stvarnih građevinskih normativa - utroška materijala,
                rada i mašina po svakoj poziciji - umjesto procjene napamet.
              </p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link to="/izracunaj">
                    Napravite predračun besplatno
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/prijava">Prijava za zaposlenike</Link>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Bez registracije za samostalnu procjenu - rezultat preuzimate odmah u PDF-u ili Excelu.
              </p>
            </div>

            <div className="mx-auto w-full max-w-sm lg:max-w-none">
              <HeroIlustracija className="h-auto w-full" />
            </div>
          </div>
        </section>

        {/* Dva puta - segmentacija publike */}
        <section className="px-6 py-14">
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-7">
              <Calculator className="h-8 w-8 text-primary" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-semibold">Za pojedince</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Napravite vlastiti predračun i uporedite ga sa ponudom izvođača - bez prijave i
                  bez obaveza.
                </p>
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>- Uvid u prosječne cijene materijala, rada i mašina</li>
                <li>- Izvoz u PDF i Excel na kraju</li>
              </ul>
              <Button asChild variant="outline" className="mt-auto w-full">
                <Link to="/izracunaj">Napravite predračun</Link>
              </Button>
            </div>

            <div className="flex flex-col gap-4 rounded-xl border bg-card p-7">
              <HardHat className="h-8 w-8 text-primary" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-semibold">Za firme</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vodite predračune, situacije i cijene resursa za sve projekte vaše firme na
                  jednom mjestu.
                </p>
              </div>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>- Izdavanje predračuna i privremene/okončana situacija</li>
                <li>- Pregled svih projekata firme</li>
              </ul>
              <Button asChild className="mt-auto w-full">
                <Link to="/prijava">Prijava</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Kako radi */}
        <section className="border-y bg-muted/30 px-6 py-14">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl font-semibold tracking-tight">Kako radi</h2>
            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
              {KORACI.map((korak, i) => (
                <div key={korak.naslov} className="flex flex-col items-center gap-3 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <korak.icon className="h-6 w-6 text-primary" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold">
                    {i + 1}. {korak.naslov}
                  </h3>
                  <p className="text-sm text-muted-foreground">{korak.opis}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mogucnosti */}
        <section className="px-6 py-14">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-center text-2xl font-semibold tracking-tight">Šta dobijate</h2>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {MOGUCNOSTI.map((m) => (
                <div key={m.naslov} className="rounded-lg border bg-card p-5">
                  <m.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-semibold">{m.naslov}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{m.opis}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Zavrsni CTA */}
        <section className="border-t px-6 py-14">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">Spremni da provjerite cijenu?</h2>
            <p className="text-muted-foreground">
              Besplatno, bez registracije - gotov predračun preuzimate za nekoliko minuta.
            </p>
            <Button asChild size="lg">
              <Link to="/izracunaj">
                Napravite predračun
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card px-6 py-8 text-center">
        <p className="text-xs text-muted-foreground">Predračun građevinskih radova</p>
      </footer>
    </div>
  );
}
