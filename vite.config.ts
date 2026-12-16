import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let buildId = process.env.GITHUB_SHA ?? '';
  if (!/^[a-f0-9]{7,40}$/i.test(buildId)) {
    try { buildId = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { buildId = 'unknown'; }
  }
  if (!/^[a-f0-9]{7,40}$/i.test(buildId)) buildId = 'unknown';
  return {
    define: { __NOCHARGE_BUILD_ID__: JSON.stringify(buildId.slice(0, 12)) },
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
