import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { visibleTextContrast } from './visible-text-contrast.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { stubGa4Network } from './ga4-route-stub.mjs';
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const arcadeUtilityRoutes = new Set(['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/']);
const arcadeCount = [...sitemap.matchAll(/<loc>https:\/\/nocharge\.net([^<]*)<\/loc>/gu)]
  .map((match) => match[1])
  .filter((route) => /^\/arcade\/[^/]+\/$/u.test(route) && !arcadeUtilityRoutes.has(route)).length;
assert.ok(arcadeCount > 0, 'the built sitemap includes published Arcade game routes');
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
    assert.equal(await page.locator('section li').count(), arcadeCount, 'Trophy Case covers every published Arcade game');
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
  // Reload a historical schema-1 record: upgrades are additive and do not rewrite storage.
  const legacyContext = await browser.newContext();
  await stubAdsterraNetwork(legacyContext);
  await stubGa4Network(legacyContext);
  const legacy = {
    version: 1,
    firstSeen: '2024-02-29',
    lastSeen: '2024-02-29',
    actors: {
      'aaaaaaaa-aaaaaaaa': {
        1: { starts: [[1, 15]], sessions: [[1, 15]], wins: [[1, 5]] },
      },
    },
    tiers: { 1: 2 },
    badges: [0, 40, 41, 42],
    daily: [],
    bests: {},
    recent: {},
    activityDays: [],
    pinned: [42],
  };
  const rawLegacy = JSON.stringify(legacy);
  await legacyContext.addInitScript((raw) => {
    localStorage.setItem('nocharge-arcade-progression-v1', raw);
    localStorage.setItem(
      'nocharge:consent',
      JSON.stringify({ status: 'declined', updatedAt: Date.now() }),
    );
  }, rawLegacy);
  const legacyPage = await legacyContext.newPage();
  legacyPage.on('pageerror', (e) => errors.push(e.message));
  await legacyPage.goto(origin + '/arcade/trophies/');
  await legacyPage.getByRole('heading', { name: /^Level / }).waitFor();
  assert.ok(
    Number(
      (
        await legacyPage.getByRole('heading', { name: /^Level / }).textContent()
      ).match(/Level (\d+)/)[1],
    ) >= 3,
  );
  await legacyPage
    .getByRole('button', { name: 'Game Mastery', exact: true })
    .click();
  const sumMastery = legacyPage
    .locator('li')
    .filter({
      has: legacyPage.getByRole('link', { name: 'sum sprint', exact: true }),
    });
  assert.match(await sumMastery.innerText(), /Gold/);
  assert.match(await sumMastery.innerText(), /Silver ≥ 12 points/);
  assert.equal(
    await legacyPage.evaluate(() =>
      localStorage.getItem('nocharge-arcade-progression-v1'),
    ),
    rawLegacy,
  );
  await legacyContext.close();
  const context = await browser.newContext();
  await stubAdsterraNetwork(context);
  await stubGa4Network(context);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + '/arcade/simon/');
  await page.getByLabel('Calm cues').check();
  await page.getByRole('button', { name: 'Begin run', exact: true }).click();
  const cue = page.locator('.arcade-simon__pad[data-active="true"]');
  await cue.waitFor();
  const pad = await cue.getAttribute('data-pad');
  await page.waitForFunction(
    () =>
      document.querySelector('.arcade-simon')?.dataset.gameState === 'input',
  );
  await page.locator(`.arcade-simon__pad[data-pad="${pad}"]`).click();
  await page.waitForFunction(
    () =>
      document.querySelector('.arcade-simon')?.dataset.gameState ===
      'round-end',
  );
  const counts = () =>
    page.evaluate(() =>
      Object.values(
        JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1'))
          .actors,
      )
        .flatMap((g) => g[2]?.sessions ?? [])
        .reduce((n, [a, b]) => n + b - a + 1, 0),
    );
  assert.equal(
    await counts(),
    0,
    'an intermediate Simon round is not a completed run',
  );
  await page
    .getByRole('button', { name: 'Next sequence', exact: true })
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector('.arcade-simon')?.dataset.gameState === 'input',
  );
  const wrong = await page
    .locator('.arcade-simon__pad')
    .evaluateAll(
      (pads, first) => pads.find((p) => p.dataset.pad !== first).dataset.pad,
      pad,
    );
  await page.locator(`.arcade-simon__pad[data-pad="${wrong}"]`).click();
  await page.waitForFunction(
    () =>
      document.querySelector('.arcade-simon')?.dataset.gameState ===
      'game-over',
  );
  assert.equal(await counts(), 1);
  const simon = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1')),
  );
  assert.equal(simon.bests[2].score, 1);
  assert.ok(
    !simon.bests[2].milliseconds,
    'losses do not set fastest successful time',
  );
  await page.goto(origin + '/arcade/sum-sprint/');
  await page.clock.install();
  await page.locator('.module-actions .button--primary').click();
  for (let i = 0; i < 3; i++)
    await page.locator('.answer-choice[data-correct="true"]').click();
  await page.clock.runFor(61000);
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1'))
        ?.bests[1]?.score === 3,
  );
  await page.locator('.module-actions .button--primary').click();
  await page.locator('.answer-choice[data-correct="true"]').click();
  await page.clock.runFor(61000);
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('nocharge-arcade-progression-v1'))
          .bests[1].score,
    ),
    3,
    'a lower score never overwrites the personal best',
  );
  await context.close();
  for (const theme of ['light', 'dark']) {
    const contrastContext = await browser.newContext({
      reducedMotion: 'reduce',
    });
    await stubAdsterraNetwork(contrastContext);
    await stubGa4Network(contrastContext);
    await contrastContext.addInitScript(
      (theme) => localStorage.setItem('nocharge-theme', theme),
      theme,
    );
    const contrastPage = await contrastContext.newPage();
    for (const event of ['memorial-day', 'labor-day', 'thanksgiving'])
      for (const route of ['/arcade/trophies/', '/arcade/sync/']) {
        await contrastPage.goto(origin + route + '?previewEvent=' + event);
        await contrastPage.getByRole('button').last().waitFor();
        assert.deepEqual(
          await contrastPage.evaluate(visibleTextContrast),
          [],
          `${theme} ${event} ${route} text contrast`,
        );
      }
    await contrastContext.close();
  }
  const blocked = await browser.newContext();
  await stubAdsterraNetwork(blocked);
  await stubGa4Network(blocked);
  await blocked.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
  });
  const blockedPage = await blocked.newPage();
  blockedPage.on('pageerror', (e) => errors.push(e.message));
  await blockedPage.goto(origin + '/arcade/sum-sprint/');
  await blockedPage.clock.install();
  await blockedPage.locator('.module-actions .button--primary').click();
  await blockedPage.locator('.answer-choice[data-correct="true"]').click();
  await blockedPage.clock.runFor(61000);
  await blockedPage
    .getByRole('button', { name: 'Play again', exact: true })
    .click();
  assert.equal(
    await blockedPage.locator('.answer-choice:enabled').count(),
    4,
    'blocked progress storage leaves restart and input intact',
  );
  await blocked.close();
  assert.deepEqual(errors, []);
  console.log(
    `PASS Trophy Case ${arcadeCount} games, real QR/link, preview without writes, keyboard confirmation, hash cancel, invalid schema, reduced-motion 320/1440 reflow, no browser errors; real Simon/Sum Sprint reporting, seasonal contrast and blocked-storage restart`,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
