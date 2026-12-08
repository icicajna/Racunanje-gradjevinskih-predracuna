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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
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
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  </React.StrictMode>,
);
