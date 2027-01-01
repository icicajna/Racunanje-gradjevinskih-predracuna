import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Building2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { usePostavkeFirmeQuery, usePostavkeFirmeMutation } from "@/hooks/usePostavkeFirme";
import { porukaGreske } from "@/hooks/useAuth";
import type { UpsertPostavkeFirmeInput } from "@/api/types";

// Ekran "Postavke firme": podaci izdavača koji se štampaju u zaglavlju i podnožju
// računa (naziv, adresa, žiro račun, ID/PDV broj, kontakt, potpisnik, podnožje).
// Popunjava se jednom; koristi ga PDF izvoz računa.

interface PostavkeFirmeViewProps {
  onNazad: () => void;
}

const PRAZNO: UpsertPostavkeFirmeInput = {
  naziv: "",
  djelatnost: "",
  adresa: "",
  postanskiGrad: "",
  telefon: "",
  fax: "",
  mobitel: "",
  email: "",
  web: "",
  ziroRacun: "",
  idBroj: "",
  pdvBroj: "",
  sastavioZadano: "",
  podnozje: "",
};

export function PostavkeFirmeView({ onNazad }: PostavkeFirmeViewProps) {
  const { data, isLoading } = usePostavkeFirmeQuery();
  const spasi = usePostavkeFirmeMutation();
  const [forma, setForma] = useState<UpsertPostavkeFirmeInput>(PRAZNO);

  // Kad stignu podaci sa servera, napuni formu (null -> prazan string).
  useEffect(() => {
    if (data) {
      setForma({
        naziv: data.naziv ?? "",
        djelatnost: data.djelatnost ?? "",
        adresa: data.adresa ?? "",
        postanskiGrad: data.postanskiGrad ?? "",
        telefon: data.telefon ?? "",
        fax: data.fax ?? "",
        mobitel: data.mobitel ?? "",
        email: data.email ?? "",
        web: data.web ?? "",
        ziroRacun: data.ziroRacun ?? "",
        idBroj: data.idBroj ?? "",
        pdvBroj: data.pdvBroj ?? "",
        sastavioZadano: data.sastavioZadano ?? "",
        podnozje: data.podnozje ?? "",
      });
    }
  }, [data]);

  function postavi<K extends keyof UpsertPostavkeFirmeInput>(kljuc: K, vrijednost: string) {
    setForma((f) => ({ ...f, [kljuc]: vrijednost }));
  }

  function posalji(e: React.FormEvent) {
    e.preventDefault();
    spasi.mutate(forma, {
      onSuccess: () => toast.success("Postavke firme su sačuvane."),
      onError: (err) => toast.error(porukaGreske(err)),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onNazad}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Nazad na predračun
        </Button>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Building2 className="h-5 w-5 text-primary" aria-hidden="true" />
          Postavke firme
        </h2>
      </div>

      <p className="text-sm text-muted-foreground">
        Ovi podaci se štampaju u zaglavlju i podnožju računa (izdavač). Popunite ih jednom; mogu se mijenjati bilo kada.
      </p>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <form onSubmit={posalji} className="space-y-6">
          <section className="rounded-lg border bg-card p-5" aria-label="Osnovni podaci">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Osnovni podaci</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Polje id="naziv" labela="Naziv firme" vrijednost={forma.naziv!} onChange={(v) => postavi("naziv", v)} placeholder="Npr. Gradnja d.o.o." />
              <Polje id="djelatnost" labela="Djelatnost (podnaslov)" vrijednost={forma.djelatnost!} onChange={(v) => postavi("djelatnost", v)} placeholder="Npr. za građevinarstvo i usluge" />
              <Polje id="adresa" labela="Adresa (ulica i broj)" vrijednost={forma.adresa!} onChange={(v) => postavi("adresa", v)} placeholder="Npr. Zmaja od Bosne 4" />
              <Polje id="postanskiGrad" labela="Poštanski broj i grad" vrijednost={forma.postanskiGrad!} onChange={(v) => postavi("postanskiGrad", v)} placeholder="Npr. 71000 Sarajevo" />
            </div>
          </section>

          <section className="rounded-lg border bg-card p-5" aria-label="Kontakt">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Kontakt</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Polje id="telefon" labela="Telefon" vrijednost={forma.telefon!} onChange={(v) => postavi("telefon", v)} />
              <Polje id="fax" labela="Fax" vrijednost={forma.fax!} onChange={(v) => postavi("fax", v)} />
              <Polje id="mobitel" labela="Mobitel" vrijednost={forma.mobitel!} onChange={(v) => postavi("mobitel", v)} />
              <Polje id="email" labela="E-mail" vrijednost={forma.email!} onChange={(v) => postavi("email", v)} />
              <Polje id="web" labela="Web" vrijednost={forma.web!} onChange={(v) => postavi("web", v)} placeholder="www.primjer.ba" />
            </div>
          </section>

          <section className="rounded-lg border bg-card p-5" aria-label="Fiskalni podaci">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Fiskalni podaci</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Polje id="ziroRacun" labela="Žiro račun (IBAN + banka)" vrijednost={forma.ziroRacun!} onChange={(v) => postavi("ziroRacun", v)} />
              <Polje id="idBroj" labela="ID broj" vrijednost={forma.idBroj!} onChange={(v) => postavi("idBroj", v)} />
              <Polje id="pdvBroj" labela="PDV broj" vrijednost={forma.pdvBroj!} onChange={(v) => postavi("pdvBroj", v)} />
            </div>
          </section>

          <section className="rounded-lg border bg-card p-5" aria-label="Potpis i podnožje">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Potpis i podnožje</h3>
            <div className="space-y-4">
              <Polje id="sastavioZadano" labela="Sastavio (ime za račun)" vrijednost={forma.sastavioZadano!} onChange={(v) => postavi("sastavioZadano", v)} placeholder="Npr. ime osobe koja sastavlja račun" />
              <div className="space-y-1.5">
                <Label htmlFor="podnozje">Podnožje računa (npr. sudski registar, temeljni kapital)</Label>
                <Textarea
                  id="podnozje"
                  rows={3}
                  value={forma.podnozje!}
                  onChange={(e) => postavi("podnozje", e.target.value)}
                  placeholder="Tekst koji se štampa na dnu računa (više redova je dozvoljeno)."
                />
              </div>
            </div>
          </section>

          <Button type="submit" disabled={spasi.isPending}>
            <Save className="h-4 w-4" aria-hidden="true" />
            Sačuvaj postavke
          </Button>
        </form>
      )}
    </div>
  );
}

// Malo polje: labela + input. Izdvojeno da forma bude kraća i dosljedna.
function Polje({
  id,
  labela,
  vrijednost,
  onChange,
  placeholder,
}: {
  id: string;
  labela: string;
  vrijednost: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{labela}</Label>
      <Input id={id} value={vrijednost} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
