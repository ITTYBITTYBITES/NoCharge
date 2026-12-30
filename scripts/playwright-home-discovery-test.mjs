import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const arcadeUtilityRoutes = new Set(['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/']);
const arcadeCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net([^<]*)<\/loc>/gu)]
  .map((match) => match[1])
  .filter((route) => /^\/arcade\/[^/]+\/$/u.test(route) && !arcadeUtilityRoutes.has(route)).length;
assert.ok(arcadeCount > 0, 'the built sitemap includes published Arcade routes');

const key = 'nocharge-recent-play-v1';
const seed = ['experience-yearglass-sanctuary', 'experience-shattered-foil', 'experience-barn-road-chronicles', 'arcade-pattern-pairs', 'arcade-tic-tac-toe', 'arcade-twenty-forty-eight'];
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
let visits = 0;
const errors = [];
async function context(options = {}) {
  const c = await browser.newContext(options);
  await stubAdsterraNetwork(c); await stubGa4Network(c);
  c.on('page', p => p.on('pageerror', e => errors.push({ url: p.url(), message: e.message, stack: e.stack })));
  return c;
}
async function ids(p) { return p.evaluate(key => JSON.parse(localStorage.getItem(key) || '{"ids":[]}').ids, key); }
async function hydrated(p) { await p.waitForFunction(() => ['accepted', 'declined'].includes(document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') ?? '')); }
async function layout(p, label) {
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), `${label}: no horizontal overflow`);
  assert.deepEqual(await p.evaluate(visibleTextContrast), [], `${label}: full-site 4.5:1 probe unchanged`);
  visits++;
}
try {
  // Shared publication ordering, directory controls and newest homepage cards.
  for(const width of [320,1440]) {
    const dc=await context({viewport:{width,height:900}}),dp=await dc.newPage();
    await dp.goto(`${origin}/`);await hydrated(dp);
    assert.equal(await dp.locator('.arcade-new').count(),0,'Homepage has no new-release shelf');
    await layout(dp,`home-${width}`);
    await dp.goto(`${origin}/arcade/`);await hydrated(dp);
    assert.equal(await dp.locator('.arcade-new, [data-recently-played]').count(), 0, 'Arcade shelves removed');
    await dp.locator('.catalog-directory a[href="/arcade/mancala/"]').first().click();
    await dp.waitForURL(url=>url.pathname==='/arcade/mancala/');
    await dp.goto(`${origin}/arcade/`);await hydrated(dp);
    const sort=dp.getByRole('combobox',{name:'Sort entries',exact:true});
    assert.equal(await sort.inputValue(),'newest');
    const cards=dp.locator('.catalog-directory [data-entry-slug]');
    assert.equal(await cards.count(), arcadeCount, 'Arcade directory count matches published sitemap details');
    assert.deepEqual((await cards.evaluateAll(ns=>ns.map(n=>n.dataset.entrySlug))).slice(0,2),['mancala','slitherlink']);
    await sort.selectOption('title');
    await dp.waitForFunction(() => document.querySelector('.catalog-directory [data-entry-slug]')?.getAttribute('data-entry-slug') === 'beacon-lattice');
    assert.match(await cards.first().innerText(),/Beacon Lattice/);
    await sort.selectOption('newest');
    await dp.waitForFunction(() => document.querySelector('.catalog-directory [data-entry-slug]')?.getAttribute('data-entry-slug') === 'mancala');
    await dp.getByRole('combobox',{name:'Filter by category',exact:true}).selectOption({label:'Pass & Play strategy'});
    await dp.waitForFunction(() => document.querySelectorAll('.catalog-directory [data-entry-slug]').length === 9);
    assert.match(await cards.first().innerText(),/Mancala/);
    await layout(dp,`new-directory-${width}`);await dc.close();
  }
  // Neither landing page shows a recent shelf, even after actual entry/start.
  const c = await context(); const p = await c.newPage();
  await p.goto(`${origin}/experiences/coosjoint/`); await hydrated(p);
  await p.goto(`${origin}/experiences/`); await hydrated(p);
  assert.equal(await p.locator('[data-recently-played]').count(), 0, 'Experiences has no recent shelf even with history');
  await p.goto(`${origin}/arcade/tic-tac-toe/`);
  await p.getByRole('button', { name: 'Start match', exact: true }).click();
  await p.goto(`${origin}/arcade/`); await hydrated(p);
  assert.equal(await p.locator('[data-recently-played]').count(), 0, 'Arcade has no recent shelf even with history');
  assert.equal(await p.locator('[data-recently-played] a[href^="/experiences/"]').count(), 0);
  await p.reload(); await hydrated(p);
  assert.equal(await p.locator('[data-recently-played]').count(), 0, 'Arcade has no recent shelf even with history');
  await c.close();

  // An Experience-only history must not produce an empty or misleading Arcade section.
  const experienceOnly=await context();
  await experienceOnly.addInitScript(key=>{if(window.top===window && /^https?:$/u.test(location.protocol))localStorage.setItem(key,JSON.stringify({version:1,ids:['experience-shattered-foil','experience-yearglass-sanctuary']}));},key);
  const ep=await experienceOnly.newPage();await ep.goto(`${origin}/arcade/`);await hydrated(ep);
  assert.equal(await ep.locator('[data-recently-played]').count(),0);
  await ep.goto(`${origin}/arcade/categories/puzzle/`);await hydrated(ep);
  assert.equal(await ep.locator('[data-recently-played]').count(),0,'Category pages have no return-link shelf');
  await experienceOnly.close();

  // All eight locales, both base themes, three widths: history and features fit/read correctly.
  for (const locale of ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) for (const theme of ['light', 'dark']) for (const width of [320, 390, 1440]) {
    const c = await context({ viewport: { width, height: 1000 } });
    await c.addInitScript(({key, seed, locale, theme}) => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem(key, JSON.stringify({ version: 1, ids: seed }));
      localStorage.setItem('nocharge-locale', locale); localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, { key, seed, locale, theme });
    const p = await c.newPage(); await p.goto(origin); await hydrated(p);
    assert.equal(await p.locator('[data-recently-played]').count(),0,'Homepage never shows private return links');
    // One featured Color Studio card: Shattered Foil remains on the lower
    // Experiences shelf, the two withdrawn cards are gone, and no empty
    // supporting column is left.
    const spotlight = p.locator('[data-editorial-features]');
    assert.equal(await spotlight.locator('article').count(),1);
    assert.equal(await spotlight.locator('[data-entry-slug="color-studio"]').count(),1,'the spotlight features Color Studio');
    assert.ok((await spotlight.locator('a[href="/studio/"]').count()) >= 1,'the spotlight links to Color Studio');
    assert.ok((await p.locator('a[href="/experiences/shattered-foil/"]').count()) >= 1,'Shattered Foil remains on the homepage Experiences shelf');
    assert.equal(await p.locator('.home-spotlight__supporting').count(),0,'the trimmed spotlight keeps no empty column');
    assert.equal(await p.locator('a[href="/experiences/yearglass-sanctuary/"]').count(),0,'the Yearglass Sanctuary card is withdrawn from the homepage');
    assert.equal(await p.locator('a[href="/experiences/barn-road-chronicles/"]').count(),0,'the Barn Road Chronicles: Act 1 card is withdrawn from the homepage');
    assert.equal(await p.locator('.home-experiences .catalog-card').count(),5,'the Experiences shelf lists the five remaining cards');
    await layout(p,`home/${locale}/${theme}/${width}`);
    await p.goto(`${origin}/arcade/`); await hydrated(p);
    await p.waitForFunction(locale => document.documentElement.lang === locale, locale);
    assert.equal(await p.locator('[data-recently-played]').count(), 0, 'Arcade has no recent shelf even with history');
    assert.equal(await p.locator('[data-recently-played] a[href^="/experiences/"]').count(),0);
    assert.equal(await p.locator('.arcade-new').count(),0);
    assert.ok((await p.locator('.arcade-new .catalog-card a').evaluateAll(ns=>ns.map(n=>n.getAttribute('href')))).every(href=>href.startsWith('/arcade/')),'No Experience return links');
    await layout(p, `${locale}/${theme}/${width}`);
    await c.close();
  }
  // Seasonal themes also apply to the hydrated private return links.
  const html = await readFile('dist/index.html', 'utf8');
  const events = JSON.parse(html.match(/<script id="nocharge-holiday-calendar" type="application\/json">([^<]+)<\/script>/)[1]);
  for (const theme of ['light', 'dark']) {
    const c = await context({ viewport: { width: 390, height: 1000 } });
    await c.addInitScript(({key, seed, theme}) => {
      if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
      localStorage.setItem(key, JSON.stringify({ version: 1, ids: seed })); localStorage.setItem('nocharge-theme', theme);
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
    }, { key, seed, theme });
    const p = await c.newPage();
    for (const event of events) {
      await p.goto(`${origin}/?previewEvent=${event.id}`); await hydrated(p);
      assert.equal(await p.locator('[data-recently-played]').count(),0);
      await layout(p,`home/${theme}/${event.id}`);
      await p.goto(`${origin}/arcade/?previewEvent=${event.id}`); await hydrated(p);
      await p.waitForFunction(id => document.documentElement.dataset.event === id, event.id);
      await layout(p, `${theme}/${event.id}`);
    }
    await c.close();
  }
  const blocked = await context();
  await blocked.addInitScript(() => {
    if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  const b = await blocked.newPage(); await b.goto(origin); await b.locator('[data-editorial-features]').waitFor();
  assert.equal(await b.locator('[data-recently-played]').count(), 0);
  await b.goto(`${origin}/arcade/`);await b.locator('.catalog-directory').waitFor();
  assert.equal(await b.locator('[data-recently-played]').count(),0);
  await blocked.close();
  assert.deepEqual(errors, []);
  console.log(`Home discovery browser checks passed: ${visits} locale/theme/width/season visits, actual entry/start versus view, history isolation, reload, removed shelves, save preservation, blocked storage, unchanged 4.5:1 contrast and no overflow.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
