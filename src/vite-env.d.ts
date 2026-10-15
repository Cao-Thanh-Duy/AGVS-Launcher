/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Phiên bản Launcher, Vite lấy từ package.json lúc build (vite.config.ts → define) */
declare const __APP_VERSION__: string;
