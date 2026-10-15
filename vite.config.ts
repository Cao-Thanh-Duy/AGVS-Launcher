import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import pkg from './package.json' with { type: 'json' };

// Tauri dev: cổng cố định 1420 (khớp build.devUrl trong src-tauri/tauri.conf.json)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Giữ đồng bộ với "paths" trong tsconfig.app.json
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    // Rust tự build lại src-tauri, Vite không cần theo dõi
    watch: { ignored: ['**/src-tauri/**'] },
  },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  build: { target: 'chrome120', sourcemap: false },
});
