/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origen de la API si se publica en otro dominio (por defecto, el mismo origen). */
  readonly VITE_API_ORIGEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
