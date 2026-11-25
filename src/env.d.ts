/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_FORM_ENDPOINT?: string;
  readonly PUBLIC_REG_FORCE_OPEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
