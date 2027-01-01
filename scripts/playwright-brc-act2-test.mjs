import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ logLevel: 'error', preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--no-sandbox'],
});

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  // 1. Seed a v1 save (no version field) at Act 1 finale and verify migration to v2
  await page.addInitScript(() => {
    if (!localStorage.getItem('brc_act1_state')) {
      localStorage.setItem('brc_act1_state', JSON.stringify({
        currentView: 'view-finale',
        inventory: [{ id: 'postcard-1958', name: '1958 Postcard', icon: 'postcard-1958' }],
        unlockedStates: {
          padlockUnlocked: true, fuseInstalled: true, radioKnobInstalled: true,
          powerRestored: true, floorOpened: true, tarpRemoved: true, carRestored: true,
        },
        restorationProgress: 100,
        playerName: 'Tester',
        arrivalSeen: true,
      }));
    }
  });

  await page.goto(`${origin}/experiences/barn-road-chronicles/`, { waitUntil: 'domcontentloaded' });
  const stage = page.locator('.experience-stage');
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  const root = page.locator('.brc-native-root');
  await root.locator('#game-viewport[data-view="view-finale"]').waitFor({ state: 'visible' });

  // Verify v1 inventory/flags preserved
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') || '{}'));
  assert.equal(migrated.inventory[0]?.id, 'postcard-1958');
  assert.equal(migrated.unlockedStates?.carRestored, true);

  // 2. Act 1 finale -> #btn-pine-valley -> Act 2 hub -> puzzles -> Act 2 finale
  await root.locator('#btn-pine-valley').click();
  await root.locator('#game-viewport[data-view="view-main-street"]').waitFor({ state: 'visible' });

  await root.locator('button[data-hotspot="ms-diner"]').click();
  await root.locator('#game-viewport[data-view="view-diner"]').waitFor({ state: 'visible' });
  await root.locator('button[data-hotspot="diner-booth"]').click();
  await root.locator('#btn-loot-collect').click();

  await root.locator('button[data-hotspot="back-main-street"]').click();
  await root.locator('button[data-hotspot="ms-clock-tower"]').click();
  await root.locator('button[data-hotspot="tower-plaque"]').click();
  await root.locator('#btn-loot-collect').click();

  await root.locator('button[data-hotspot="back-main-street"]').click();
  await root.locator('button[data-hotspot="ms-archive"]').click();
  await root.locator('button[data-hotspot="archive-cabinet"]').click();

  await root.locator('button[data-hotspot="back-main-street"]').click();
  await root.locator('button[data-hotspot="ms-cabin"]').click();
  await root.locator('button[data-hotspot="cabin-workbench"]').click();
  await root.locator('#act2-finale-card').waitFor({ state: 'visible' });
  assert.equal(await root.locator('#btn-act3-soon').isDisabled(), true);

  // 3. Menu flow: Pause -> Settings -> Resume -> Save & Quit to Title -> New Game
  await root.locator('#btn-menu').click();
  await root.locator('#pause-menu-modal[aria-hidden="false"]').waitFor();
  await root.locator('#btn-pause-settings').click();
  await root.locator('#settings-modal[aria-hidden="false"]').waitFor();
  await root.locator('#btn-settings-subtitles').click();
  await root.locator('#settings-close').click();

  await root.locator('#btn-menu').click();
  await root.locator('#btn-pause-quit').click();
  await root.locator('#title-menu-modal[aria-hidden="false"]').waitFor();
  await root.locator('#btn-title-new').click();
  await root.locator('#player-name-modal[aria-hidden="false"]').waitFor();

  const afterReset = await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') || '{}'));
  assert.equal(afterReset.version, 2);
  assert.equal(afterReset.act2?.unlocked, false);
  assert.equal(afterReset.act2?.completed, false);

  console.log('BRC Act 2 + Menus + Save v2 Playwright test passed.');
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
