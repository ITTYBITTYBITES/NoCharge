import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  const viewports = [{ width: 360, height: 844 }, { width: 412, height: 844 }, { width: 1440, height: 900 }];
  const unitWidths = {
    'home-footer': [728, 320], 'arcade-hub-footer': [728, 320], 'tools-hub-top': [728, 320],
    'printables-hub-top': [728, 320], 'printables-hub-footer': [728, 468, 320],
    'tools-detail-mid-documentation': [728, 468, 320], 'tools-detail-post-documentation': [728, 300],
    'printables-detail-below-sheet': [728, 300], 'printables-detail-related-footer': [728, 300],
    'arcade-gameplay-leaderboard': [728, 468, 320], 'guides-hub-top': [728, 320],
    'guides-hub-footer': [728, 320], 'guides-detail-mid-editorial': [728, 300],
    'guides-detail-late-editorial': [728, 300], 'guides-detail-footer': [728, 320], 'articles-hub-top': [728, 320],
    'articles-detail-inline': [728, 468, 320], 'articles-detail-late-inline': [728, 468, 320],
    'setup-hub-top': [728, 320], 'setup-detail-inline': [728, 468, 320],
    'experience-detail-after-interaction': [728, 320],
  };
  for (const mode of ['light', 'dark', 'auto']) for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    await stubAdsterraNetwork(context);
    await context.addInitScript(mode => { localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode); localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() })); }, mode);
    const page = await context.newPage();
    for (const route of ['/', '/arcade/', '/tools/', '/printables/', '/guides/', '/articles/', '/tools/word-counter/', '/printables/garden-path-maze/', '/arcade/word-loom/', '/experiences/shattered-foil/', '/guides/a-local-first-workflow-for-browser-tools/', '/articles/free-browser-games-no-account/', '/articles/checkers-variant-and-mandatory-captures/', '/setup/', '/setup/60-keyboards-and-arrow-key-access/']) {
      await page.goto(`${origin}${route}${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
      // Shattered Foil declares `fullscreenBanner: 'hidden'`, so its rail is
      // measured in the readable page state; the immersive stage must then drop
      // the slot entirely instead of leaving a creative behind a hidden box.
      await page.waitForFunction(() => document.querySelectorAll('.ad-slot[data-ad-status="active"]').length > 0);
      const slots = page.locator('.ad-slot[data-ad-status="active"]');
      assert.ok(await slots.count(), route);
      for (const slot of await slots.all()) {
        await slot.waitFor({ state: 'attached' });
        const slotId = await slot.getAttribute('data-ad-slot');
        const { slotWidth, horizontalPadding } = await slot.evaluate(node => ({
          slotWidth: node.clientWidth,
          horizontalPadding: (parseFloat(getComputedStyle(node).paddingLeft) || 0) + (parseFloat(getComputedStyle(node).paddingRight) || 0),
        }));
        const available = slotWidth - horizontalPadding;
        const expectedWidth = unitWidths[slotId]?.find(width => available >= width) ?? null;
        if (expectedWidth) await slot.locator('iframe[data-ad-frame]').waitFor({ state: 'attached' });
        else assert.equal(await slot.locator('iframe[data-ad-frame]').count(), 0, `${route} ${slotId} leaves a too-narrow creative empty`);
        const dimensions = await slot.evaluate(node => {
          const before = node.getBoundingClientRect();
          const anchor = node.closest('[data-article-ad-anchor]');
          const anchorBefore = anchor ? anchor.getBoundingClientRect() : null;
          const frame = node.querySelector('iframe'); const unit = node.getAttribute('data-ad-unit');
          frame?.remove(); node.removeAttribute('data-ad-unit');
          const empty = node.getBoundingClientRect();
          const anchorEmpty = anchor ? anchor.getBoundingClientRect() : null;
          if (unit) node.setAttribute('data-ad-unit', unit); if (frame) node.append(frame);
          const restored = node.getBoundingClientRect();
          const surface = node.closest('.experience-stage')?.querySelector('.experience-stage__surface')?.getBoundingClientRect();
          return {
            before: before.height, empty: empty.height, restored: restored.height,
            min: parseFloat(getComputedStyle(node).minHeight),
            gap: surface ? restored.top - surface.bottom : null,
            anchorBefore: anchorBefore?.height ?? null, anchorEmpty: anchorEmpty?.height ?? null,
          };
        });
        assert.ok(dimensions.min > 0 && dimensions.empty > 0, `${route}: reserved ${JSON.stringify(dimensions)}`);
        assert.ok(Math.abs(dimensions.before - dimensions.empty) < 1 && Math.abs(dimensions.restored - dimensions.empty) < 1, `${route}: stable height ${JSON.stringify(dimensions)}`);
        if (dimensions.anchorBefore !== null) {
          assert.ok(Math.abs(dimensions.anchorBefore - dimensions.anchorEmpty) < 1,
            `${route} ${slotId}: the authored article anchor reserves a stable height (${JSON.stringify(dimensions)})`);
        }
        if (dimensions.gap !== null) assert.ok(dimensions.gap >= -1, `${route}: banner stays outside play surface`);
      }
      if (route.startsWith('/experiences/')) {
        const stage = page.locator('.experience-stage');
        await stage.getByRole('button', { name: 'Play', exact: true }).click();
        await stage.locator('.shattered-foil-root').waitFor();
        assert.equal(await page.locator('[data-ad-slot="experience-detail-after-interaction"]').count(), 0,
          `${route}: the hidden-banner policy unmounts the rail while the stage owns the viewport`);
        assert.equal(await page.locator('.ad-slot[data-ad-status="active"]').count(), 0, `${route}: no creative stays mounted behind the hidden rail`);
        const stageBox = await stage.boundingBox();
        assert.ok(stageBox && stageBox.height > 0, `${route}: the stage keeps its box without the rail`);
      }
    }
    await context.close();
  }
  console.log('Ad reservations checked before/after creative presence across themes and viewports.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
