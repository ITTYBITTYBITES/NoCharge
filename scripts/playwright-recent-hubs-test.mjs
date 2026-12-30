import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { visibleTextContrast } from './visible-text-contrast.mjs';
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const topicCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net\/printables\/topics\/[^/]+\/<\/loc>/gu)].length;
assert.ok(topicCount > 0, 'the built sitemap includes published printable topic routes');
const server = await preview({ logLevel: 'error', preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const routes = ['/', '/arcade/', '/arcade/daily/', '/arcade/trophies/', '/arcade/sync/', '/experiences/', '/guides/game-night-kit/', '/printables/', '/printables/kits/', '/printables/topics/number-sense/', '/printables/topics/logic-grids/'];
await mkdir('.nocharge-review/recent-hubs', { recursive: true });
let visits = 0;
try {
  for (const width of [320, 1440]) for (const theme of ['light', 'dark']) for (const seasonal of ['standard', 'auto']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    await context.route('**/*', route => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort());
    await context.addInitScript(({ theme, seasonal }) => {
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
      localStorage.setItem('nocharge-recent-play-v1', JSON.stringify({ version: 1, ids: ['arcade-pattern-pairs', 'arcade-tic-tac-toe', 'arcade-twenty-forty-eight'] }));
      localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge-seasonal-mode', seasonal);
    }, { theme, seasonal });
    const page = await context.newPage();
    // Exercise Auto during a real event rather than only the neutral palette.
    await page.clock.setFixedTime(new Date('2026-11-26T12:00:00Z'));
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    for (const route of routes) {
      await page.goto(origin + route);
      await page.getByLabel('Color theme preference', { exact: true }).selectOption(theme);
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      assert.equal(await page.locator('html').getAttribute('data-event'), seasonal === 'auto' ? 'thanksgiving' : 'none');
      assert.equal(await page.locator('h1').count(), 1, route);
      assert.deepEqual(await page.evaluate(visibleTextContrast), [], `${route}: text contrast ${theme}/${seasonal}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route}: ${width}/${theme}/${seasonal} overflow`);
      if (route === '/printables/') {
        assert.equal(await page.locator('.printable-featured-strip article').count(), 6);
        assert.equal(await page.locator('.printable-topic-groups li a').count(), topicCount, 'the Printables hub links every published topic route');
        assert.equal(await page.locator('.printable-topic-index details, .printable-topic-index button').count(), 0);
        assert.equal(await page.locator('[data-printables-hub] > .printables-featured').count(), 1);
        // The hub keeps only a compact callout; the full kit cards live on /printables/kits/.
        assert.equal(await page.locator('[data-printable-kit]').count(), 0, 'the Printables hub no longer embeds full kit cards');
        assert.equal(await page.locator('[data-printable-kits-callout]').count(), 1, 'the Printables hub renders one kits callout');
        assert.equal(await page.locator('[data-printable-kits-link]').getAttribute('href'), '/printables/kits/', 'the kits callout links to the kits subpage');
        // Eighteen live kits: the count matches PRINTABLE_KIT_DEFINITIONS in src/content/printableKits.ts.
        assert.match(await page.locator('[data-printable-kits-link]').innerText(), /Browse 18 printable kits/u, 'the kits callout states the live kit count');
        await page.emulateMedia({ media: 'print' });
        for (const selector of ['[data-printables-hub] .catalog-filters', '[data-printables-hub] .printable-featured-strip', '[data-printables-hub] .printables-featured .label-note', '[data-printables-hub] .printable-search-controls', '[data-printables-hub] .printable-topic-groups']) {
          assert.equal(await page.locator(selector).count(), 1, `${selector} exists on screen`);
          assert.equal(await page.locator(selector).first().isVisible(), false, `${selector} is hidden in print`);
        }
        await page.emulateMedia({ media: 'screen' });
        const link = page.locator('.printable-featured-strip a').last(); await link.focus();
        assert.ok(await link.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'), 'visible keyboard focus');
      }
      if (route === '/arcade/trophies/') {
        const active = page.locator('.filter-pills [aria-pressed="true"]'); await active.waitFor();
        const before = await active.evaluate(el => getComputedStyle(el).backgroundColor);
        const next = page.getByRole('button', { name: 'Unlocked', exact: true });
        assert.notEqual(before, await next.evaluate(el => getComputedStyle(el).backgroundColor));
        await next.click(); assert.equal(await next.getAttribute('aria-pressed'), 'true');
      }
      if (route === '/arcade/sync/') {
        const field = page.locator('textarea.form-control').last();
        await field.fill('invalid test snapshot');
        assert.equal(await field.inputValue(), 'invalid test snapshot');
        assert.equal(await field.evaluate(el => getComputedStyle(el).borderRadius), '12px');
      }
      if (route === '/experiences/') assert.equal(await page.locator('[data-recently-played]').count(), 0, 'no recent shelf on Experiences');
      if (route === '/arcade/') {
        assert.equal(await page.locator('.arcade-daily.surface-panel, .daily-card .surface-panel').count(), 0, 'no nested daily borders');
        assert.equal(await page.locator('.home-recent').count(), 0, 'no Recently played shelf on Arcade');
        assert.equal(await page.locator('.arcade-new').count(), 0, 'no New in the Arcade shelf');
      }
      if (route === '/arcade/daily/') {
        assert.equal(await page.locator('.daily-card').count(), 2, 'each daily game appears once');
        assert.equal(await page.locator('.daily-card__spotlight').count(), 1);
      }
      if (route === '/printables/kits/') {
        assert.equal(await page.locator('[data-printable-kit]').count(), 18, 'the kits subpage renders all eighteen curated kits');
        // Each kit links its companion guide; only the holiday kit also links a collection page.
        const expectedKitLinks = { 'game-night': 1, winter: 2, 'nonogram-starter': 1, 'word-search-kit': 1, 'dots-and-boxes': 1, 'tic-tac-toe-alignment': 1, 'sketchbook-warm-up': 1, 'fleet-night': 1 };
        for (const [kitId, linkCount] of Object.entries(expectedKitLinks)) {
          assert.equal(await page.locator(`[data-printable-kit="${kitId}"] .printable-kit__links a`).count(), linkCount, `${kitId} kit links its companion guide${linkCount > 1 ? ' and collection' : ''}`);
        }
        // Category filter: defaults to All, narrows to the Seasonal kit only, then resets.
        const seasonalPill = page.getByRole('button', { name: /Seasonal/u });
        assert.equal(await page.locator('.printable-kit-filter__pill[aria-pressed="true"]').count(), 1, 'one kit filter is pressed');
        await seasonalPill.click();
        assert.equal(await page.locator('.printable-kit-filter__pill[aria-pressed="true"]').innerText(), await seasonalPill.innerText(), 'Seasonal pill presses');
        assert.equal(await page.locator('[data-printable-kit]:not([hidden])').count(), 1, 'Seasonal filter shows only the winter kit');
        assert.equal(await page.locator('[data-printable-kit="winter"]:not([hidden])').count(), 1, 'the winter kit survives the Seasonal filter');
        await page.getByRole('button', { name: /All 18/u }).click();
        assert.equal(await page.locator('[data-printable-kit]:not([hidden])').count(), 18, 'All filter restores every kit');
        // Long kits collapse behind a disclosure; short kits have none.
        const winterDetails = page.locator('[data-printable-kit="winter"] details.printable-kit-more summary');
        assert.match(await winterDetails.innerText(), /Show all \d+ sheets/u, 'winter kit offers a show-all disclosure');
        assert.equal(await page.locator('[data-printable-kit="game-night"] details.printable-kit-more').count(), 0, 'six-sheet kits render without a disclosure');
        assert.equal(await page.locator('[data-printable-kit="tic-tac-toe-alignment"] details.printable-kit-more').count(), 1, 'ten-sheet kits collapse behind a disclosure');
        // Metadata chips carry the sheet count on every card.
        assert.equal(await page.locator('.printable-kit-chip').count(), 36, 'every kit card shows sheet-count and category chips');
        assert.ok(await page.locator('.breadcrumbs a').count() >= 2, 'the kits subpage shows its breadcrumb');
      }
      if (['/', '/arcade/', '/arcade/daily/', '/printables/', '/arcade/sync/', '/experiences/'].includes(route)) {
        await page.screenshot({ path: `.nocharge-review/recent-hubs/${route.split('/').filter(Boolean).join('-') || 'home'}-${width}-${theme}-${seasonal}.png`, fullPage: true });
      }
      visits++;
    }
    assert.deepEqual(errors, []); await context.close();
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage(); await page.goto(origin + '/printables/');
  await page.locator('.printable-topic-groups a[href="/printables/topics/logic-grids/"]').click();
  assert.ok(page.url().endsWith('/printables/topics/logic-grids/'));
  await page.locator('.printable-sheet-card a').first().click();
  assert.ok(await page.locator('[data-printable-sheet]').isVisible());
  await context.close();
  console.log(`PASS recent hubs: ${visits} route/viewport/theme visits, active Seasonal Auto, reduced motion, focus, filters, forms, no overflow/page errors, native hub → topic → sheet without JS.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
