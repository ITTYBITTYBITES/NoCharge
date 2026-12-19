import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viewports = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'desktop-1440', width: 1440, height: 1000 },
];
const routes = ['/arcade/', '/'];
const themes = ['light', 'dark'];

const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object', 'production preview listens on a TCP port');
const origin = `http://127.0.0.1:${address.port}`;

const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
let browser;
let checks = 0;

try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    args: ['--no-sandbox'],
  });

  for (const theme of themes) {
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
        timezoneId: 'America/New_York',
        reducedMotion: 'reduce',
        locale: 'en-US',
      });
      await stubGa4Network(context);
      await stubAdsterraNetwork(context);
      await context.addInitScript((selectedTheme) => {
        try {
          localStorage.setItem('nocharge-theme', selectedTheme);
          localStorage.setItem('nocharge-seasonal-mode', 'off');
          localStorage.setItem('nocharge-locale', 'en');
        } catch { /* The assertions verify the effective state. */ }
        // Layout shift excluding recent input. The preview total counts only shifts
        // whose source node is an arcade card or one of its previews.
        window.__cls = 0;
        window.__previewCls = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            window.__cls += entry.value;
            const fromCard = (entry.sources ?? []).some((source) => source.node instanceof Element && source.node.closest('.arcade-card-preview, .catalog-card'));
            if (fromCard) window.__previewCls += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      }, theme);

      for (const route of routes) {
        const page = await context.newPage();
        page.setDefaultTimeout(10_000);
        page.setDefaultNavigationTimeout(20_000);
        const label = `${route} ${theme}/${viewport.name}`;
        page.on('pageerror', (error) => pageErrors.push({ label, message: error.message }));
        page.on('console', (message) => {
          if (message.type() === 'error') consoleErrors.push({ label, message: message.text() });
        });
        page.on('requestfailed', (request) => {
          if (request.resourceType() === 'image') failedRequests.push({ label, url: request.url() });
        });

        await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' });
        await page.locator('article.catalog-card[data-section="arcade"]').first().waitFor({ state: 'visible' });

        const state = await page.evaluate(() => {
          const cards = [...document.querySelectorAll('article.catalog-card[data-section="arcade"]')];
          return {
            cards: cards.length,
            withExactlyOnePreview: cards.filter((card) => card.querySelectorAll(':scope > .arcade-card-preview').length === 1).length,
            boxes: cards.map((card) => {
              const box = card.querySelector(':scope > .arcade-card-preview');
              const rect = box?.getBoundingClientRect();
              const svg = box?.querySelector('svg');
              return rect ? { w: rect.width, h: rect.height, svgVisible: Boolean(svg && svg.getBoundingClientRect().width > 0), ariaHidden: box.getAttribute('aria-hidden') } : null;
            }),
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        assert.ok(state.cards > 0, `${label}: arcade cards render`);
        assert.equal(state.withExactlyOnePreview, state.cards, `${label}: every arcade card has exactly one leading preview`);
        for (const box of state.boxes) {
          assert.ok(box, `${label}: preview box is present`);
          assert.ok(Math.abs(box.w / box.h - 16 / 9) < 0.02, `${label}: preview keeps a 16:9 box (${(box.w / box.h).toFixed(3)})`);
          assert.ok(box.svgVisible, `${label}: preview svg renders`);
          assert.equal(box.ariaHidden, 'true', `${label}: preview is decorative`);
          checks += 1;
        }
        assert.ok(state.overflowX <= 0, `${label}: no horizontal overflow (${state.overflowX}px)`);

        // Scroll the page so late-rendered cards and images settle before reading CLS.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((resolve) => setTimeout(resolve, 60));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(400);
        const { cls, previewCls } = await page.evaluate(() => ({ cls: window.__cls, previewCls: window.__previewCls }));
        assert.equal(Number(previewCls.toFixed(4)), 0, `${label}: no layout shift is attributable to arcade cards or previews (0.0000)`);
        console.log(`${label}: ${state.cards} arcade cards, ${state.boxes.length} 16:9 previews, preview CLS ${previewCls.toFixed(4)}, page CLS ${cls.toFixed(4)}, overflow ${state.overflowX}px`);
        await page.close();
      }
      await context.close();
    }
  }

  assert.deepEqual(pageErrors, [], 'arcade previews raise no uncaught browser errors');
  assert.deepEqual(consoleErrors, [], 'arcade previews emit no browser console errors');
  assert.deepEqual(failedRequests, [], 'arcade previews make no failed image requests');
  console.log(`Arcade preview Playwright checks passed (${checks} preview boxes at 16:9, zero preview-attributable CLS, zero overflow, zero page/console/request errors).`);
} finally {
  if (browser) await browser.close();
  await server.close();
}
