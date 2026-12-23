// Across-table orientation and turn-state checks for two-player Pass & Play games at phone widths.
// Rule under test: the top toolbar and turn pill always stay upright; only Player 2's handoff notice rotates
// when Across table is On; completed rounds never say "to move".
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });

const IDENTITY = 'none';
const FLIPPED = 'matrix(-1, 0, 0, -1, 0, 0)';
const transformOf = (page, selector) => page.locator(selector).first().evaluate(el => getComputedStyle(el).transform);
const pill = page => page.locator('.pass-play-settings-bar [data-pass-play-turn-indicator]');
const handoffPill = page => page.locator('.pass-play-handoff [data-pass-play-turn-indicator]');

// Toolbar must fit inside the viewport with no clipped or overflowing children.
async function assertToolbarFits(page, label) {
  const geometry = await page.evaluate(() => {
    const bar = document.querySelector('.pass-play-settings-bar').getBoundingClientRect();
    const kids = [...document.querySelectorAll('.pass-play-settings-bar button, .pass-play-settings-bar [data-pass-play-turn-indicator]')].map(el => el.getBoundingClientRect());
    const bar2 = document.querySelector('.pass-play-settings-bar');
    return {
      viewport: innerWidth,
      barLeft: bar.left, barRight: bar.right,
      kidsOutside: kids.some(r => r.left < bar.left - 1 || r.right > bar.right + 1),
      clipped: bar2.scrollWidth > bar2.clientWidth + 1,
      pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    };
  });
  assert.ok(geometry.barLeft >= 0 && geometry.barRight <= geometry.viewport + 1, `${label}: toolbar inside viewport`);
  assert.equal(geometry.kidsOutside, false, `${label}: toolbar children inside bar`);
  assert.equal(geometry.clipped, false, `${label}: toolbar not clipped`);
  assert.equal(geometry.pageOverflow, false, `${label}: no horizontal page overflow`);
}

// Resolve a Continue click if the pass-the-device notice is up; returns true when a handoff was shown.
async function continueIfHandoff(page) {
  const dialog = page.getByRole('dialog', { name: /^Pass to /u });
  if (await dialog.count() === 0) return false;
  await dialog.first().waitFor();
  await dialog.getByRole('button', { name: /Continue/u }).click();
  await dialog.first().waitFor({ state: 'detached' });
  return true;
}

async function enableAcrossTable(page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const toggle = page.getByRole('button', { name: 'Across-the-table mode' });
  if (await toggle.getAttribute('aria-pressed') !== 'true') await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
}

const ticCell = i => `.tic-tac-toe-cell >> nth=${i}`;


try {
  for (const width of [320, 390, 430]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
    await stubAdsterraNetwork(context);
    await context.addInitScript(() => localStorage.setItem('nocharge-theme', 'light'));
    const page = await context.newPage();

    // ---- Tic-Tac-Toe: P1 turn, P2 turn, win and draw round-complete states ----
    await page.goto(`${origin}/arcade/tic-tac-toe/`);
    await page.locator('.arcade-tic-tac-toe').waitFor();
    await enableAcrossTable(page);
    await page.getByRole('button', { name: 'Start match' }).click();
    const label = `tic-tac-toe/${width}`;
    await assertToolbarFits(page, `${label} P1`);
    assert.match(await pill(page).innerText(), /to move/u, `${label}: P1 turn pill`);
    assert.equal(await transformOf(page, '.pass-play-settings-bar [data-pass-play-turn-indicator]'), IDENTITY, `${label}: top pill upright on P1`);

    // Every move that hands the device over must show a rotated notice while the top pill stays upright.
    const play = async cell => {
      await page.locator(ticCell(cell)).click();
      const dialog = page.getByRole('dialog', { name: /^Pass to /u });
      if (await dialog.count()) {
        await dialog.first().waitFor();
        await handoffPill(page).waitFor();
        // Only the notice addressed to Player 2 rotates; Player 1's notice stays upright.
        const toPlayer2 = (await dialog.first().getAttribute('aria-labelledby')) !== null && (await handoffPill(page).getAttribute('data-player')) === '2';
        assert.equal(await transformOf(page, '.pass-play-handoff [data-pass-play-turn-indicator]'), toPlayer2 ? FLIPPED : IDENTITY, `${label}: handoff notice rotation`);
        assert.equal(await transformOf(page, '.pass-play-settings-bar [data-pass-play-turn-indicator]'), IDENTITY, `${label}: top pill upright during handoff`);
        await continueIfHandoff(page);
      }
    };
    await play(0); // P1 moves, then the notice passes to P2
    await page.waitForTimeout(50);
    await assertToolbarFits(page, `${label} P2`);
    assert.match(await pill(page).innerText(), /Player 2 · to move/u, `${label}: P2 turn pill`);
    assert.equal(await transformOf(page, '.pass-play-settings-bar [data-pass-play-turn-indicator]'), IDENTITY, `${label}: top pill upright on P2`);
    await play(3); // P2 moves
    await page.waitForTimeout(50);
    assert.match(await pill(page).innerText(), /Player 1 · to move/u, `${label}: P1 turn pill again`);

    // Win round: X 0, O 3, X 1, O 4, X 2 completes the top row for Player 1.
    for (const cell of [1, 4, 2]) await play(cell);
    await page.waitForTimeout(100);
    assert.doesNotMatch(await pill(page).innerText(), /to move/u, `${label}: win round pill has no "to move"`);
    assert.match(await pill(page).innerText(), /Round over/u, `${label}: win round pill`);
    await page.goto(`${origin}/arcade/tic-tac-toe/`);
    await page.locator('.arcade-tic-tac-toe').waitFor();
    await enableAcrossTable(page);
    await page.getByRole('button', { name: 'Start match' }).click();

    // Draw round: X 0,2,3,7,8 and O 1,4,5,6 fill the board with no line.
    for (const cell of [0, 1, 2, 4, 3, 5, 7, 6, 8]) await play(cell);
    await page.waitForTimeout(100);
    assert.doesNotMatch(await pill(page).innerText(), /to move/u, `${label}: draw round pill has no "to move"`);
    assert.match(await pill(page).innerText(), /Round over/u, `${label}: draw round pill`);
    await assertToolbarFits(page, `${label} round-complete`);

    // ---- Mancala: P1 turn, then P2 turn after a real move ----
    await page.goto(`${origin}/arcade/mancala/`);
    await page.locator('[data-controls-ready="true"]').waitFor();
    await enableAcrossTable(page);
    const mLabel = `mancala/${width}`;
    await assertToolbarFits(page, `${mLabel} P1`);
    assert.match(await pill(page).innerText(), /Player 1 · to move/u, `${mLabel}: P1 turn pill`);
    await page.getByRole('button', { name: 'Player 1 pit 1, 4 stones' }).click();
    await continueIfHandoff(page);
    await page.waitForTimeout(100);
    assert.match(await pill(page).innerText(), /Player 2 · to move/u, `${mLabel}: P2 turn pill after handoff`);
    assert.equal(await transformOf(page, '.pass-play-settings-bar [data-pass-play-turn-indicator]'), IDENTITY, `${mLabel}: top pill upright on P2`);
    await assertToolbarFits(page, `${mLabel} P2`);

    await context.close();
  }
  console.log('Across-table Pass & Play checks passed at 320, 390, 430px.');
} finally {
  await browser.close();
  await server.close();
}
