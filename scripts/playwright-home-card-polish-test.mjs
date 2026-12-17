import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  for (const mode of ['light', 'dark', 'auto']) for (const width of [320, 360, 375, 390, 412, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    await context.addInitScript(mode => {
      localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode);
      localStorage.setItem('nocharge-seasonal-mode', mode === 'auto' ? 'auto' : 'standard');
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, mode);
    const page = await context.newPage();
    await page.goto(`${origin}/${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
    if (mode === 'auto') await page.waitForFunction(() => document.documentElement.dataset.event === 'halloween');
    const section = page.locator('[data-home-printables]');
    assert.equal(await section.locator('article').count(), 3);
    assert.equal(await section.getByRole('link', { name: 'Explore all Printables' }).getAttribute('href'), '/printables/');
    for (const card of await section.locator('article').all()) {
      assert.match(await card.locator('.home-printable__meta').innerText(), /US Letter \/ A4/);
      assert.equal(await card.locator('.home-printable__paper').count(), 1);
      assert.match(await card.locator('h3 a').getAttribute('href'), /^\/printables\//);
    }
    const experienceCards = page.locator('.home-experiences .catalog-card');
    assert.ok(await experienceCards.count() > 0);
    for (const card of await experienceCards.all()) {
      assert.equal(await card.locator('.experience-platform-badge').count(), 1);
      assert.equal(await card.locator('.catalog-card__bottom a:not(.catalog-card__tags a)').count(), 0);
      assert.equal(await card.locator('.catalog-card__action').count(), 1);
      assert.equal(await card.locator('h3').count(), 1);
      if (width <= 412) assert.equal(await card.evaluate(el => getComputedStyle(el).paddingTop), '17px');
    }
    const tools = page.locator('[data-home-tools]');
    assert.equal(await tools.locator('article').count(), 4);
    assert.equal(await tools.getByRole('link', { name: 'Explore all tools' }).getAttribute('href'), '/tools/');
    for (const card of await tools.locator('article').all()) {
      assert.equal(await card.locator('.home-tool__preview').count(), 1);
      assert.match(await card.locator('h3 a').getAttribute('href'), /^\/tools\//);
      assert.equal(await card.locator('a a').count(), 0);
    }
    const categories = tools.locator('.home-tools__categories a');
    assert.ok(await categories.count() >= 4);
    for (const link of await categories.all()) {
      assert.match(await link.getAttribute('href'), /^\/tools\/\?category=/);
      assert.ok((await link.boundingBox()).height >= 44);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `${mode}/${width} overflow`);
    assert.deepEqual(await page.evaluate(visibleTextContrast), [], `${mode}/${width} contrast`);
    const slot = page.locator('.ad-slot--home-footer');
    const reservation = await slot.evaluate(node => {
      const before = node.getBoundingClientRect().height;
      const frame = node.querySelector('iframe'); const unit = node.getAttribute('data-ad-unit');
      frame?.remove(); node.removeAttribute('data-ad-unit');
      const empty = node.getBoundingClientRect().height;
      if (unit) node.setAttribute('data-ad-unit', unit); if (frame) node.append(frame);
      return { before, empty, after: node.getBoundingClientRect().height };
    });
    assert.ok(reservation.empty > 0 && Math.abs(reservation.before - reservation.empty) < 1 && Math.abs(reservation.after - reservation.empty) < 1, `${mode}/${width} ad reservation`);
    if (mode === 'light' && width === 1440) {
      for (const label of ['Accessibility', 'Audio', 'Creator tools', 'Developer utilities']) {
        await page.goto(origin + '/');
        await page.locator('[data-home-tools] .home-tools__categories').getByRole('link', { name: label, exact: true }).click();
        await page.waitForFunction(expected => document.querySelector('.catalog-filters select')?.value === expected, label);
        assert.ok(await page.locator('.catalog-directory .catalog-card').count() > 0, `${label} has results`);
      }
    }
    await context.close();
  }
  console.log('Home printable previews, cards, theme contrast and ad reservations passed at 320–412 and 1440px.');
} finally { await browser?.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
