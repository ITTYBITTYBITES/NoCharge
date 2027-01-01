import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const cases = [
  ['/arcade/', 'puzzles', 'Filter by tag', 'puzzle', '.catalog-directory .catalog-card'],
  ['/tools/', 'accessibility', 'Filter by tag', 'accessibility', '.catalog-directory .catalog-card'],
  ['/guides/', 'accessibility', 'Filter by tag', 'accessibility', '.catalog-directory .catalog-card'],
  ['/experiences/', 'cozy noir', 'Filter by tag', 'cozy noir', '.catalog-directory .catalog-card'],
  ['/printables/', 'logic puzzle', 'Filter printables by tag', 'logic puzzle', '[data-printable-catalog="all-printables"] .catalog-card'],
  ['/discover/', 'puzzles', 'Discover tag', 'puzzle', '.discover-directory .catalog-card'],
];
const errors = [];
try {
  for (const theme of ['light', 'dark', 'auto']) for (const width of [320, 360, 375, 390, 412, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, locale: 'en-US' });
    await stubAdsterraNetwork(context); await stubGa4Network(context);
    await context.addInitScript(theme => {
      localStorage.setItem('nocharge-theme', theme === 'auto' ? 'system' : theme);
      localStorage.setItem('nocharge-seasonal-mode', theme === 'auto' ? 'auto' : 'standard');
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, theme);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    for (const [path, rawTag, label, canonical, results] of cases) {
      console.log(`CHECK ${theme} ${width}px ${path}`);
      const params = new URLSearchParams({ tag: rawTag });
      if (theme === 'auto') params.set('previewEvent', 'halloween');
      await page.goto(`${origin}${path}?${params}`);
      const select = page.getByRole('combobox', { name: label, exact: true });
      await page.waitForFunction(({ label, canonical }) => [...document.querySelectorAll('select')].some(node => node.getAttribute('aria-label') === label && node.value === canonical), { label, canonical });
      assert.ok(await page.locator(results).count() > 0, `${theme}/${width}/${path} filtered results`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${theme}/${width}/${path} overflow`);
      await select.selectOption('all');
      assert.equal(new URL(page.url()).searchParams.has('tag'), false, 'clearing removes tag');
      if (theme === 'auto') assert.equal(new URL(page.url()).searchParams.get('previewEvent'), 'halloween', 'unrelated query survives');
      await page.goBack();
      await page.waitForFunction(({ label, canonical }) => [...document.querySelectorAll('select')].some(node => node.getAttribute('aria-label') === label && node.value === canonical), { label, canonical });
      await page.goForward();
      await page.waitForFunction(label => [...document.querySelectorAll('select')].some(node => node.getAttribute('aria-label') === label && node.value === 'all'), label);
      if (theme === 'light' && width === 375) {
        const categoryLabel = path === '/discover/' ? 'Discover category' : path === '/printables/' ? 'Filter printables by category' : 'Filter by category';
        const categorySelect = page.getByRole('combobox', { name: categoryLabel, exact: true });
        const value = await categorySelect.locator('option').nth(1).getAttribute('value');
        await categorySelect.selectOption(value);
        await page.waitForURL(url => url.searchParams.get('category') === value);
        await page.reload();
        await page.waitForFunction(({ label, value }) => [...document.querySelectorAll('select')].some(node => node.getAttribute('aria-label') === label && node.value === value), { label: categoryLabel, value });
        assert.ok(await page.locator(results).count() > 0, `${path}: category has results after reload`);
      }
    }
    await page.goto(`${origin}/arcade/?mode=pass-and-play`);
    const mode = page.getByRole('combobox', { name: 'Play mode' });
    await page.waitForFunction(() => document.querySelector('[aria-label="Play mode"]')?.value === 'pass-and-play');
    assert.equal(await page.locator('.catalog-directory .catalog-card').count(), 10);
    await mode.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await mode.selectOption('single-player');
    assert.equal(new URL(page.url()).searchParams.get('mode'), 'single-player');
    assert.ok(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore) < 2, 'changing a filter does not jump to the top');
    // 29 published Arcade games post-consolidation: 10 pass-and-play + 19 single-player.
    await page.waitForFunction(() => document.querySelectorAll('.catalog-directory .catalog-card').length === 19);
    assert.equal(await page.locator('.catalog-directory .catalog-card').count(), 19);
    await page.goto(`${origin}/arcade/?tag=not-a-real-tag`);
    await page.waitForFunction(() => document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') === 'declined');
    assert.equal(await page.getByRole('combobox', { name: 'Filter by tag' }).inputValue(), 'all');
    await page.goto(`${origin}/`);
    await page.waitForFunction(() => document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') === 'declined');
    const pill = page.locator('.catalog-card__tags a').first();
    assert.ok(await pill.count());
    assert.ok(await pill.evaluate(el => el.getBoundingClientRect().height >= 44), 'tag is a 44px touch target');
    assert.equal(await pill.evaluate(el => Boolean(el.closest('a')?.parentElement?.closest('a'))), false, 'no nested anchor');
    await pill.focus();
    assert.ok(await pill.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'), 'visible keyboard focus');
    const href = await pill.getAttribute('href');
    const slug = await pill.locator('xpath=ancestor::article').getAttribute('data-entry-slug');
    const targetTag = new URL(href, origin).searchParams.get('tag');
    await pill.click();
    await page.waitForURL(url => url.pathname === new URL(href, origin).pathname && url.search === new URL(href, origin).search);
    await page.waitForFunction(tag => document.querySelector('[aria-label="Filter by tag"]')?.value === tag, targetTag);
    assert.equal(await page.locator(`.catalog-directory .catalog-card[data-entry-slug="${slug}"]`).count(), 1, 'pill destination contains its source card');
    await context.close();
    console.log(`PASS directory filters ${theme} ${width}px`);
  }
  assert.deepEqual(errors, []);
  console.log('PASS URL-backed directory filters, history, aliases, links, touch and focus at all requested themes and widths.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
