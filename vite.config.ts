import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react(), {
      name: 'inline-deployment-recovery',
      transformIndexHtml: {
        order: 'pre',
        handler: html => html.replace('/*__NOCHARGE_DEPLOYMENT_RECOVERY__*/', readFileSync(new URL('./scripts/deployment-recovery-browser.js', import.meta.url), 'utf8')),
      },
    }],
    server: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
      manifest: true,
      rollupOptions: {
        output: {
          onlyExplicitManualChunks: true,
          manualChunks(id) {
            // Split authored catalog data at real module boundaries, not by
            // raising the warning limit. Engines retain their dynamic imports.
            if (/\/src\/content\/teacher-printables\.ts$/.test(id)) return 'catalog-teacher';
            if (/\/src\/content\/(printables|printable-expansion|empty-category-printables|logic-printables)\.(ts|json)$/.test(id)) return 'catalog-printables';
            if (/\/src\/content\/(arcade-batch|arcade-batch-one|arcade-phase4c|arcade-spatial)\.ts$/.test(id)) return 'catalog-arcade';
            if (/\/src\/content\/(entries|new-tools|phase3b-tools)\.ts$/.test(id)) return 'catalog-tools';
          },
        },
      },
    },
  };
});
