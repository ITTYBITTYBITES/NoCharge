import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--no-sandbox'],
});
const errors = [];
try {
  for (const width of [320, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: 'reduce',
    });
    await context.addInitScript(() =>
      localStorage.setItem(
        'nocharge:consent',
        JSON.stringify({ status: 'accepted', updatedAt: Date.now() }),
      ),
    );
    await stubAdsterraNetwork(context);
    await stubGa4Network(context);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin + '/arcade/trophies/');
    await page.getByRole('heading', { name: 'Level 1: Newcomer 1' }).waitFor();
    await page
      .getByRole('button', { name: 'Game Mastery', exact: true })
      .click();
    assert.equal(await page.locator('section li').count(), 32);
    await page.goto(origin + '/arcade/sync/');
    await page.getByRole('button', { name: 'Create sync link & QR' }).click();
    await page.getByAltText('Private Arcade progress sync QR code').waitFor();
    const link = await page.getByLabel('Private sync link').inputValue();
    assert.ok(link.includes('#sync='));
    const before = await page.evaluate(() =>
      localStorage.getItem('nocharge-arcade-progression-v1'),
    );
    await page.getByLabel('Sync link, payload or JSON').fill(link);
    await page
      .getByRole('button', { name: 'Preview backup', exact: true })
      .click();
    await page.getByRole('heading', { name: 'Confirm smart merge' }).waitFor();
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem('nocharge-arcade-progression-v1'),
      ),
      before,
    );
    await page
      .getByRole('button', { name: 'Confirm merge into this browser' })
      .focus();
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      'Confirm merge into this browser',
    );
    await page.keyboard.press('Enter');
    await page
      .getByText('Progress merged and saved locally.', { exact: true })
      .waitFor();
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')),
    );
    assert.equal(saved.version, 1);
    await page.goto(origin + new URL(link).pathname + new URL(link).hash);
    await page.getByRole('heading', { name: 'Confirm smart merge' }).waitFor();
    assert.ok(
      !(
        await page.evaluate(() => JSON.stringify(window.dataLayer ?? []))
      ).includes(new URL(link).hash.slice(6)),
    );
    await page.getByRole('button', { name: 'Cancel import' }).click();
    assert.deepEqual(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')),
      ),
      saved,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.getByLabel('Sync link, payload or JSON').fill('{"version":99}');
    await page
      .getByRole('button', { name: 'Preview backup', exact: true })
      .click();
    await page
      .getByText('Unsupported backup schema version.', { exact: true })
      .waitFor();
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS Trophy Case 32 games, real QR/link, preview without writes, keyboard confirmation, hash cancel, invalid schema, reduced-motion 320/1440 reflow, no browser errors',
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
