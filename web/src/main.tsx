import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import App from "./App";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { JavniAlat } from "./pages/JavniAlat";
import { InformacijeLista } from "./pages/InformacijeLista";
import { ClanakDetalj } from "./pages/ClanakDetalj";
import { ZasticenaRuta } from "./components/ZasticenaRuta";
import "./styles/index.css";

// Ulazna tačka frontenda. Ovdje se cijela React aplikacija "zakači" na stranicu
// i omota u providere koje svi dijelovi koriste: React Query (keš podataka s
// servera), Router (adrese/stranice) i Toaster (iskačuće poruke).

// React Query klijent: pamti odgovore API-ja i upravlja osvježavanjem.
// retry:1 = jedan ponovni pokušaj na grešku; refetchOnWindowFocus:false =
// ne osvježava automatski svaki put kad se korisnik vrati u tab.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

// Pronađi <div id="root"> u HTML-u i u njega iscrtaj aplikaciju.
ReactDOM.createRoot(document.getElementById("root")!).render(
  // StrictMode = React-ova dodatna provjera grešaka u razvoju (ne utiče na produkciju).
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {/* Mapa adresa -> koja se stranica prikazuje. Javne stranice su gore; */}
        {/* /aplikacija/* je privatni dio (ZasticenaRuta tjera na prijavu ako nisi prijavljen). */}
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/prijava" element={<LoginPage />} />
          <Route path="/izracunaj" element={<JavniAlat />} />
          <Route path="/informacije" element={<InformacijeLista />} />
          <Route path="/informacije/:id" element={<ClanakDetalj />} />
          <Route
            path="/aplikacija/*"
            element={
              <ZasticenaRuta>
                <App />
              </ZasticenaRuta>
            }
          />
        </Routes>
      </BrowserRouter>
      {/* Globalni prikazivač "toast" poruka (uspjeh/greška) u gornjem desnom uglu. */}
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  </React.StrictMode>,
);
