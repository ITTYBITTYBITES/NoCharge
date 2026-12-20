import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const arcadeUtilityRoutes = new Set(['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/']);
const arcadeCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net([^<]*)<\/loc>/gu)]
  .map((match) => match[1])
  .filter((route) => /^\/arcade\/[^/]+\/$/u.test(route) && !arcadeUtilityRoutes.has(route)).length;
assert.ok(arcadeCount > 0, 'the built sitemap includes published Arcade game routes');
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const errors = [];
let checks = 0;
try {
  for (const width of [320, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await stubAdsterraNetwork(context); await stubGa4Network(context);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const visit = async path => {
      await page.goto(origin + path);
      await page.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') ?? ''));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ': no horizontal overflow');
      checks++;
    };
    for (const path of ['/arcade/', '/discover/']) {
      await visit(path);
      const selector = path === '/arcade/' ? 'Filter by tag' : 'Discover tag';
      const tags = page.getByRole('combobox', { name: selector, exact: true });
      const values = await tags.locator('option').evaluateAll(nodes => nodes.map(node => node.value.toLowerCase()));
      assert.equal(new Set(values).size, values.length);
      assert.ok((await tags.locator('optgroup').first().getAttribute('label')).length);
      await tags.selectOption('local records');
      if (path === '/arcade/') await page.waitForFunction(() => document.querySelectorAll('.catalog-directory .catalog-card').length === 2);
      else await page.waitForFunction(() => document.querySelectorAll('.discover-directory .catalog-card').length === 2);
      assert.equal(await page.locator('.catalog-directory .catalog-card').count(), path === '/arcade/' ? 2 : 0); // Discover uses its own results container.
      if (path === '/discover/') assert.equal(await page.locator('.catalog-card').count(), 2);
    }
    for (const [slug, count] of [['spatial-puzzles', 3], ['spatial-puzzle', 3], ['word', 4], ['word-puzzle', 4], ['pass-play', 9], ['pass-play-strategy', 9]]) {
      await visit(`/arcade/categories/${slug}/`);
      await page.locator('.catalog-card').first().waitFor();
      assert.equal(await page.locator('.catalog-card').count(), count, slug + ': legacy or consolidated category matches');
    }
    await visit('/experiences/');
    assert.equal(await page.getByRole('combobox', { name: 'Filter by tag', exact: true }).count(), 1);
    const availability = page.getByRole('combobox', { name: 'Experience availability', exact: true });
    assert.equal(await availability.locator('option').count(), 4);
    for (const [value, count] of [['play', 3], ['android', 2], ['overview', 2], ['all', 7]]) {
      await availability.selectOption(value);
      await page.waitForFunction(count => document.querySelectorAll('.catalog-directory .catalog-card').length === count, count);
      assert.equal(await page.locator('.catalog-directory .catalog-card').count(), count);
    }
    await visit('/tools/game-finder/');
    await page.locator('article.phase3b-tool__card').first().waitFor();
    const finder = page.locator('article.phase3b-tool__card');
    assert.equal(await finder.count(), arcadeCount, 'Game Finder shows every published Arcade game');
    await page.getByLabel('Progress', { exact: true }).selectOption('local-records');
    assert.equal(await finder.count(), 2);
    assert.ok((await finder.locator('a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).every(href => href.startsWith('/arcade/')));
    await page.getByRole('button', { name: 'Reset answers' }).click();
    await page.getByRole('radio', { name: 'Timed', exact: true }).check();
    assert.equal(await finder.count(), 2);
    await page.getByRole('radio', { name: 'Pass and play', exact: true }).check();
    assert.equal(await finder.count(), 0);
    await page.getByRole('button', { name: 'Reset answers' }).click();
    assert.equal(await finder.count(), arcadeCount, 'reset restores every published Arcade game');
    await visit('/tools/discovery-wheel/');
    await page.locator('.phase3b-tool__results article').first().waitFor();
    const wheel = page.locator('.phase3b-tool__results article');
    const seen = new Set();
    for (let offset = 0; offset < arcadeCount; offset++) {
      (await wheel.locator('h3 a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).forEach(href => seen.add(href));
      await page.getByRole('button', { name: 'Spin the shortlist' }).click();
    }
    assert.equal(seen.size, arcadeCount, 'every published Arcade game is reachable in the rotating shortlist');
    await page.getByLabel('Session limit').selectOption('5');
    assert.equal(await wheel.count(), 2);
    await page.getByLabel('Pace', { exact: true }).selectOption('untimed');
    assert.equal(await wheel.count(), 0);
    await visit('/tools/session-planner/');
    await page.locator('.phase3b-tool__results article').first().waitFor();
    const planner = page.locator('.phase3b-tool__results article');
    assert.equal(await planner.count(), arcadeCount, 'Session Planner lists every published Arcade game');
    await page.getByLabel('Minutes available').fill('1');
    assert.match(await planner.filter({ hasText: 'Word Tile Rush' }).innerText(), /0 full countdowns/);
    assert.match(await planner.filter({ hasText: 'Pattern Pairs' }).innerText(), /Choose your own stopping point/);
    await page.getByLabel('Progress', { exact: true }).selectOption('local-records');
    assert.equal(await planner.count(), 2);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await visit('/guides/game-night-kit/');
    assert.equal(await page.locator('.guide-article-body > section').count(), 4);
    assert.equal(await page.locator('.guide-article-body a[href^="/experiences/"]').count(), 0);
    assert.equal(await page.locator('.guide-article-body a[href^="/arcade/"]').count(), 9);
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(`PASS full-catalog discovery browser: ${checks} routes, two widths, legacy routes, grouped facets, all ${arcadeCount} wheel targets, exact filters, honest countdown capacity`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
