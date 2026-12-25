// Hookovi za resurse (cjenovnik): čitanje liste, izmjena pojedinačne cijene i
// uvoz cjenovnika iz fajla. Pošto promjena cijene preračuna i predračune,
// poruke korisniku jasno kažu koliko je stavki/predračuna dirnuto.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/api/client";
import type { AzuriranjeCijeneRezultat, UvozCijenaRezultat } from "@/api/types";

function porukaGreske(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Došlo je do neočekivane greške. Pokušajte ponovo.";
}

// Sastavlja poruku o preračunavanju uz pravilan oblik riječi (jednina/množina).
function porukaPreracunavanja(r: { azuriranoStavki: number; azuriranoPredracuna: number }): string {
  if (r.azuriranoStavki === 0) return "Cijena je ažurirana.";
  return `Cijena je ažurirana. Preračunato ${r.azuriranoStavki} ${
    r.azuriranoStavki === 1 ? "pozicija" : "pozicije"
  } u ${r.azuriranoPredracuna} ${r.azuriranoPredracuna === 1 ? "predračunu" : "predračuna"} (izdati predračuni nisu mijenjani).`;
}

export function useResursiQuery() {
  return useQuery({
    queryKey: ["resursi"],
    queryFn: () => api.listResursi(),
  });
}

// Nakon promjene cijene označi keširane podatke "zastarjelim" da se ponovo
// dohvate: listu resursa i SVE predračune (predicate hvata sve ključeve koji
// počinju sa "predracun"), jer su im se iznosi mogli promijeniti.
function invalidirajNakonCijene(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["resursi"] });
  qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === "predracun" });
}

export function useResursiMutations() {
  const qc = useQueryClient();

  const updateCijena = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { cijena: string; izvorCijene?: string } }) =>
      api.updateResursCijena(id, data),
    onSuccess: (rezultat: AzuriranjeCijeneRezultat) => {
      invalidirajNakonCijene(qc);
      toast.success(porukaPreracunavanja(rezultat));
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  const uvozCijena = useMutation({
    mutationFn: (fajl: File) => api.uvozCijena(fajl),
    onSuccess: (rezultat: UvozCijenaRezultat) => {
      invalidirajNakonCijene(qc);
      const dijelovi = [`Ažurirano ${rezultat.azurirano} cijena.`];
      if (rezultat.azuriranoStavki > 0) {
        dijelovi.push(
          `Preračunato ${rezultat.azuriranoStavki} pozicija u ${rezultat.azuriranoPredracuna} predračuna.`,
        );
      }
      if (rezultat.nepoznateSifre.length > 0) {
        dijelovi.push(`Nepoznate šifre: ${rezultat.nepoznateSifre.join(", ")}.`);
      }
      if (rezultat.greske.length > 0) {
        dijelovi.push(`${rezultat.greske.length} redova sa greškom.`);
      }
      const poruka = dijelovi.join(" ");
      if (rezultat.nepoznateSifre.length > 0 || rezultat.greske.length > 0) {
        toast.warning(poruka);
      } else {
        toast.success(poruka);
      }
    },
    onError: (e) => toast.error(porukaGreske(e)),
  });

  return { updateCijena, uvozCijena };
}
