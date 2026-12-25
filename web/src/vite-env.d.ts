/// <reference types="vite/client" />

// Tipovi za Vite varijable okruženja (import.meta.env). Ovdje deklarišemo naše
// vlastite VITE_* varijable da ih TypeScript prepozna - VITE_API_URL je adresa API-ja.
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
