// Browser check for the Color Studio workspace fixes (mobile):
// the ⋯ overflow menu reliably opens/closes with visible, tappable items
// inside the viewport; Save shows saved feedback; Fill all seams on a
// zero-seam sheet (Botanical Leaves) is a status-only no-op that pushes no
// undo step; Print sheet and Printable PDF live in the ⋯ menu; immersive
// mode tucks the chrome away. Runs on the production preview build at a
// phone viewport (390x844).
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ART_PATH = '/studio/color-studio/art/botanical-leaves/';

const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object', 'production preview listens on a TCP port');
const origin = `http://127.0.0.1:${address.port}`;

let browser;
try {
  browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    headless: true,
  });

  const routeExternal = async (route) => {
    const url = route.request().url();
    if (!/^https?:/u.test(url) || new URL(url).origin === origin) return route.continue();
    return route.abort();
  };

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  });
  await context.route('**/*', routeExternal);
  await context.addInitScript(() => {
    window.__printCalls = 0;
    window.print = () => { window.__printCalls += 1; };
  });
  const page = await context.newPage();
  const response = await page.goto(`${origin}${ART_PATH}`, { waitUntil: 'networkidle' });
  assert.equal(response?.status(), 200, `${ART_PATH} responds successfully`);
  await page.waitForSelector('.studio-stage__fill', { timeout: 15000 });
  await page.getByRole('button', { name: 'Fill all seams' }).waitFor({ state: 'visible', timeout: 15000 });

  // No horizontal page overflow at phone width.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `no horizontal overflow at 390px (overflow ${overflow}px)`);

  // 1) ⋯ menu toggles reliably and its items stay inside the viewport.
  const moreButton = page.getByRole('button', { name: 'More actions' });
  await moreButton.click();
  const printItem = page.getByRole('menuitem', { name: 'Print sheet…' });
  await printItem.waitFor({ state: 'visible', timeout: 5000 });
  const menuBox = await page.locator('.studio-menu__list--overflow').boundingBox();
  assert.ok(menuBox, 'overflow menu has a layout box');
  assert.ok(menuBox.x >= 0 && menuBox.x + menuBox.width <= 391, `overflow menu fits horizontally (x=${menuBox.x} w=${menuBox.width})`);
  assert.ok(menuBox.y >= 0, 'overflow menu opens below the workbar inside the viewport');
  assert.ok(await page.getByRole('menuitem', { name: 'Printable PDF' }).isVisible(), 'overflow menu offers Printable PDF');
  assert.ok(await page.getByRole('menuitem', { name: 'Full-screen coloring' }).isVisible(), 'overflow menu offers full-screen coloring');
  await moreButton.click();
  await page.waitForFunction(() => !document.querySelector('.studio-menu__list--overflow'), null, { timeout: 5000 });
  await moreButton.click();
  await printItem.waitFor({ state: 'visible', timeout: 5000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.studio-menu__list--overflow'), null, { timeout: 5000 });

  // 2) Save visibly persists and reports back.
  await page.getByRole('button', { name: 'Save on this device' }).click();
  await page.waitForFunction(
    () => /Saved on this device/u.test(document.querySelector('.studio-workstatus')?.textContent ?? ''),
    null,
    { timeout: 15000 },
  );
  const saveLabel = await page.getByRole('button', { name: 'Save on this device' }).innerText();
  assert.ok(/Saved/u.test(saveLabel), `Save button shows saved feedback (saw "${saveLabel}")`);

  // 3) Fill all seams on a zero-seam sheet: status only, no undo snapshot.
  const undo = page.getByRole('button', { name: /^Undo($| )/u });
  assert.ok(await undo.isDisabled(), 'undo starts disabled on a fresh sheet');
  await page.getByRole('button', { name: 'Fill all seams' }).click();
  await page.waitForFunction(
    () => /no seams to fill/u.test(document.querySelector('.studio-workstatus')?.textContent ?? ''),
    null,
    { timeout: 5000 },
  );
  assert.ok(await undo.isDisabled(), 'zero-seam Fill all seams pushes no undo step');

  // 4) Print sheet from the ⋯ menu invokes window.print exactly once.
  await moreButton.click();
  await page.getByRole('menuitem', { name: 'Print sheet…' }).click();
  await page.waitForFunction(() => window.__printCalls === 1, null, { timeout: 5000 });

  // 5) Immersive mode tucks the chrome away and exits cleanly.
  await moreButton.click();
  await page.getByRole('menuitem', { name: 'Full-screen coloring' }).click();
  await page.waitForSelector('.studio-workspace--immersive', { timeout: 5000 });
  const statusDisplay = await page.locator('.studio-workstatus').evaluate((el) => getComputedStyle(el).display);
  assert.equal(statusDisplay, 'none', 'immersive mode hides the status line');
  await page.getByRole('button', { name: 'Exit full screen' }).click();
  await page.waitForFunction(() => !document.querySelector('.studio-workspace--immersive'), null, { timeout: 5000 });

  await context.close();
  console.log('Studio workspace browser checks passed (mobile ⋯ toggle, Save feedback, zero-seam fill no-op, print menu, immersive mode).');
} finally {
  if (browser) await browser.close();
  await server.close();
}
