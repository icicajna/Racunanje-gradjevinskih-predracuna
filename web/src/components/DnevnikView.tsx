// DnevnikView — ekran "Građevinski dnevnik" za jedan predračun/gradilište.
// Preslikava zvanični obrazac građevinskog dnevnika: zaglavlje (naslovne stranice
// s podacima o gradilištu - izvođač, dozvola, nadzor, datumi) + hronološku listu
// dnevnih listova (vrijeme, temperature, radna snaga, opis radova, upis nadzora,
// potpisi). PDF izvoz vraća dokument u izgledu obrasca.
import { useState } from "react";
import {
  ArrowLeft,
  BookText,
  Building2,
  FileText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDatum, datumZaInput } from "@/lib/format";
import { api } from "@/api/client";
import {
  useDnevnikMutations,
  useDnevnikQuery,
  useDnevnikZaglavljeMutation,
  useDnevnikZaglavljeQuery,
} from "@/hooks/useDnevnik";
import type { DnevnikZaglavljeDto, PredracunDto } from "@/api/types";

interface DnevnikViewProps {
  predracun: PredracunDto;
  onNazad: () => void;
}

// Početno/prazno stanje forme za novi dnevni list. Datum se predpopuni na danas.
const PRAZNA_FORMA = {
  datum: datumZaInput(new Date()),
  vremenskiUslovi: "",
  temperaturaZraka: "",
  vodostaj: "",
  temperaturaGradiva: "",
  brojRadnika: "",
  radnaSnaga: "",
  mehanizacija: "",
  opisRadova: "",
  materijalIsporucen: "",
  upisNadzora: "",
  napomena: "",
  potpisVoditelj: "",
  potpisNadzor: "",
};

interface ZaglavljeForma {
  izvodjacNaziv: string;
  izvodjacAdresa: string;
  izvodjacOIB: string;
  investitorAdresa: string;
  gradjevinaOpis: string;
  dozvolaKlasa: string;
  dozvolaUrbroj: string;
  dozvolaDatum: string;
  odgovornaOsobaIme: string;
  odgovornaOsobaAkt: string;
  nadzorniInzenjeri: { ime: string; akt: string }[];
  glavniNadzorniIme: string;
  glavniNadzorniAkt: string;
  nadzorFirmaNaziv: string;
  nadzorFirmaOIB: string;
  prijavaPocetka: string;
  pocetakRadova: string;
  zavrsetakRadova: string;
}

// Pretvara zaglavlje iz baze (DTO) u stanje forme (sva polja stringovi, datumi u
// YYYY-MM-DD). Za listu nadzornih inženjera uvijek ostavi bar jedan prazan red.
function zaglavljeUFormu(z: DnevnikZaglavljeDto | null | undefined): ZaglavljeForma {
  const nadzor =
    z?.nadzorniInzenjeri && z.nadzorniInzenjeri.length > 0
      ? z.nadzorniInzenjeri.map((n) => ({ ime: n.ime ?? "", akt: n.akt ?? "" }))
      : [{ ime: "", akt: "" }];
  return {
    izvodjacNaziv: z?.izvodjacNaziv ?? "",
    izvodjacAdresa: z?.izvodjacAdresa ?? "",
    izvodjacOIB: z?.izvodjacOIB ?? "",
    investitorAdresa: z?.investitorAdresa ?? "",
    gradjevinaOpis: z?.gradjevinaOpis ?? "",
    dozvolaKlasa: z?.dozvolaKlasa ?? "",
    dozvolaUrbroj: z?.dozvolaUrbroj ?? "",
    dozvolaDatum: z?.dozvolaDatum ? datumZaInput(z.dozvolaDatum) : "",
    odgovornaOsobaIme: z?.odgovornaOsobaIme ?? "",
    odgovornaOsobaAkt: z?.odgovornaOsobaAkt ?? "",
    nadzorniInzenjeri: nadzor,
    glavniNadzorniIme: z?.glavniNadzorniIme ?? "",
    glavniNadzorniAkt: z?.glavniNadzorniAkt ?? "",
    nadzorFirmaNaziv: z?.nadzorFirmaNaziv ?? "",
    nadzorFirmaOIB: z?.nadzorFirmaOIB ?? "",
    prijavaPocetka: z?.prijavaPocetka ? datumZaInput(z.prijavaPocetka) : "",
    pocetakRadova: z?.pocetakRadova ? datumZaInput(z.pocetakRadova) : "",
    zavrsetakRadova: z?.zavrsetakRadova ? datumZaInput(z.zavrsetakRadova) : "",
  };
}

export function DnevnikView({ predracun, onNazad }: DnevnikViewProps) {
  // Učitavanje dnevnih listova + zaglavlja za ovaj predračun + mutacije.
  const { data: unosi, isLoading } = useDnevnikQuery(predracun.id);
  const { data: zaglavlje } = useDnevnikZaglavljeQuery(predracun.id);
  const { create, remove } = useDnevnikMutations(predracun.id);
  const sacuvajZaglavlje = useDnevnikZaglavljeMutation(predracun.id);

  const [open, setOpen] = useState(false); // dijalog za novi dnevni list
  const [forma, setForma] = useState(PRAZNA_FORMA);
  const [zagOpen, setZagOpen] = useState(false); // dijalog za zaglavlje
  const [zagForma, setZagForma] = useState<ZaglavljeForma>(() => zaglavljeUFormu(null));

  // Brisati se smije samo najnoviji unos (dnevnik je pouzdan hronološki zapis).
  const najnoviji = unosi && unosi.length > 0 ? unosi[0] : null;

  // Slanje dnevnog lista: prazna polja -> undefined, temperature/broj -> broj.
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate({
      datum: forma.datum,
      vremenskiUslovi: forma.vremenskiUslovi || undefined,
      temperaturaZraka: forma.temperaturaZraka ? Number(forma.temperaturaZraka) : undefined,
      vodostaj: forma.vodostaj || undefined,
      temperaturaGradiva: forma.temperaturaGradiva ? Number(forma.temperaturaGradiva) : undefined,
      brojRadnika: forma.brojRadnika ? Number(forma.brojRadnika) : undefined,
      radnaSnaga: forma.radnaSnaga || undefined,
      mehanizacija: forma.mehanizacija || undefined,
      opisRadova: forma.opisRadova,
      materijalIsporucen: forma.materijalIsporucen || undefined,
      upisNadzora: forma.upisNadzora || undefined,
      napomena: forma.napomena || undefined,
      potpisVoditelj: forma.potpisVoditelj || undefined,
      potpisNadzor: forma.potpisNadzor || undefined,
    });
    setForma(PRAZNA_FORMA);
    setOpen(false);
  }

  // Otvori dijalog zaglavlja: napuni formu trenutnim podacima iz baze.
  function otvoriZaglavlje() {
    setZagForma(zaglavljeUFormu(zaglavlje));
    setZagOpen(true);
  }

  // Slanje zaglavlja. Skalarne stringove šaljemo kakvi jesu (i prazne - da se
  // brisanje sačuva); datume samo ako su popunjeni (backend prazno tretira kao
  // obrisano); listu nadzora čistimo od praznih redova.
  function handleZaglavljeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const z = zagForma;
    sacuvajZaglavlje.mutate(
      {
        izvodjacNaziv: z.izvodjacNaziv,
        izvodjacAdresa: z.izvodjacAdresa,
        izvodjacOIB: z.izvodjacOIB,
        investitorAdresa: z.investitorAdresa,
        gradjevinaOpis: z.gradjevinaOpis,
        dozvolaKlasa: z.dozvolaKlasa,
        dozvolaUrbroj: z.dozvolaUrbroj,
        odgovornaOsobaIme: z.odgovornaOsobaIme,
        odgovornaOsobaAkt: z.odgovornaOsobaAkt,
        glavniNadzorniIme: z.glavniNadzorniIme,
        glavniNadzorniAkt: z.glavniNadzorniAkt,
        nadzorFirmaNaziv: z.nadzorFirmaNaziv,
        nadzorFirmaOIB: z.nadzorFirmaOIB,
        nadzorniInzenjeri: z.nadzorniInzenjeri.filter(
          (n) => n.ime.trim() || n.akt.trim(),
        ),
        ...(z.dozvolaDatum ? { dozvolaDatum: z.dozvolaDatum } : {}),
        ...(z.prijavaPocetka ? { prijavaPocetka: z.prijavaPocetka } : {}),
        ...(z.pocetakRadova ? { pocetakRadova: z.pocetakRadova } : {}),
        ...(z.zavrsetakRadova ? { zavrsetakRadova: z.zavrsetakRadova } : {}),
      },
      { onSuccess: () => setZagOpen(false) },
    );
  }

  // Pomoćne funkcije za uređivanje liste nadzornih inženjera u formi.
  function promijeniNadzor(i: number, polje: "ime" | "akt", v: string) {
    setZagForma((f) => ({
      ...f,
      nadzorniInzenjeri: f.nadzorniInzenjeri.map((n, idx) =>
        idx === i ? { ...n, [polje]: v } : n,
      ),
    }));
  }
  function dodajNadzor() {
    setZagForma((f) => ({ ...f, nadzorniInzenjeri: [...f.nadzorniInzenjeri, { ime: "", akt: "" }] }));
  }
  function ukloniNadzor(i: number) {
    setZagForma((f) => ({
      ...f,
      nadzorniInzenjeri:
        f.nadzorniInzenjeri.length > 1
          ? f.nadzorniInzenjeri.filter((_, idx) => idx !== i)
          : [{ ime: "", akt: "" }],
    }));
  }

  // Da li zaglavlje ima ijedan popunjen podatak (za prikaz sažetka vs. poziva).
  const imaZaglavlje =
    !!zaglavlje &&
    Object.entries(zaglavlje).some(
      ([k, v]) => k !== "id" && k !== "predracunId" && v != null && v !== "" &&
        (!Array.isArray(v) || v.length > 0),
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onNazad}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Nazad na predračun
          </Button>
          <h2 className="text-lg font-semibold">Građevinski dnevnik - {predracun.broj}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={otvoriZaglavlje}>
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Zaglavlje
          </Button>
          <Button variant="outline" asChild>
            <a href={api.dnevnik.exportPdfUrl(predracun.id)} target="_blank" rel="noopener noreferrer">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Izvoz u PDF
            </a>
          </Button>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novi list
          </Button>
        </div>
      </div>

      {/* Sažetak zaglavlja (naslovne stranice obrasca) */}
      <div className="rounded-lg border bg-card p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Podaci o gradilištu (zaglavlje)</h3>
          <Button variant="ghost" size="sm" onClick={otvoriZaglavlje}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Uredi
          </Button>
        </div>
        {imaZaglavlje ? (
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <SazetakPolje label="Izvođač" value={zaglavlje?.izvodjacNaziv} />
            <SazetakPolje label="Investitor" value={predracun.investitor} />
            <SazetakPolje
              label="Građevina"
              value={zaglavlje?.gradjevinaOpis || predracun.nazivObjekta}
            />
            <SazetakPolje
              label="Građevinska dozvola"
              value={[zaglavlje?.dozvolaKlasa, zaglavlje?.dozvolaUrbroj].filter(Boolean).join(" · ")}
            />
            <SazetakPolje label="Odgovorna osoba" value={zaglavlje?.odgovornaOsobaIme} />
            <SazetakPolje label="Glavni nadzorni inženjer" value={zaglavlje?.glavniNadzorniIme} />
            <SazetakPolje
              label="Početak radova"
              value={zaglavlje?.pocetakRadova ? formatDatum(zaglavlje.pocetakRadova) : ""}
            />
            <SazetakPolje
              label="Završetak radova"
              value={zaglavlje?.zavrsetakRadova ? formatDatum(zaglavlje.zavrsetakRadova) : ""}
            />
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            Zaglavlje još nije popunjeno. Kliknite „Uredi" da unesete izvođača, dozvolu, nadzor i
            datume - oni čine naslovne stranice zvaničnog obrasca.
          </p>
        )}
      </div>

      {/* Dijalog: novi dnevni list */}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setForma(PRAZNA_FORMA);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Novi list u dnevnik</DialogTitle>
              <DialogDescription>
                Jedna dnevna stranica građevinskog dnevnika. Obavezan je samo opis radova.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Polje id="dn-datum" label="Datum">
                <Input
                  id="dn-datum"
                  type="date"
                  required
                  value={forma.datum}
                  onChange={(e) => setForma((f) => ({ ...f, datum: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-vrijeme" label="Vremenski uvjeti">
                <Input
                  id="dn-vrijeme"
                  value={forma.vremenskiUslovi}
                  onChange={(e) => setForma((f) => ({ ...f, vremenskiUslovi: e.target.value }))}
                  placeholder="Npr. Sunčano"
                />
              </Polje>
              <Polje id="dn-tzrak" label="Temperatura zraka (°C)">
                <Input
                  id="dn-tzrak"
                  type="number"
                  step="0.1"
                  value={forma.temperaturaZraka}
                  onChange={(e) => setForma((f) => ({ ...f, temperaturaZraka: e.target.value }))}
                  placeholder="Npr. 18.5"
                />
              </Polje>
              <Polje id="dn-vodostaj" label="Vodostaj (m)">
                <Input
                  id="dn-vodostaj"
                  value={forma.vodostaj}
                  onChange={(e) => setForma((f) => ({ ...f, vodostaj: e.target.value }))}
                  placeholder="Npr. - ili 1,20"
                />
              </Polje>
              <Polje id="dn-tgradivo" label="Temperatura gradiva (°C)">
                <Input
                  id="dn-tgradivo"
                  type="number"
                  step="0.1"
                  value={forma.temperaturaGradiva}
                  onChange={(e) => setForma((f) => ({ ...f, temperaturaGradiva: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-radnici" label="Broj radnika (ukupno)">
                <Input
                  id="dn-radnici"
                  type="number"
                  min="0"
                  value={forma.brojRadnika}
                  onChange={(e) => setForma((f) => ({ ...f, brojRadnika: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-snaga" label="Radna snaga (struktura zaposlenika)" sirina="col-span-2">
                <Textarea
                  id="dn-snaga"
                  value={forma.radnaSnaga}
                  onChange={(e) => setForma((f) => ({ ...f, radnaSnaga: e.target.value }))}
                  placeholder="Npr. 2 zidara, 1 tesar, 3 pomoćna radnika"
                />
              </Polje>
              <Polje id="dn-strojevi" label="Strojevi / mehanizacija" sirina="col-span-2">
                <Textarea
                  id="dn-strojevi"
                  value={forma.mehanizacija}
                  onChange={(e) => setForma((f) => ({ ...f, mehanizacija: e.target.value }))}
                  placeholder="Npr. bager, kran, mješalica"
                />
              </Polje>
              <Polje id="dn-opis" label="Upis osobe koja vodi dnevnik (opis radova)" sirina="col-span-2">
                <Textarea
                  id="dn-opis"
                  required
                  className="min-h-[120px]"
                  value={forma.opisRadova}
                  onChange={(e) => setForma((f) => ({ ...f, opisRadova: e.target.value }))}
                  placeholder="Opis izvedenih radova tog dana"
                />
              </Polje>
              <Polje id="dn-materijal" label="Isporučen materijal" sirina="col-span-2">
                <Input
                  id="dn-materijal"
                  value={forma.materijalIsporucen}
                  onChange={(e) => setForma((f) => ({ ...f, materijalIsporucen: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-nadzor" label="Upis nadzornog inženjera i drugih osoba" sirina="col-span-2">
                <Textarea
                  id="dn-nadzor"
                  value={forma.upisNadzora}
                  onChange={(e) => setForma((f) => ({ ...f, upisNadzora: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-napomena" label="Napomena" sirina="col-span-2">
                <Input
                  id="dn-napomena"
                  value={forma.napomena}
                  onChange={(e) => setForma((f) => ({ ...f, napomena: e.target.value }))}
                />
              </Polje>
              <Polje id="dn-potpis-v" label="Potpis: odgovorna osoba (voditelj)">
                <Input
                  id="dn-potpis-v"
                  value={forma.potpisVoditelj}
                  onChange={(e) => setForma((f) => ({ ...f, potpisVoditelj: e.target.value }))}
                  placeholder="Ime i prezime"
                />
              </Polje>
              <Polje id="dn-potpis-n" label="Potpis: nadzorni inženjer">
                <Input
                  id="dn-potpis-n"
                  value={forma.potpisNadzor}
                  onChange={(e) => setForma((f) => ({ ...f, potpisNadzor: e.target.value }))}
                  placeholder="Ime i prezime"
                />
              </Polje>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={create.isPending}>
                Dodaj list
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dijalog: zaglavlje (naslovne stranice obrasca) */}
      <Dialog open={zagOpen} onOpenChange={setZagOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleZaglavljeSubmit}>
            <DialogHeader>
              <DialogTitle>Zaglavlje dnevnika</DialogTitle>
              <DialogDescription>
                Naslovne stranice zvaničnog obrasca - podaci o gradilištu. Naziv objekta i investitor
                se preuzimaju s predračuna.
              </DialogDescription>
            </DialogHeader>

            <h4 className="mt-2 text-sm font-semibold">Izvođač</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Polje id="z-izv-naziv" label="Naziv / ime" sirina="col-span-2">
                <Input
                  id="z-izv-naziv"
                  value={zagForma.izvodjacNaziv}
                  onChange={(e) => setZagForma((f) => ({ ...f, izvodjacNaziv: e.target.value }))}
                />
              </Polje>
              <Polje id="z-izv-adr" label="Adresa / sjedište">
                <Input
                  id="z-izv-adr"
                  value={zagForma.izvodjacAdresa}
                  onChange={(e) => setZagForma((f) => ({ ...f, izvodjacAdresa: e.target.value }))}
                />
              </Polje>
              <Polje id="z-izv-oib" label="OIB / ID broj">
                <Input
                  id="z-izv-oib"
                  value={zagForma.izvodjacOIB}
                  onChange={(e) => setZagForma((f) => ({ ...f, izvodjacOIB: e.target.value }))}
                />
              </Polje>
            </div>

            <h4 className="mt-4 text-sm font-semibold">Investitor i građevina</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Polje id="z-inv-adr" label="Adresa investitora" sirina="col-span-2">
                <Input
                  id="z-inv-adr"
                  value={zagForma.investitorAdresa}
                  onChange={(e) => setZagForma((f) => ({ ...f, investitorAdresa: e.target.value }))}
                  placeholder={`Investitor: ${predracun.investitor || "-"}`}
                />
              </Polje>
              <Polje
                id="z-gradjevina"
                label="Građevina / dio građevine / mjesto građenja"
                sirina="col-span-2"
              >
                <Input
                  id="z-gradjevina"
                  value={zagForma.gradjevinaOpis}
                  onChange={(e) => setZagForma((f) => ({ ...f, gradjevinaOpis: e.target.value }))}
                  placeholder={predracun.nazivObjekta || "Naziv i lokacija"}
                />
              </Polje>
            </div>

            <h4 className="mt-4 text-sm font-semibold">Građevinska dozvola</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Polje id="z-doz-klasa" label="KLASA">
                <Input
                  id="z-doz-klasa"
                  value={zagForma.dozvolaKlasa}
                  onChange={(e) => setZagForma((f) => ({ ...f, dozvolaKlasa: e.target.value }))}
                />
              </Polje>
              <Polje id="z-doz-urbroj" label="URBROJ">
                <Input
                  id="z-doz-urbroj"
                  value={zagForma.dozvolaUrbroj}
                  onChange={(e) => setZagForma((f) => ({ ...f, dozvolaUrbroj: e.target.value }))}
                />
              </Polje>
              <Polje id="z-doz-datum" label="Datum izdavanja">
                <Input
                  id="z-doz-datum"
                  type="date"
                  value={zagForma.dozvolaDatum}
                  onChange={(e) => setZagForma((f) => ({ ...f, dozvolaDatum: e.target.value }))}
                />
              </Polje>
            </div>

            <h4 className="mt-4 text-sm font-semibold">
              Odgovorna osoba koja vodi građenje
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Polje id="z-odg-ime" label="Ime i prezime">
                <Input
                  id="z-odg-ime"
                  value={zagForma.odgovornaOsobaIme}
                  onChange={(e) => setZagForma((f) => ({ ...f, odgovornaOsobaIme: e.target.value }))}
                />
              </Polje>
              <Polje id="z-odg-akt" label="Akt o imenovanju">
                <Input
                  id="z-odg-akt"
                  value={zagForma.odgovornaOsobaAkt}
                  onChange={(e) => setZagForma((f) => ({ ...f, odgovornaOsobaAkt: e.target.value }))}
                />
              </Polje>
            </div>

            <h4 className="mt-4 text-sm font-semibold">Stručni nadzor</h4>
            <div className="space-y-2">
              {zagForma.nadzorniInzenjeri.map((n, i) => (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor={`z-nadzor-ime-${i}`} className="text-xs">
                      Nadzorni inženjer {i + 1}
                    </Label>
                    <Input
                      id={`z-nadzor-ime-${i}`}
                      value={n.ime}
                      onChange={(e) => promijeniNadzor(i, "ime", e.target.value)}
                      placeholder="Ime i prezime"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor={`z-nadzor-akt-${i}`} className="text-xs">
                      Akt o imenovanju
                    </Label>
                    <Input
                      id={`z-nadzor-akt-${i}`}
                      value={n.akt}
                      onChange={(e) => promijeniNadzor(i, "akt", e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 text-destructive hover:text-destructive"
                    aria-label="Ukloni nadzornog inženjera"
                    onClick={() => ukloniNadzor(i)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={dodajNadzor}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Dodaj nadzornog inženjera
              </Button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Polje id="z-gl-ime" label="Glavni nadzorni inženjer">
                <Input
                  id="z-gl-ime"
                  value={zagForma.glavniNadzorniIme}
                  onChange={(e) => setZagForma((f) => ({ ...f, glavniNadzorniIme: e.target.value }))}
                />
              </Polje>
              <Polje id="z-gl-akt" label="Akt o imenovanju (glavni)">
                <Input
                  id="z-gl-akt"
                  value={zagForma.glavniNadzorniAkt}
                  onChange={(e) => setZagForma((f) => ({ ...f, glavniNadzorniAkt: e.target.value }))}
                />
              </Polje>
              <Polje id="z-nf-naziv" label="Nadzor - naziv firme / osobe">
                <Input
                  id="z-nf-naziv"
                  value={zagForma.nadzorFirmaNaziv}
                  onChange={(e) => setZagForma((f) => ({ ...f, nadzorFirmaNaziv: e.target.value }))}
                />
              </Polje>
              <Polje id="z-nf-oib" label="Nadzor - OIB / ID broj">
                <Input
                  id="z-nf-oib"
                  value={zagForma.nadzorFirmaOIB}
                  onChange={(e) => setZagForma((f) => ({ ...f, nadzorFirmaOIB: e.target.value }))}
                />
              </Polje>
            </div>

            <h4 className="mt-4 text-sm font-semibold">Građenje / izvođenje radova</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Polje id="z-prijava" label="Prijava početka">
                <Input
                  id="z-prijava"
                  type="date"
                  value={zagForma.prijavaPocetka}
                  onChange={(e) => setZagForma((f) => ({ ...f, prijavaPocetka: e.target.value }))}
                />
              </Polje>
              <Polje id="z-pocetak" label="Početak">
                <Input
                  id="z-pocetak"
                  type="date"
                  value={zagForma.pocetakRadova}
                  onChange={(e) => setZagForma((f) => ({ ...f, pocetakRadova: e.target.value }))}
                />
              </Polje>
              <Polje id="z-zavrsetak" label="Završetak">
                <Input
                  id="z-zavrsetak"
                  type="date"
                  value={zagForma.zavrsetakRadova}
                  onChange={(e) => setZagForma((f) => ({ ...f, zavrsetakRadova: e.target.value }))}
                />
              </Polje>
            </div>

            <DialogFooter className="mt-4">
              <Button type="submit" disabled={sacuvajZaglavlje.isPending}>
                Sačuvaj zaglavlje
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {!isLoading && unosi?.length === 0 && (
        <div className="rounded-lg border bg-card p-10 text-center text-sm text-muted-foreground">
          <BookText className="mx-auto mb-2 h-6 w-6 text-muted-foreground" aria-hidden="true" />
          Još nema dnevnih listova. Dodajte prvi iznad.
        </div>
      )}

      <div className="space-y-3">
        {unosi?.map((u) => (
          <div key={u.id} className="rounded-lg border bg-card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {u.listBroj != null && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
                    List {u.listBroj}
                  </span>
                )}
                <span className="font-semibold">{formatDatum(u.datum)}</span>
                <span className="text-muted-foreground">- {u.autor}</span>
              </div>
              {najnoviji?.id === u.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  aria-label="Obriši list"
                  onClick={() => remove.mutate(u.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>

            {/* Uvjeti (vrijeme / temperature / vodostaj) */}
            <dl className="mb-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
              <Detalj label="Vremenski uvjeti" value={u.vremenskiUslovi} />
              <Detalj label="Temp. zraka" value={u.temperaturaZraka ? `${u.temperaturaZraka} °C` : null} />
              <Detalj label="Vodostaj" value={u.vodostaj} />
              <Detalj
                label="Temp. gradiva"
                value={u.temperaturaGradiva ? `${u.temperaturaGradiva} °C` : null}
              />
            </dl>

            <p className="whitespace-pre-line text-sm">{u.opisRadova}</p>

            <dl className="mt-2 space-y-1 text-xs text-muted-foreground">
              {(u.radnaSnaga || u.brojRadnika != null) && (
                <RedDetalj
                  label="Radna snaga"
                  value={[u.brojRadnika != null ? `${u.brojRadnika} radnika` : null, u.radnaSnaga]
                    .filter(Boolean)
                    .join(" - ")}
                />
              )}
              {u.mehanizacija && <RedDetalj label="Strojevi" value={u.mehanizacija} />}
              {u.materijalIsporucen && <RedDetalj label="Isporučen materijal" value={u.materijalIsporucen} />}
              {u.upisNadzora && <RedDetalj label="Upis nadzora" value={u.upisNadzora} />}
              {u.napomena && <RedDetalj label="Napomena" value={u.napomena} />}
              {(u.potpisVoditelj || u.potpisNadzor) && (
                <RedDetalj
                  label="Potpisi"
                  value={[
                    u.potpisVoditelj ? `voditelj: ${u.potpisVoditelj}` : null,
                    u.potpisNadzor ? `nadzor: ${u.potpisNadzor}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />
              )}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}

// Jedno polje forme (labela + kontrola). sirina npr. "col-span-2" za cijeli red.
function Polje({
  id,
  label,
  sirina = "",
  children,
}: {
  id: string;
  label: string;
  sirina?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${sirina}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

// Polje sažetka zaglavlja - prikaže se samo ako ima vrijednost.
function SazetakPolje({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

// Kratki detalj u mreži uvjeta (inline labela + vrijednost); prazno se ne prikazuje.
function Detalj({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="inline font-medium">{label}: </dt>
      <dd className="inline">{value}</dd>
    </div>
  );
}

// Detalj u redu (labela + vrijednost), za duže tekstualne vrijednosti.
function RedDetalj({ label, value }: { label: string; value: string }) {
  return (
    <div className="whitespace-pre-line">
      <span className="font-medium">{label}: </span>
      <span>{value}</span>
    </div>
  );
}
