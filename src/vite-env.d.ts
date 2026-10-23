/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DEMO_MODE?: string; // 'true' muestra el botón de reiniciar demo
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
