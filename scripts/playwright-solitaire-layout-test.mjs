import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';

/**
 * Solitaire layout, its fullscreen advertising exception, and the trimmed
 * homepage Experience shelf.
 *
 * Static checks cannot see these three claims:
 *   1. `/arcade/klondike/` (the Solitaire board) drops the bottom banner ad while its stage is
 *      expanded, and gets the normal slot back on exit.
 *   2. The stock/draw box and its waste pile sit to the right of the
 *      foundations, with the seven tableau columns unchanged, in portrait,
 *      landscape, and desktop viewports.
 *   3. Every other arcade game keeps its fullscreen banner strip.
 *   4. The homepage no longer renders the Yearglass Sanctuary or Barn Road
 *      Chronicles: Act 1 cards, while those pages stay live and published.
 */
const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const errors = [];
let groups = 0;
let browser;

async function box(locator, label) {
  const value = await locator.boundingBox();
  assert.ok(value && value.width > 0 && value.height > 0, `expected a laid-out ${label}`);
  return value;
}

try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox'],
  });

  for (const viewport of [
    { width: 390, height: 844, label: 'portrait' },
    { width: 844, height: 390, label: 'landscape' },
    { width: 1440, height: 900, label: 'desktop' },
  ]) {
    const context = await browser.newContext({ viewport, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    await stubGa4Network(context);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push({ viewport: viewport.label, message: error.message }));

    // The game module is lazy, so the surface only exists after hydration.
    await page.goto(`${origin}/arcade/klondike/`);
    const game = page.locator('.phase4c-game');
    await game.waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Start game', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.phase4c-game')?.getAttribute('data-game-state') === 'playing');

    // --- Draw pile on the right, foundations on the left ------------------
    const rail = page.locator('.phase4c-pile-row--card-rail');
    assert.equal(await rail.count(), 1, `${viewport.label}: Klondike renders the authored card rail`);
    assert.equal(await rail.getAttribute('data-card-rail'), 'foundations-left', `${viewport.label}: the rail declares its authored order`);
    const foundations = page.locator('[data-card-rail-slot="foundations"]');
    const waste = page.locator('[data-card-rail-slot="waste"]');
    const stock = page.locator('[data-card-rail-slot="stock"]');
    for (const slot of [foundations, waste, stock]) {
      assert.equal(await slot.count(), 1, `${viewport.label}: each rail slot renders exactly once`);
    }
    const railBox = await box(rail, 'card rail');
    const foundationsBox = await box(foundations, 'foundation group');
    const wasteBox = await box(waste, 'waste pile');
    const stockBox = await box(stock, 'stock pile');
    assert.ok(stockBox.x > foundationsBox.x + foundationsBox.width / 2,
      `${viewport.label}: the stock sits to the right of the foundations`);
    assert.ok(wasteBox.x >= foundationsBox.x + foundationsBox.width - 1,
      `${viewport.label}: the waste pile follows the foundation group`);
    assert.ok(stockBox.x >= wasteBox.x, `${viewport.label}: the stock is the right-most rail box`);
    assert.ok(Math.abs((stockBox.x + stockBox.width) - (railBox.x + railBox.width)) < 12,
      `${viewport.label}: the draw pile closes the right edge of the rail`);
    assert.ok(stockBox.x + stockBox.width <= viewport.width + 1, `${viewport.label}: the draw pile stays inside the viewport`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true,
      `${viewport.label}: the rail adds no horizontal overflow`);

    // The four suit foundations stay a left-hand block in suit order.
    const suitOrder = await foundations.locator('.phase4c-pile-slot').evaluateAll(
      (nodes) => nodes.map((node) => node.getAttribute('aria-label')?.slice(0, 1)));
    assert.deepEqual(suitOrder, ['♠', '♥', '♦', '♣'], `${viewport.label}: the four foundations stay in suit order`);

    // The tableau keeps seven columns in the same left-to-right order.
    const columns = page.locator('.phase4c-tableau--7 .phase4c-card-column');
    assert.equal(await columns.count(), 7, `${viewport.label}: seven tableau columns`);
    // Column 1..7 keep their authored order. Narrow viewports wrap the seven
    // columns onto two rows, so compare the labelled order (and the left-to-right
    // reading of the first row) instead of requiring one straight line.
    assert.deepEqual(
      await columns.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label'))),
      ['Tableau column 1', 'Tableau column 2', 'Tableau column 3', 'Tableau column 4', 'Tableau column 5', 'Tableau column 6', 'Tableau column 7'],
      `${viewport.label}: tableau columns keep their order`,
    );
    const columnBounds = await columns.evaluateAll((nodes) => nodes.map((node) => { const box = node.getBoundingClientRect(); return { x: box.x, y: box.y }; }));
    for (let index = 1; index < columnBounds.length; index += 1) {
      const previous = columnBounds[index - 1];
      const current = columnBounds[index];
      assert.ok(current.y > previous.y + 1 ? current.x < previous.x || current.x === previous.x : current.x > previous.x,
        `${viewport.label}: tableau column ${index + 1} follows column ${index} in reading order`);
    }
    assert.equal(await page.locator('.phase4c-pile-row:not(.phase4c-pile-row--card-rail)').count(), 0,
      `${viewport.label}: no second card rail is left behind`);

    // A tap on the stock still draws, and the card lands in the right-hand waste.
    assert.match(await stock.getAttribute('aria-label'), /Stock, 24 cards remaining/u, `${viewport.label}: the seeded stock is labelled`);
    await stock.click();
    await page.waitForFunction(() => document.querySelector('[data-card-rail-slot="stock"]')?.textContent?.includes('Stock · 23'));
    assert.match(await waste.getAttribute('aria-label'), /^Waste /u, `${viewport.label}: the drawn card is exposed in the waste pile`);

    // --- Undo, split counters, and a fresh deal ---------------------------
    const scoreline = game.locator('.phase4c-scoreline');
    assert.match(await scoreline.innerText(), /1 stock draws/u, `${viewport.label}: the draw counter tracks the stock, not card moves`);
    assert.match(await scoreline.innerText(), /0 card moves/u, `${viewport.label}: a stock draw is not reported as a card move`);
    await page.getByRole('button', { name: 'Undo move', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-card-rail-slot="stock"]')?.textContent?.includes('Stock · 24'));
    assert.match(await waste.getAttribute('aria-label'), /^Waste empty/u, `${viewport.label}: undo returns the drawn card to the stock`);
    assert.match(await scoreline.innerText(), /0 stock draws/u, `${viewport.label}: undo restores the draw counter`);
    assert.equal(await page.getByRole('button', { name: 'Undo move', exact: true }).isDisabled(), true,
      `${viewport.label}: undo is disabled once the history is empty`);
    await page.getByRole('button', { name: 'New deal', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-card-rail-slot="stock"]')?.textContent?.includes('Stock · 24'));
    assert.match(await scoreline.innerText(), /0 card moves/u, `${viewport.label}: a new deal resets the move counter`);
    // Auto-finish is offered but refuses a board that is not fully exposed.
    await page.getByRole('button', { name: 'Auto-finish', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.module-live-status')?.textContent?.includes('Auto-finish'));
    assert.match(await waste.getAttribute('aria-label'), /^Waste empty/u, `${viewport.label}: a refused auto-finish changes nothing`);
    // Leave the stock at 23 again so the fullscreen section below still observes
    // its second draw land on 22, exactly as it did before these controls existed.
    await stock.click();
    await page.waitForFunction(() => document.querySelector('[data-card-rail-slot="stock"]')?.textContent?.includes('Stock · 23'));
    assert.match(await scoreline.innerText(), /1 stock draws/u, `${viewport.label}: the fresh deal draws from its own stock`);

    // --- Fullscreen keeps the normal slot but not the expanded one --------
    const stage = page.locator('.arcade-game-stage');
    const toggle = stage.locator('[data-game-fullscreen-toggle]');
    await page.locator('.arcade-inline-banner-strip .ad-slot[data-ad-unit]').waitFor();
    assert.equal(await page.locator('.arcade-inline-banner-strip').count(), 1, `${viewport.label}: the normal Solitaire page keeps its gameplay banner`);
    assert.equal(await page.locator('[data-ad-slot="arcade-gameplay-leaderboard"]').count(), 1,
      `${viewport.label}: the gameplay slot is mounted in normal reading`);

    await stage.scrollIntoViewIfNeeded();
    await toggle.click();
    await page.waitForFunction(() => document.documentElement.dataset.gameFullscreen === 'fallback');
    assert.equal(await page.locator('.arcade-inline-banner-strip').count(), 0, `${viewport.label}: Solitaire fullscreen renders no banner strip`);
    assert.equal(await page.locator('[data-ad-slot="arcade-gameplay-leaderboard"]').count(), 0,
      `${viewport.label}: Solitaire fullscreen keeps no bottom banner ad slot mounted`);
    assert.equal(await page.locator('.ad-slot').count(), 0, `${viewport.label}: no advertising remains inside the expanded stage`);
    const stageBox = await box(stage, 'expanded stage');
    assert.ok(Math.abs(stageBox.y) < 1, `${viewport.label}: the expanded stage starts at the viewport top`);
    assert.ok(Math.abs(stageBox.y + stageBox.height - viewport.height) <= 3,
      `${viewport.label}: the expanded stage reaches the viewport bottom with no reserved strip`);

    // The rail stays interactive while expanded, so no control rides on the ad box.
    await page.evaluate(() => { const surface = document.querySelector('.arcade-game-stage'); if (surface) surface.scrollTop = 0; });
    assert.equal(await stock.isEnabled(), true, `${viewport.label}: the stock stays interactive in fullscreen`);
    await stock.click();
    await page.waitForFunction(() => document.querySelector('[data-card-rail-slot="stock"]')?.textContent?.includes('Stock · 22'));
    assert.match(await waste.getAttribute('aria-label'), /^Waste /u, `${viewport.label}: drawing still fills the waste while expanded`);

    await toggle.click();
    await page.waitForFunction(() => document.documentElement.dataset.gameFullscreen === 'off');
    await page.locator('.arcade-inline-banner-strip .ad-slot[data-ad-slot="arcade-gameplay-leaderboard"]').waitFor();
    assert.equal(await page.locator('.ad-slot[data-ad-slot="arcade-gameplay-leaderboard"]').count(), 1,
      `${viewport.label}: leaving fullscreen restores the Solitaire banner`);
    groups += 1;
    await context.close();
  }

  // --- Only Klondike loses the banner; every other game keeps its strip ---
  const phone = { width: 390, height: 844 };
  for (const route of ['/arcade/word-loom/', '/arcade/tic-tac-toe/', '/arcade/mancala/']) {
    const context = await browser.newContext({ viewport: phone, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    await stubGa4Network(context);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push({ route, message: error.message }));
    await page.goto(`${origin}${route}`);
    const stage = page.locator('.arcade-game-stage');
    // Let the slot resolve its creative first: the fullscreen rule hides a strip
    // whose slot has no unit yet, and a hidden slot cannot be measured.
    await page.locator('.arcade-inline-banner-strip .ad-slot[data-ad-unit]').waitFor();
    await stage.locator('[data-game-fullscreen-toggle]').click();
    await page.waitForFunction(() => document.documentElement.dataset.gameFullscreen === 'fallback');
    const strip = page.locator('.arcade-inline-banner-strip');
    assert.equal(await strip.count(), 1, `${route}: the fullscreen banner strip is untouched`);
    await strip.locator('.ad-slot[data-ad-slot="arcade-gameplay-leaderboard"]').waitFor({ state: 'attached' });
    const stripBox = await box(strip, `${route} fullscreen strip`);
    assert.ok(stripBox.height > 0 && stripBox.y + stripBox.height <= phone.height + 1,
      `${route}: the fullscreen banner strip keeps its reserved height`);
    groups += 1;
    await context.close();
  }

  // --- Homepage Experience shelf ----------------------------------------
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    const context = await browser.newContext({ viewport, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    await stubGa4Network(context);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push({ viewport: viewport.width, message: error.message }));
    await page.goto(`${origin}/`);
    const spotlight = page.locator('[data-editorial-features]');
    await spotlight.waitFor();
    assert.equal(await page.locator('a[href="/experiences/yearglass-sanctuary/"]').count(), 0,
      `${viewport.width}: the Yearglass Sanctuary card is gone from the homepage`);
    assert.equal(await page.locator('a[href="/experiences/barn-road-chronicles/"]').count(), 0,
      `${viewport.width}: the Barn Road Chronicles: Act 1 card is gone from the homepage`);
    assert.equal(await spotlight.locator('[data-entry-slug="color-studio"]').count(), 1,
      `${viewport.width}: the primary featured Color Studio card above them is intact`);
    assert.ok((await spotlight.locator('a[href="/studio/"]').count()) >= 1,
      `${viewport.width}: the lead card links to Color Studio`);
    assert.ok((await page.locator('a[href="/experiences/shattered-foil/"]').count()) >= 1,
      `${viewport.width}: Shattered Foil remains on the homepage Experiences shelf`);
    assert.ok((await spotlight.innerText()).includes('Explore experience'), `${viewport.width}: the lead card keeps its Explore experience action`);
    assert.equal(await page.locator('.home-spotlight__supporting').count(), 0, `${viewport.width}: no empty supporting column is left behind`);
    assert.equal(await page.locator('[data-holiday-surface="home"]').count(), 1, `${viewport.width}: the December rail below the cards is intact`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true,
      `${viewport.width}: the shortened shelf adds no horizontal overflow`);
    // The withdrawn cards keep their own live, published routes.
    for (const slug of ['yearglass-sanctuary', 'barn-road-chronicles']) {
      const response = await page.goto(`${origin}/experiences/${slug}/`);
      assert.equal(response?.status(), 200, `${slug} stays published at its own route`);
      assert.equal(await page.locator('h1').count() > 0, true, `${slug} still renders a page heading`);
    }
    groups += 1;
    await context.close();
  }

  assert.deepEqual(errors, [], `no page errors: ${JSON.stringify(errors.slice(0, 3))}`);
  console.log(`Solitaire layout checks passed: right-side draw pile in portrait/landscape/desktop, no Solitaire fullscreen banner, other arcade games untouched, homepage Color Studio spotlight and Experience shelf checked (${groups} viewport/route groups).`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
