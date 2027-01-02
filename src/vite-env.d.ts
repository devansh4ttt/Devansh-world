/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string;
  readonly VITE_CONTACT_EMAIL?: string;
  readonly VITE_ENABLE_GLB_MODEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
