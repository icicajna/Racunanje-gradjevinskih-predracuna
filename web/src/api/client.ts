import type {
  AzuriranjeCijeneRezultat,
  ClanakDto,
  CreateDnevnikUnosInput,
  CreateRacunInput,
  CreateSituacijaInput,
  DnevnikUnosDto,
  NormativDetalji,
  NormativSearchRezultat,
  StabloCvor,
  PredracunDto,
  PredracunListItemDto,
  RacunDto,
  ResursDto,
  SituacijaDto,
  StatusPredracuna,
  UpdateRacunInput,
  UvozCijenaRezultat,
  ZaposlenikDto,
} from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const jeFormData = options?.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: jeFormData ? options?.headers : { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    let poruka = "Greška prilikom komunikacije sa serverom.";
    try {
      const body = await res.json();
      poruka = body.poruka ?? poruka;
    } catch {
      // ignoriši - koristi podrazumijevanu poruku
    }
    throw new ApiError(res.status, poruka);
  }
  if (res.status === 204) return undefined as T;
  // Neki endpointi vraćaju 200 s PRAZNIM tijelom kad nema podatka (npr.
  // /predracuni/najnoviji kad još nema nijednog predračuna). res.json() bi na
  // praznom tijelu bacio grešku, pa prazno tijelo tretiramo kao null.
  const tekst = await res.text();
  return (tekst ? JSON.parse(tekst) : null) as T;
}

export const api = {
  searchNormativi: (q: string) =>
    request<NormativSearchRezultat[]>(`/normativi/search?q=${encodeURIComponent(q)}`),

  // Hijerarhijski pregled (drill-down)
  normativiVrste: () => request<StabloCvor[]>(`/normativi/stablo/vrste`),
  normativiPoglavlja: (vrsta: string) =>
    request<StabloCvor[]>(`/normativi/stablo/poglavlja?vrsta=${encodeURIComponent(vrsta)}`),
  normativiGrupe: (vrsta: string, poglavlje: string) =>
    request<StabloCvor[]>(
      `/normativi/stablo/grupe?vrsta=${encodeURIComponent(vrsta)}&poglavlje=${encodeURIComponent(poglavlje)}`,
    ),
  normativiOperacije: (vrsta: string, poglavlje: string, grupe: string) =>
    request<NormativSearchRezultat[]>(
      `/normativi/stablo/operacije?vrsta=${encodeURIComponent(vrsta)}&poglavlje=${encodeURIComponent(poglavlje)}&grupe=${encodeURIComponent(grupe)}`,
    ),

  getNormativ: (sifra: string) => request<NormativDetalji>(`/normativi/${encodeURIComponent(sifra)}`),

  getNajnovijiPredracun: () => request<PredracunDto | null>(`/predracuni/najnoviji`),

  getPredracun: (id: string) => request<PredracunDto>(`/predracuni/${id}`),

  listPredracuni: (status?: StatusPredracuna) =>
    request<PredracunListItemDto[]>(`/predracuni${status ? `?status=${status}` : ""}`),

  createPredracun: () =>
    request<PredracunDto>(`/predracuni`, { method: "POST", body: JSON.stringify({}) }),

  updatePredracun: (
    id: string,
    data: Partial<{
      nazivObjekta: string;
      investitor: string;
      datum: string;
      koeficijent: string;
      avansProcenat: string;
      garancijaProcenat: string;
    }>,
  ) => request<PredracunDto>(`/predracuni/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  addStavkaIzNormativa: (predracunId: string, normativSifra: string, kolicina: string) =>
    request<PredracunDto>(`/predracuni/${predracunId}/stavke`, {
      method: "POST",
      body: JSON.stringify({ normativSifra, kolicina }),
    }),

  addRucnaStavka: (
    predracunId: string,
    data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string },
  ) =>
    request<PredracunDto>(`/predracuni/${predracunId}/stavke`, {
      method: "POST",
      body: JSON.stringify({ ...data, rucnaStavka: true }),
    }),

  updateStavka: (
    predracunId: string,
    stavkaId: string,
    data: Partial<{ kolicina: string; jedinicnaCijena: string }>,
  ) =>
    request<PredracunDto>(`/predracuni/${predracunId}/stavke/${stavkaId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  removeStavka: (predracunId: string, stavkaId: string) =>
    request<PredracunDto>(`/predracuni/${predracunId}/stavke/${stavkaId}`, { method: "DELETE" }),

  reorderStavke: (predracunId: string, stavke: { id: string; rb: number }[]) =>
    request<PredracunDto>(`/predracuni/${predracunId}/stavke/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ stavke }),
    }),

  exportPdfUrl: (predracunId: string) => `${API_URL}/predracuni/${predracunId}/export/pdf`,
  exportExcelUrl: (predracunId: string) => `${API_URL}/predracuni/${predracunId}/export/excel`,

  izdajPredracun: (predracunId: string) =>
    request<PredracunDto>(`/predracuni/${predracunId}/izdaj`, { method: "PATCH" }),

  vratiUIzraduPredracun: (predracunId: string) =>
    request<PredracunDto>(`/predracuni/${predracunId}/vrati-u-izradu`, { method: "PATCH" }),

  listResursi: () => request<ResursDto[]>(`/resursi`),

  updateResursCijena: (id: string, data: { cijena: string; izvorCijene?: string }) =>
    request<AzuriranjeCijeneRezultat>(`/resursi/${id}/cijena`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  uvozCijena: (fajl: File) => {
    const forma = new FormData();
    forma.append("fajl", fajl);
    return request<UvozCijenaRezultat>(`/resursi/uvoz`, { method: "POST", body: forma });
  },

  exportResursiUrl: () => `${API_URL}/resursi/izvoz`,

  listSituacije: (predracunId: string) =>
    request<SituacijaDto[]>(`/predracuni/${predracunId}/situacije`),

  getSituacija: (id: string) => request<SituacijaDto>(`/situacije/${id}`),

  createSituacija: (predracunId: string, data: CreateSituacijaInput) =>
    request<SituacijaDto>(`/predracuni/${predracunId}/situacije`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteSituacija: (id: string) => request<void>(`/situacije/${id}`, { method: "DELETE" }),

  exportSituacijaPdfUrl: (id: string) => `${API_URL}/situacije/${id}/export/pdf`,

  racuni: {
    listZaPredracun: (predracunId: string) => request<RacunDto[]>(`/predracuni/${predracunId}/racuni`),
    create: (situacijaId: string, data: CreateRacunInput) =>
      request<RacunDto>(`/situacije/${situacijaId}/racuni`, { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: UpdateRacunInput) =>
      request<RacunDto>(`/racuni/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    exportPdfUrl: (id: string) => `${API_URL}/racuni/${id}/export/pdf`,
  },

  dnevnik: {
    listZaPredracun: (predracunId: string) =>
      request<DnevnikUnosDto[]>(`/predracuni/${predracunId}/dnevnik`),
    create: (predracunId: string, data: CreateDnevnikUnosInput) =>
      request<DnevnikUnosDto>(`/predracuni/${predracunId}/dnevnik`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    remove: (id: string) => request<void>(`/dnevnik/${id}`, { method: "DELETE" }),
  },

  auth: {
    prijava: (email: string, lozinka: string) =>
      request<ZaposlenikDto>(`/auth/prijava`, { method: "POST", body: JSON.stringify({ email, lozinka }) }),
    odjava: () => request<{ poruka: string }>(`/auth/odjava`, { method: "POST" }),
    ja: () => request<ZaposlenikDto>(`/auth/ja`),
    promijeniLozinku: (staraLozinka: string, novaLozinka: string) =>
      request<{ poruka: string }>(`/auth/promijeni-lozinku`, {
        method: "POST",
        body: JSON.stringify({ staraLozinka, novaLozinka }),
      }),
  },

  zaposlenici: {
    list: () => request<ZaposlenikDto[]>(`/zaposlenici`),
    create: (data: { email: string; lozinka: string; ime: string }) =>
      request<ZaposlenikDto>(`/zaposlenici`, { method: "POST", body: JSON.stringify(data) }),
  },

  clanci: {
    list: () => request<ClanakDto[]>(`/clanci`),
    get: (id: string) => request<ClanakDto>(`/clanci/${id}`),
  },

  /** Javni predračuni (bez prijave) - za samostalnu izradu i poređenje cijena. */
  javni: {
    createPredracun: () =>
      request<PredracunDto>(`/javni/predracuni`, { method: "POST", body: JSON.stringify({}) }),

    getPredracun: (id: string) => request<PredracunDto>(`/javni/predracuni/${id}`),

    updatePredracun: (
      id: string,
      data: Partial<{ nazivObjekta: string; investitor: string; datum: string; koeficijent: string }>,
    ) => request<PredracunDto>(`/javni/predracuni/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

    addStavkaIzNormativa: (predracunId: string, normativSifra: string, kolicina: string) =>
      request<PredracunDto>(`/javni/predracuni/${predracunId}/stavke`, {
        method: "POST",
        body: JSON.stringify({ normativSifra, kolicina }),
      }),

    addRucnaStavka: (
      predracunId: string,
      data: { opis: string; jedinica: string; grupaRadova: string; kolicina: string; jedinicnaCijena: string },
    ) =>
      request<PredracunDto>(`/javni/predracuni/${predracunId}/stavke`, {
        method: "POST",
        body: JSON.stringify({ ...data, rucnaStavka: true }),
      }),

    updateStavka: (
      predracunId: string,
      stavkaId: string,
      data: Partial<{ kolicina: string; jedinicnaCijena: string }>,
    ) =>
      request<PredracunDto>(`/javni/predracuni/${predracunId}/stavke/${stavkaId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),

    removeStavka: (predracunId: string, stavkaId: string) =>
      request<PredracunDto>(`/javni/predracuni/${predracunId}/stavke/${stavkaId}`, { method: "DELETE" }),

    reorderStavke: (predracunId: string, stavke: { id: string; rb: number }[]) =>
      request<PredracunDto>(`/javni/predracuni/${predracunId}/stavke/reorder`, {
        method: "PATCH",
        body: JSON.stringify({ stavke }),
      }),

    exportPdfUrl: (predracunId: string) => `${API_URL}/javni/predracuni/${predracunId}/export/pdf`,
    exportExcelUrl: (predracunId: string) => `${API_URL}/javni/predracuni/${predracunId}/export/excel`,
  },
};
