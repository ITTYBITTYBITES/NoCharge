import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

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
    const feature=dp.locator('.home-new-arcade');
    assert.deepEqual(await feature.locator('[data-entry-slug]').evaluateAll(ns=>ns.map(n=>n.dataset.entrySlug)),['mancala','slitherlink']);
    await layout(dp,`new-home-${width}`);
    await dp.goto(`${origin}/arcade/`);await hydrated(dp);
    const sort=dp.getByRole('combobox',{name:'Sort entries',exact:true});
    assert.equal(await sort.inputValue(),'newest');
    const cards=dp.locator('.catalog-directory [data-entry-slug]');
    assert.equal(await cards.count(),32);
    assert.deepEqual((await cards.evaluateAll(ns=>ns.map(n=>n.dataset.entrySlug))).slice(0,2),['mancala','slitherlink']);
    await sort.selectOption('title');
    assert.match(await cards.first().innerText(),/Beacon Lattice/);
    await sort.selectOption('newest');
    await dp.getByRole('combobox',{name:'Filter by category',exact:true}).selectOption({label:'Pass & Play strategy'});
    assert.match(await cards.first().innerText(),/Mancala/);
    await layout(dp,`new-directory-${width}`);await dc.close();
  }
  // Viewing a description/menu does not create history. Real entry and game starts do.
  const c = await context({ viewport: { width: 1440, height: 1000 } });
  await c.addInitScript(() => { if (window.top !== window || !/^https?:$/u.test(location.protocol)) return; localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })); });
  const p = await c.newPage();
  for (const slug of ['shattered-foil', 'yearglass-sanctuary', 'barn-road-chronicles']) {
    await p.goto(`${origin}/experiences/${slug}/`); await p.locator('.interactive-module').first().waitFor();
    await hydrated(p); assert.deepEqual(await ids(p), [], `${slug}: visit alone is not play`);
    if (slug === 'shattered-foil') {
      await p.locator('#btnHeroAction').waitFor();
    }
  }
  await p.goto(`${origin}/experiences/yearglass-sanctuary/`);
  await p.getByRole('button', { name: 'Enter your sanctuary', exact: true }).click();
  assert.deepEqual(await ids(p), ['experience-yearglass-sanctuary']);
  await p.goto(`${origin}/experiences/shattered-foil/`);
  await p.locator('.shattered-foil-root button[data-sf-click]').filter({ hasText: 'Play Solitaire' }).click();
  await p.locator('#gameplayView:not(.view-hidden)').waitFor();
  assert.equal((await ids(p))[0], 'experience-shattered-foil');
  await p.goto(`${origin}/arcade/tic-tac-toe/`); await p.getByRole('button', { name: 'Start match', exact: true }).waitFor();
  assert.ok(!(await ids(p)).includes('arcade-tic-tac-toe'));
  await p.getByRole('button', { name: 'Start match', exact: true }).click();
  assert.equal((await ids(p))[0], 'arcade-tic-tac-toe');
  await p.goto(`${origin}/experiences/barn-road-chronicles/`);
  await p.locator('#btn-name-default').click();
  assert.equal((await ids(p))[0], 'experience-barn-road-chronicles');
  await p.goto(`${origin}/arcade/`); await p.locator('[data-recently-played]').waitFor();
  assert.equal(await p.locator('.home-recent__list li').count(), 1);
  await p.reload(); await p.locator('[data-recently-played]').waitFor();
  assert.equal(await p.locator('.home-recent__list li').count(), 1);
  await p.getByRole('link', { name: 'Open Tic-Tac-Toe', exact: true }).click();
  await p.waitForURL(url => url.pathname === '/arcade/tic-tac-toe/');
  assert.equal((await ids(p))[0], 'experience-barn-road-chronicles', 'a return link opens the canonical page without claiming play or a restored save');
  await p.goto(`${origin}/arcade/`); await p.locator('[data-recently-played]').waitFor();
  const second = await c.newPage(); await second.goto(`${origin}/arcade/`); await second.locator('[data-recently-played]').waitFor();
  const saved = await p.evaluate(() => ({ brc: localStorage.getItem('brc_act1_state'), theme: localStorage.getItem('nocharge-theme') }));
  await p.getByRole('button', { name: 'Clear recently played', exact: true }).focus();
  await p.keyboard.press('Enter');
  await second.waitForFunction(() => !document.querySelector('[data-recently-played]'));
  assert.deepEqual(await ids(p), []);
  assert.deepEqual(await p.evaluate(() => ({ brc: localStorage.getItem('brc_act1_state'), theme: localStorage.getItem('nocharge-theme') })), saved);
  await c.close();

  // An Experience-only history must not produce an empty or misleading Arcade section.
  const experienceOnly=await context();
  await experienceOnly.addInitScript(key=>{if(window.top===window && /^https?:$/u.test(location.protocol))localStorage.setItem(key,JSON.stringify({version:1,ids:['experience-shattered-foil','experience-yearglass-sanctuary']}));},key);
  const ep=await experienceOnly.newPage();await ep.goto(`${origin}/arcade/`);await hydrated(ep);
  assert.equal(await ep.locator('[data-recently-played]').count(),0);
  await ep.goto(`${origin}/arcade/categories/puzzle/`);await hydrated(ep);
  assert.equal(await ep.locator('[data-recently-played]').count(),0,'Only the main Arcade landing mounts return links');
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
    assert.equal(await p.locator('[data-editorial-features] article').count(),3);
    await layout(p,`home/${locale}/${theme}/${width}`);
    await p.goto(`${origin}/arcade/`); await p.locator('.home-recent__list li').first().waitFor();
    await p.waitForFunction(locale => document.documentElement.lang === locale, locale);
    assert.equal(await p.locator('.home-recent__list li').count(), 3);
    assert.ok((await p.locator('.home-recent__list a').evaluateAll(ns=>ns.map(n=>n.getAttribute('href')))).every(href=>href.startsWith('/arcade/')),'No Experience return links');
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
      await p.goto(`${origin}/arcade/?previewEvent=${event.id}`); await p.locator('.home-recent__list li').first().waitFor();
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
  console.log(`Home discovery browser checks passed: ${visits} locale/theme/width/season visits, actual entry/start versus view, MRU order, reload, cross-tab clear, save preservation, blocked storage, unchanged 4.5:1 contrast and no overflow.`);
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
