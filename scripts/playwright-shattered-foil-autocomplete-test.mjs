import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

/**
 * Shattered Foil Auto-Complete, in a real browser.
 *
 * The page is opened with ?sfTest=1, which exposes a test seam that loads a
 * hand-built position. The cascade fixture is winnable: spades, hearts and
 * diamonds are built to the 10, and the clubs plus the J/Q/K of the other three
 * suits are stacked so that each column's top card is always the next legal
 * foundation move. Covered: eligibility gating, the cascade reaching the win
 * state, cancellation on interaction and on leaving the stage, one undo step
 * per cascade, reduced motion, and the Auto-Finish setting.
 */

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const upTo = (suit, n) => RANKS.slice(0, n).map(rank => rank + suit);
const CASCADE = {
  mode: 'klondike',
  foundations: [upTo('S', 10), upTo('H', 10), upTo('D', 10), []],
  tableau: [
    ['KC', 'QC', 'JC', '10C', '9C', '8C', '7C', '6C', '5C', '4C', '3C', '2C', 'AC'],
    ['KS', 'QS', 'JS'],
    ['KH', 'QH', 'JH'],
    ['KD', 'QD', 'JD']
  ]
};
const CASCADE_MOVES = 22;
const CASCADE_SCORE = CASCADE_MOVES * 15 + 500;
const START_COUNTS = [10, 10, 10, 0];
const START_TOTAL = 30;
const BLOCKED = { mode: 'klondike', foundations: [[], [], [], []], tableau: [['AS', 'KD']] };
const STOCK_LEFT = { ...CASCADE, stock: ['KH'] };
const STAGE_EVENT = 'nocharge:experience-stage-active';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--no-sandbox', '--no-zygote', '--enable-unsafe-swiftshader']
});
const errors = [];
const contexts = [];

async function openGame(viewport, { reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 1000, reducedMotion });
  contexts.push(context);
  await stubAdsterraNetwork(context);
  await context.addInitScript(() => {
    if (window.top !== window || !/^https?:$/u.test(location.protocol)) return;
    localStorage.setItem('nocharge-theme', 'dark');
    localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${origin}/experiences/shattered-foil/?sfTest=1`);
  const stage = page.locator('[data-experience-stage="shattered-foil"]');
  await stage.locator('#mainMenuView').waitFor({ state: 'visible' });
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  await stage.locator('.shattered-foil-root').first().waitFor();
  await stage.locator('#btnHeroAction').click();
  await page.waitForFunction(() => Boolean(window.__shatteredFoilTest));
  return { page, stage };
}

// Landscape immersive folds the controls into a corner menu; open it first.
async function openStageMenu(stage) {
  const trigger = stage.getByRole('button', { name: 'Menu', exact: true });
  if (await trigger.count() && await trigger.isVisible() && (await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
}

const load = (page, spec) => page.evaluate(s => window.__shatteredFoilTest.load(s), spec);
const readState = page => page.evaluate(() => window.__shatteredFoilTest.state());
const waitForRunEnd = page => page.waitForFunction(() => window.__shatteredFoilTest.state().running === false, null, { timeout: 25000 });
const landedCount = state => state.foundationCount.reduce((total, n) => total + n, 0);

async function waitForLanded(page, count) {
  await page.waitForFunction(n => {
    const s = window.__shatteredFoilTest.state();
    return s.foundationCount.reduce((t, x) => t + x, 0) >= n;
  }, count, { timeout: 25000 });
}

async function assertStillFor(page, ms, what) {
  const before = JSON.stringify(await readState(page));
  await page.waitForTimeout(ms);
  assert.equal(JSON.stringify(await readState(page)), before, what);
}

try {
  // 1. Eligibility gates the button, and the controls fit each layout.
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const { page, stage } = await openGame(viewport);
    await load(page, CASCADE);
    await openStageMenu(stage);
    const button = stage.locator('#btnAutoComplete');
    await button.waitFor({ state: 'visible' });
    const box = await button.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width + 1, `${viewport.width}x${viewport.height}: Auto-Complete fits horizontally`);
    assert.equal(await page.locator('[data-ad-slot]').count(), 0, 'Shattered Foil keeps the hidden-banner policy during play');

    await load(page, STOCK_LEFT);
    await button.waitFor({ state: 'hidden' });
    await load(page, BLOCKED);
    await button.waitFor({ state: 'hidden' });
    await load(page, CASCADE);
    await button.waitFor({ state: 'visible' });
  }

  // 2. A full cascade lands every card, scores each one, and reaches the win state.
  {
    const { page, stage } = await openGame({ width: 1280, height: 800 });
    await load(page, CASCADE);
    await stage.locator('#btnAutoComplete').click();
    await page.waitForFunction(() => window.__shatteredFoilTest.state().running === true);
    await waitForRunEnd(page);
    const done = await readState(page);
    assert.equal(done.won, true, 'the last card completes the game');
    assert.equal(done.score, CASCADE_SCORE, 'score counts each card and the completion bonus');
    assert.equal(done.moves, CASCADE_MOVES, 'move count counts each card');
    assert.deepEqual(done.foundationCount, [13, 13, 13, 13], 'every card is on its foundation');
    assert.equal(done.undo, 1, 'the whole cascade is one undo step');
    await page.locator('#victoryModal.open').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#hudScore').textContent(), String(CASCADE_SCORE), 'HUD shows the final score');
    assert.equal(await stage.locator('#btnAutoComplete').isVisible(), false, 'no Auto-Complete after the win');
    await page.waitForTimeout(400);
    assert.equal(landedCount(await readState(page)), 52, 'nothing lands after the win');
  }

  // 3. Interacting with the stage cancels the run and keeps what already landed.
  {
    const { page, stage } = await openGame({ width: 1280, height: 800 });
    await load(page, CASCADE);
    await stage.locator('#btnAutoComplete').click();
    await waitForLanded(page, START_TOTAL + 3);
    await stage.locator('.shattered-foil-root').first().dispatchEvent('pointerdown');
    assert.equal((await readState(page)).running, false, 'pointer input stops the run');
    await assertStillFor(page, 900, 'no card lands after the cancel');
    const cancelled = await readState(page);
    assert.equal(cancelled.won, false);
    assert.ok(cancelled.moves > 0 && cancelled.moves < CASCADE_MOVES, 'the partial progress is kept');
    assert.equal(cancelled.undo, 1, 'a cancelled run that moved keeps its undo entry');
    await stage.locator('#btnAutoComplete').waitFor({ state: 'visible' });
    await stage.locator('[data-sf-click="12"]').click();
    const undone = await readState(page);
    assert.deepEqual(undone.foundationCount, START_COUNTS, 'Undo restores the position before the cascade');
    assert.equal(undone.score, 0);
  }

  // 4. Leaving the stage cancels the run.
  {
    const { page, stage } = await openGame({ width: 1280, height: 800 });
    await load(page, CASCADE);
    await stage.locator('#btnAutoComplete').click();
    await waitForLanded(page, START_TOTAL + 2);
    await page.evaluate(([event, detail]) => window.dispatchEvent(new CustomEvent(event, { detail })), [STAGE_EVENT, { slug: 'shattered-foil', active: false }]);
    assert.equal((await readState(page)).running, false, 'leaving the stage stops the run');
    await assertStillFor(page, 900, 'nothing lands after the stage is left');
    assert.equal((await readState(page)).won, false);
  }

  // 5. A run stopped before its first card leaves no undo entry behind.
  {
    const { page, stage } = await openGame({ width: 1280, height: 800 });
    await load(page, CASCADE);
    await stage.locator('#btnAutoComplete').click();
    await stage.locator('.shattered-foil-root').first().dispatchEvent('pointerdown');
    const state = await readState(page);
    assert.equal(state.running, false);
    assert.equal(state.undo, state.moves === 0 ? 0 : 1, 'undo matches whether any card landed');
  }

  // 6. Reduced motion: same card-by-card result, no flight animation.
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const { page, stage } = await openGame({ width: 1280, height: 800 }, { reducedMotion });
    await load(page, CASCADE);
    await page.evaluate(() => {
      window.__maxFlights = 0;
      window.__flightTimer = setInterval(() => {
        window.__maxFlights = Math.max(window.__maxFlights, document.querySelectorAll('.sf-auto-flight').length);
      }, 5);
    });
    await stage.locator('#btnAutoComplete').click();
    await waitForRunEnd(page);
    const maxFlights = await page.evaluate(() => { clearInterval(window.__flightTimer); return window.__maxFlights; });
    assert.equal((await readState(page)).won, true, `${reducedMotion}: the cascade still completes`);
    if (reducedMotion === 'reduce') assert.equal(maxFlights, 0, 'reduced motion shows no flight');
    else assert.ok(maxFlights >= 1, 'normal motion flies cards to their foundations');
  }

  // 7. Auto-Finish: the setting starts the cascade itself and hides the button.
  {
    const { page, stage } = await openGame({ width: 1280, height: 800 });
    await page.evaluate(() => {
      const box = document.getElementById('toggleAutoFinish');
      box.checked = true;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.equal(await page.evaluate(() => localStorage.getItem('shattered_foil_auto_finish')), 'true', 'the setting is remembered');
    await load(page, CASCADE);
    assert.equal(await stage.locator('#btnAutoComplete').isVisible(), false, 'Auto-Finish replaces the button');
    await page.waitForFunction(() => window.__shatteredFoilTest.state().running === true, null, { timeout: 5000 });
    await waitForRunEnd(page);
    assert.equal((await readState(page)).won, true, 'Auto-Finish completes the cascade');
  }

  assert.deepEqual(errors, [], 'no page errors');
  console.log('playwright-shattered-foil-autocomplete-test: ok');
} finally {
  await Promise.all(contexts.map(context => context.close().catch(() => {})));
  await browser.close();
  await server.close();
}
