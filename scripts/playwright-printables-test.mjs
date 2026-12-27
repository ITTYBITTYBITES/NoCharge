import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { ADSTERRA_CREATIVE_PATTERN, isAdsterraDeliveryUrl, stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { isSpeculativePrefetchAbort } from './network-noise.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const sitemapXml = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const guideRoutes = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/gu)]
  .map(([, canonical]) => new URL(canonical).pathname)
  .filter((route) => /^\/guides\/[^/]+\/$/u.test(route));
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile-360', width: 360, height: 844 },
  { name: 'mobile-412', width: 412, height: 844 },
];
const contentLoader = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
let expandedSheets;
let gardenPathMazeSolutionPath;
try {
  const { expandedPrintables } = await contentLoader.ssrLoadModule('/src/content/printable-expansion.ts');
  const { gardenPathMazeSolutionPath: originalGardenPath } = await contentLoader.ssrLoadModule('/src/content/garden-path-maze.ts');
  gardenPathMazeSolutionPath = originalGardenPath;
  const { mazePrintables } = await contentLoader.ssrLoadModule('/src/content/maze-batch.ts');
  expandedSheets = [
    ...expandedPrintables.map((entry) => ({ path: `/printables/${entry.slug}/`, title: entry.title, answerKey: entry.answerKeyAvailable })),
    ...mazePrintables.map((entry) => ({ path: `/printables/${entry.slug}/`, title: entry.title, answerKey: entry.answerKeyAvailable, activity: entry.sheetData?.activity })),
  ];
} finally {
  await contentLoader.close();
}
const sheets = [
  ...expandedSheets,
  { path: '/printables/moonlit-6x6-sudoku/', title: 'Moonlit 6×6 Sudoku', answerKey: true },
  { path: '/printables/flower-garden-nonogram/', title: 'Flower Garden 5×5 Nonogram', answerKey: true },
  { path: '/printables/mini-4x4-sudoku/', title: 'Pocket 4×4 Mini Sudoku', answerKey: true },
  { path: '/printables/garden-path-maze/', title: 'Garden Path Mini Maze', answerKey: true },
  { path: '/printables/space-word-search/', title: 'Space Word Search', answerKey: true },
  { path: '/printables/caesar-cipher-cryptogram/', title: 'Small Clues Caesar Cipher', answerKey: true },
  { path: '/printables/pixel-sail-color-by-number/', title: 'Pixel Sail Color by Number', answerKey: true },
  { path: '/printables/game-level-design-grid/', title: 'Grid Game Level Designer', answerKey: false },
  { path: '/printables/beat-chart-pacing-curve/', title: 'Beat Chart & Pacing Curve', answerKey: false },
  { path: '/printables/level-design-document-one-page/', title: 'One-Page Level Design Document', answerKey: false },
  { path: '/printables/blockout-greybox-checklist/', title: 'Blockout & Greybox Checklist', answerKey: false },
  { path: '/printables/top-down-graph-sketch-sheet/', title: 'Top-Down Graph Sketch Sheet', answerKey: false },
  { path: '/printables/isometric-room-elevation-grid/', title: 'Isometric Room & Elevation Grid', answerKey: false },
  { path: '/printables/encounter-combat-arena-planner/', title: 'Encounter & Combat Arena Planner', answerKey: false },
  { path: '/printables/sightline-framing-landmark-sheet/', title: 'Sightline, Framing & Landmark Sheet', answerKey: false },
  { path: '/printables/spatial-flow-loop-diagram/', title: 'Spatial Flow & Loop Diagram', answerKey: false },
  { path: '/printables/lock-key-progression-matrix/', title: 'Lock & Key Progression Matrix', answerKey: false },
  { path: '/printables/environmental-storytelling-board/', title: 'Environmental Storytelling Board', answerKey: false },
  { path: '/printables/risk-reward-loot-placement-sheet/', title: 'Risk-Reward & Loot Placement Sheet', answerKey: false },
  { path: '/printables/player-metrics-jump-reach-reference/', title: 'Player Metrics & Jump Reach Reference', answerKey: false },
  { path: '/printables/puzzle-dependency-chart/', title: 'Puzzle Dependency Chart', answerKey: false },
  { path: '/printables/stealth-patrol-vision-cone-planner/', title: 'Stealth Patrol & Vision Cone Planner', answerKey: false },
  { path: '/printables/lighting-mood-color-script-strip/', title: 'Lighting, Mood & Color Script Strip', answerKey: false },
  { path: '/printables/audio-zones-ambience-cue-sheet/', title: 'Audio Zones & Ambience Cue Sheet', answerKey: false },
  { path: '/printables/playtest-heat-map-friction-log/', title: 'Playtest Heat-Map & Friction Log', answerKey: false },
  { path: '/printables/polish-pass-qa-sign-off-sheet/', title: 'Polish Pass & QA Sign-Off Sheet', answerKey: false },
  { path: '/printables/one-room-puzzle-map/', title: 'One Room Puzzle Map', answerKey: false },
  { path: '/printables/dots-and-boxes-pass-and-play/', title: 'Dots & Boxes Pass-and-Play', answerKey: false },
  { path: '/printables/fleet-grid-battleship/', title: 'Fleet Grid Battleship', answerKey: false },
  { path: '/printables/ultimate-tic-tac-toe-board/', title: 'Ultimate Tic-Tac-Toe Board', answerKey: false },
  { path: '/printables/two-player-hangman/', title: 'Two-Player Hangman Word Sheet', answerKey: false },
  { path: '/printables/game-night-scorecard/', title: 'Game Night Multiplayer Scorecard', answerKey: false },
  { path: '/printables/multiplication-mosaic/', title: 'Multiplication Mosaic', answerKey: true },
  { path: '/printables/weekly-reading-log/', title: 'Weekly Reading Log', answerKey: false },
];
const directories = [
  { path: '/printables/', title: 'Printables for a quieter kind of focus.' },
  { path: '/printables/categories/puzzles-logic/', title: 'Puzzles & Logic' },
  { path: '/printables/categories/words-language/', title: 'Words & Language' },
  { path: '/printables/categories/learning-practice/', title: 'Learning & Practice' },
  { path: '/printables/categories/planning-logs/', title: 'Planning & Logs' },
  { path: '/printables/categories/art-design/', title: 'Art & Design' },
  { path: '/printables/categories/tabletop-game-night/', title: 'Tabletop & Game Night' },
];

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
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
const adsterraAbortedRequests = [];
const externalRequests = [];
const adsterraRequests = [];
const nonGetRequests = [];
let routeVisits = 0;
let overflowChecks = 0;
let interactionChecks = 0;
let printChecks = 0;

function pdfSummary(pdf) {
  const source = pdf.toString('latin1');
  const pageCount = [...source.matchAll(/\/Type\s*\/Page\b/gu)].length;
  const mediaBoxes = [...source.matchAll(/\/MediaBox\s*\[([^\]]+)\]/gu)].map(([, values]) =>
    values.trim().split(/\s+/u).map(Number),
  );
  return { pageCount, mediaBoxes };
}

async function expectNoHorizontalOverflow(page, viewportName) {
  const state = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    width: window.innerWidth,
  }));
  const expectedWidth = viewportName === 'mobile-360' ? 360 : viewportName === 'mobile-412' ? 412 : 1440;
  assert.equal(state.width, expectedWidth, `${viewportName} viewport is correct`);
  assert.ok(state.html <= state.client + 1 && state.body <= state.client + 1,
    `${viewportName} has no horizontal overflow (${JSON.stringify(state)})`);
  overflowChecks += 1;
}

async function openRoute(page, route, expectedTitle) {
  await page.emulateMedia({ media: 'screen' });
  const response = await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' });
  assert.equal(response?.status(), 200, `${route} responds successfully`);
  assert.equal((await page.locator('.page-intro h1').innerText()).trim(), expectedTitle, `${route} has the expected visible page heading`);
  routeVisits += 1;
}

async function assertAdSlotsCollapseForPrint(page, route) {
  const state = await page.evaluate(() => [...document.querySelectorAll('[data-ad-slot]')].map((slot) => {
    const style = getComputedStyle(slot);
    const rect = slot.getBoundingClientRect();
    return {
      id: slot.getAttribute('data-ad-slot'),
      display: style.display,
      minHeight: style.minHeight,
      height: rect.height,
      width: rect.width,
      marginTop: style.marginTop,
      marginBottom: style.marginBottom,
      padding: style.padding,
    };
  }));
  assert.ok(state.length > 0, `${route} has an ad placement to verify in print`);
  for (const slot of state) {
    assert.equal(slot.display, 'none', `${route} hides ${slot.id} in print`);
    assert.equal(slot.minHeight, '0px', `${route} removes the reserved minimum height for ${slot.id}`);
    assert.equal(slot.height, 0, `${route} leaves no printed box for ${slot.id}`);
    assert.equal(slot.width, 0, `${route} leaves no printed width for ${slot.id}`);
    assert.equal(slot.marginTop, '0px', `${route} removes the top margin for ${slot.id}`);
    assert.equal(slot.marginBottom, '0px', `${route} removes the bottom margin for ${slot.id}`);
    assert.equal(slot.padding, '0px', `${route} removes the padding for ${slot.id}`);
  }
  return state.length;
}

function assertPdfPaper(pdf, size, route) {
  const expected = size === 'letter' ? [612, 792] : [595, 842];
  assert.ok(pdf.pageCount > 0, `${route} ${size} PDF has at least one content page`);
  assert.equal(pdf.mediaBoxes.length, pdf.pageCount, `${route} ${size} PDF declares every page size`);
  for (const [left, bottom, right, top] of pdf.mediaBoxes) {
    assert.ok(Math.abs(left) < 1 && Math.abs(bottom) < 1 && Math.abs(right - expected[0]) < 1 && Math.abs(top - expected[1]) < 1,
      `${route} ${size} PDF uses the correct page dimensions (${left}, ${bottom}, ${right}, ${top})`);
  }
}

try {
  browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route('**/*', async (route) => {
    const requestUrl = route.request().url();
    if (!/^https?:/u.test(requestUrl)) return route.continue();
    if (new URL(requestUrl).origin !== origin) {
      externalRequests.push(requestUrl);
      return route.abort();
    }
    return route.continue();
  });
  await stubAdsterraNetwork(context, (requestUrl) => adsterraRequests.push(requestUrl));
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', (request) => {
    const requestUrl = request.url();
    if ((isAdsterraDeliveryUrl(requestUrl) || ADSTERRA_CREATIVE_PATTERN.test(requestUrl))
      && request.failure()?.errorText === 'net::ERR_ABORTED') {
      adsterraAbortedRequests.push(`${request.method()} ${requestUrl}`);
      return;
    }
    if (isSpeculativePrefetchAbort(request, origin)) return;
    failedRequests.push(`${request.method()} ${requestUrl}: ${request.failure()?.errorText ?? 'unknown error'}`);
  });
  page.on('request', (request) => { if (!['GET', 'HEAD'].includes(request.method())) nonGetRequests.push(`${request.method()} ${request.url()}`); });

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const directory of directories) {
      await openRoute(page, directory.path, directory.title);
      await expectNoHorizontalOverflow(page, viewport.name);
      const expectedDirectorySlots = directory.path === '/printables/'
        ? ['printables-hub-top', 'printables-hub-footer']
        : ['printables-category-footer'];
      assert.deepEqual(
        await page.locator('[data-ad-slot]').evaluateAll((slots) => slots.map((slot) => slot.getAttribute('data-ad-slot'))),
        expectedDirectorySlots,
        `${directory.path} has exactly its approved directory ad slots`,
      );
      if (directory.path === '/printables/') {
        assert.ok(await page.getByRole('navigation', { name: 'Printable topics', exact: true }).isVisible(), 'Printables hub exposes a labeled category navigation');
        assert.ok(await page.getByRole('link', { name: /Puzzles & Logic/u }).count() > 0, 'Printables hub links to its puzzle category');
      }
      await page.emulateMedia({ media: 'print' });
      await assertAdSlotsCollapseForPrint(page, directory.path);
      printChecks += 1;
      await page.emulateMedia({ media: 'screen' });
    }
    for (const sheetInfo of sheets) {
      await openRoute(page, sheetInfo.path, sheetInfo.title);
      const placement = await page.evaluate(() => {
        const root = document.querySelector('.printable-page');
        const children = [...(root?.children ?? [])];
        const indexOf = (selector) => children.findIndex((child) => child.matches(selector));
        const lower = document.querySelector('[data-ad-slot="printables-detail-below-sheet"]');
        const relatedAd = document.querySelector('[data-ad-slot="printables-detail-related-footer"]');
        const sheet = document.querySelector('[data-printable-sheet]');
        const controls = document.querySelector('.printable-page-tools');
        const related = document.querySelector('.printable-page__related');
        const back = document.querySelector('.printable-page__back');
        const box = (element) => {
          const rect = element.getBoundingClientRect();
          return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
        };
        const distance = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
        const follows = (first, next) => Boolean(first && next && (first.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING));
        const sheetBox = box(sheet); const lowerBox = box(lower); const controlsBox = box(controls);
        const relatedBox = box(related); const relatedAdBox = box(relatedAd); const backBox = box(back);
        return {
          ids: [...document.querySelectorAll('[data-ad-slot]')].map((slot) => slot.getAttribute('data-ad-slot')),
          controls: indexOf('.printable-page-tools'),
          sheet: indexOf('[data-printable-sheet]'),
          belowSheet: indexOf('[data-ad-slot="printables-detail-below-sheet"]'),
          after: indexOf('.printable-page__after'),
          belowInsideSheet: sheet.contains(lower),
          relatedAdInsideSheet: sheet.contains(relatedAd),
          relatedAdInsideAfter: document.querySelector('.printable-page__after').contains(relatedAd),
          relatedAdAfterRelated: follows(related, relatedAd),
          relatedAdBeforeBack: follows(relatedAd, back),
          sheetToLowerGap: lowerBox.top - sheetBox.bottom,
          relatedToAdGap: relatedAdBox.top - relatedBox.bottom,
          adToBackGap: backBox.top - relatedAdBox.bottom,
          controlsToLowerDistance: distance(controlsBox, lowerBox),
          controlsToRelatedDistance: distance(controlsBox, relatedAdBox),
          lowerOverlapsControls: distance(controlsBox, lowerBox) === 0,
          relatedOverlapsControls: distance(controlsBox, relatedAdBox) === 0,
        };
      });
      assert.deepEqual(placement.ids, ['printables-detail-below-sheet', 'printables-detail-related-footer'], `${sheetInfo.title} has two printable ad placements`);
      assert.ok(placement.controls < placement.sheet && placement.sheet < placement.belowSheet && placement.belowSheet < placement.after,
        `${sheetInfo.title} first ad is after the complete sheet, not beside its primary controls`);
      assert.equal(placement.belowInsideSheet, false, `${sheetInfo.title} below-sheet ad is outside the printable sheet`);
      assert.equal(placement.relatedAdInsideSheet, false, `${sheetInfo.title} related-footer ad is outside the printable sheet`);
      assert.equal(placement.relatedAdInsideAfter, true, `${sheetInfo.title} related-footer ad is between major after-sheet sections`);
      assert.equal(placement.relatedAdAfterRelated, true, `${sheetInfo.title} related-footer ad follows related content`);
      assert.equal(placement.relatedAdBeforeBack, true, `${sheetInfo.title} related-footer ad precedes the back link`);
      assert.ok(placement.sheetToLowerGap >= 24, `${sheetInfo.title} below-sheet ad is separated from the whole paper sheet (${placement.sheetToLowerGap}px)`);
      assert.ok(placement.relatedToAdGap >= 24 && placement.adToBackGap >= 16,
        `${sheetInfo.title} related-footer ad is separated from related content and back navigation (${placement.relatedToAdGap}px / ${placement.adToBackGap}px)`);
      assert.ok(placement.controlsToLowerDistance >= 24 && placement.controlsToRelatedDistance >= 24
        && !placement.lowerOverlapsControls && !placement.relatedOverlapsControls,
        `${sheetInfo.title} detail ads stay clear of primary print/download controls`);
      assert.equal(await page.locator('[data-printable-sheet]').count(), 1, `${sheetInfo.title} has one clearly identified sheet`);
      assert.equal(await page.getByRole('group', { name: 'Printable page controls' }).count(), 1, `${sheetInfo.title} controls are grouped and named`);
      const accessibilityState = await page.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
        const labels = [...document.querySelectorAll('[aria-labelledby]')]
          .flatMap((element) => (element.getAttribute('aria-labelledby') ?? '').split(/\s+/u));
        const controls = [...document.querySelectorAll('.printable-page-tools button, .printable-page-tools input, .printable-page-tools select')];
        return {
          duplicateIds: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))],
          missingLabelTargets: labels.filter((id) => !ids.includes(id)),
          unnamedControls: controls.filter((element) => !element.getAttribute('aria-label')
            && !element.getAttribute('aria-labelledby') && !element.textContent?.trim()
            && !element.closest('label')).length,
          brokenControlTargets: controls.map((element) => element.getAttribute('aria-controls'))
            .filter((id) => id && !document.getElementById(id)),
        };
      });
      assert.deepEqual(accessibilityState.duplicateIds, [], `${sheetInfo.title} has no duplicate IDs`);
      assert.deepEqual(accessibilityState.missingLabelTargets, [], `${sheetInfo.title} has no broken aria-labelledby references`);
      assert.equal(accessibilityState.unnamedControls, 0, `${sheetInfo.title} controls have accessible names`);
      assert.deepEqual(accessibilityState.brokenControlTargets, [], `${sheetInfo.title} aria-controls references resolve`);
      await expectNoHorizontalOverflow(page, viewport.name);

      const sheet = page.locator('[data-printable-sheet]');
      const paperSelect = page.getByRole('combobox', { name: 'Paper size' });
      assert.equal(await sheet.getAttribute('data-paper-size'), 'letter', `${sheetInfo.title} starts in US Letter mode`);
      assert.equal(await paperSelect.inputValue(), 'letter', `${sheetInfo.title} exposes the US Letter option as selected`);

      if (sheetInfo.answerKey) {
        const answerKey = page.locator('#printable-answer-key');
        const toggle = page.getByRole('button', { name: 'Show answer key' });
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false', `${sheetInfo.title} starts with a collapsed answer key`);
        assert.equal(await answerKey.isVisible(), false, `${sheetInfo.title} does not expose a hidden answer key on screen`);
        if (sheetInfo.activity?.type === 'maze') {
          const unsolvedBoards = page.locator('[data-printable-sheet] .paper-maze[data-maze-solution="false"]');
          assert.equal(await unsolvedBoards.count(), sheetInfo.activity.companion ? 2 : 1, `${sheetInfo.title} shows its fixed board orientation and expected number of unsolved mazes`);
          assert.equal(await page.locator('[data-printable-sheet] .paper-maze[data-maze-solution="false"] .is-solution-path').count(), 0,
            `${sheetInfo.title} keeps the answer route off the puzzle surface`);
        } else if (sheetInfo.path === '/printables/garden-path-maze/') {
          assert.equal(await page.locator('[data-printable-sheet] .printable-maze-grid:not(.printable-maze-grid--answer) .printable-maze-cell').count(), 225,
            'P03-01 retains its complete 15×15 original grid');
          assert.equal(await page.locator('[data-printable-sheet] .printable-maze-grid:not(.printable-maze-grid--answer) .printable-maze-cell.is-solution-path').count(), 0,
            'P03-01 keeps its separate solution hidden');
        }
        await toggle.click();
        assert.equal(await page.getByRole('button', { name: 'Hide answer key' }).getAttribute('aria-expanded'), 'true', `${sheetInfo.title} announces its expanded answer key`);
        assert.equal(await answerKey.isVisible(), true, `${sheetInfo.title} reveals its answer key on request`);
        if (sheetInfo.activity?.type === 'maze') {
          const solvedBoards = page.locator('#printable-answer-key .paper-maze[data-maze-solution="true"]');
          assert.equal(await solvedBoards.count(), sheetInfo.activity.companion ? 2 : 1, `${sheetInfo.title} shows the verified solution without changing the puzzle board`);
          const expectedPathCells = sheetInfo.activity.route.length + (sheetInfo.activity.companion?.route.length ?? 0);
          assert.equal(await page.locator('#printable-answer-key .paper-maze .is-solution-path').count(), expectedPathCells,
            `${sheetInfo.title} answer key highlights exactly the validated route cells`);
        } else if (sheetInfo.path === '/printables/garden-path-maze/') {
          assert.equal(await page.locator('#printable-answer-key .printable-maze-cell.is-solution-path').count(), gardenPathMazeSolutionPath.length,
            'P03-01 answer key highlights exactly the reviewed original route');
        }
        await page.getByRole('button', { name: 'Hide answer key' }).click();
        assert.equal(await answerKey.isVisible(), false, `${sheetInfo.title} can hide its answer key again`);
        interactionChecks += 1;
      } else {
        assert.equal(await page.getByRole('button', { name: /answer key/iu }).count(), 0, `${sheetInfo.title} correctly has no answer-key control`);
      }

      await page.emulateMedia({ media: 'print' });
      const letterPrintState = await page.evaluate(() => ({
        media: window.matchMedia('print').matches,
        page: getComputedStyle(document.querySelector('[data-printable-sheet]')).page,
        sheetDisplay: getComputedStyle(document.querySelector('[data-printable-sheet]')).display,
        controlsDisplay: getComputedStyle(document.querySelector('.printable-page-tools')).display,
        afterDisplay: getComputedStyle(document.querySelector('.printable-page__after')).display,
        headerDisplay: getComputedStyle(document.querySelector('.site-header')).display,
        footerDisplay: getComputedStyle(document.querySelector('.site-footer')).display,
        answerDisplay: document.querySelector('#printable-answer-key')
          ? getComputedStyle(document.querySelector('#printable-answer-key')).display
          : null,
      }));
      assert.equal(letterPrintState.media, true, `${sheetInfo.title} enters print media`);
      assert.equal(letterPrintState.page, 'printable-letter', `${sheetInfo.title} selects the US Letter page rule`);
      assert.equal(letterPrintState.sheetDisplay, 'grid', `${sheetInfo.title} keeps its sheet visible in print`);
      assert.equal(letterPrintState.controlsDisplay, 'none', `${sheetInfo.title} removes controls from print`);
      assert.equal(letterPrintState.afterDisplay, 'none', `${sheetInfo.title} removes related content and notes from print`);
      assert.equal(letterPrintState.headerDisplay, 'none', `${sheetInfo.title} removes the site header from print`);
      assert.equal(letterPrintState.footerDisplay, 'none', `${sheetInfo.title} removes the site footer from print`);
      if (sheetInfo.answerKey) assert.equal(letterPrintState.answerDisplay, 'none', `${sheetInfo.title} omits an unrequested answer key from print`);
      await assertAdSlotsCollapseForPrint(page, sheetInfo.path);
      printChecks += 2;

      await page.emulateMedia({ media: 'screen' });
      await paperSelect.selectOption('a4');
      assert.equal(await sheet.getAttribute('data-paper-size'), 'a4', `${sheetInfo.title} updates the sheet to A4`);
      assert.ok((await page.locator('.printable-controls-note').innerText()).includes('A4'), `${sheetInfo.title} announces the A4 selection`);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await sheet.evaluate((element) => getComputedStyle(element).page), 'printable-a4', `${sheetInfo.title} selects the A4 page rule`);
      assert.equal(await page.locator('.printable-page-tools').evaluate((element) => getComputedStyle(element).display), 'none', `${sheetInfo.title} still hides controls in A4 print mode`);
      await assertAdSlotsCollapseForPrint(page, sheetInfo.path);
      printChecks += 2;
      await page.emulateMedia({ media: 'screen' });

      if (viewport.name === 'desktop') {
        for (const size of ['letter', 'a4']) {
          await paperSelect.selectOption(size);
          await page.emulateMedia({ media: 'print' });
          await assertAdSlotsCollapseForPrint(page, sheetInfo.path);
          const pdf = pdfSummary(await page.pdf({ printBackground: true, preferCSSPageSize: true }));
          assert.equal(pdf.pageCount, 1, `${sheetInfo.title} ${size} PDF keeps the puzzle on one page with no ad reservation pages`);
          assertPdfPaper(pdf, size, sheetInfo.path);
          printChecks += 3;
          await page.emulateMedia({ media: 'screen' });
        }
        if (sheetInfo.answerKey) {
          await page.getByRole('button', { name: 'Show answer key' }).click();
          for (const size of ['letter', 'a4']) {
            await paperSelect.selectOption(size);
            await page.emulateMedia({ media: 'print' });
            const answerState = await page.locator('#printable-answer-key').evaluate((element) => ({
              display: getComputedStyle(element).display,
              breakBefore: getComputedStyle(element).breakBefore,
            }));
            assert.equal(answerState.display, 'grid', `${sheetInfo.title} ${size} includes the requested answer key`);
            assert.equal(answerState.breakBefore, 'page', `${sheetInfo.title} ${size} starts the answer key on a separate page`);
            await assertAdSlotsCollapseForPrint(page, sheetInfo.path);
            const pdf = pdfSummary(await page.pdf({ printBackground: true, preferCSSPageSize: true }));
            assert.equal(pdf.pageCount, 2, `${sheetInfo.title} ${size} prints its requested answer key on one separate page`);
            assertPdfPaper(pdf, size, sheetInfo.path);
            printChecks += 5;
            await page.emulateMedia({ media: 'screen' });
          }
          await page.getByRole('button', { name: 'Hide answer key' }).click();
        }
        await paperSelect.selectOption('letter');
      }

      if (sheetInfo.path.endsWith('/space-word-search/')) {
        assert.equal(await page.locator('.printable-word-grid tr').count(), 8, 'word search has eight letter rows');
        assert.equal(await page.locator('.printable-word-grid tr').first().locator('td').count(), 8, 'word search has eight columns');
        assert.ok((await page.locator('.printable-activity').innerText()).includes('horizontal, vertical, or diagonal'), 'word-search directions are visible to users');
        const foundWord = page.getByRole('checkbox', { name: 'Mark STAR as found' });
        await foundWord.check();
        assert.ok((await page.locator('.printable-controls-note').innerText()).includes('1 of 4 words marked found'), 'word-search progress updates locally');
        await foundWord.uncheck();
        assert.ok((await page.locator('.printable-controls-note').innerText()).includes('0 of 4 words marked found'), 'word-search progress reverses when unchecked');
        interactionChecks += 2;

        await page.evaluate(() => {
          window.__nochargePrintInvoked = false;
          window.print = () => { window.__nochargePrintInvoked = true; };
        });
        await page.getByRole('button', { name: 'Print or save as PDF' }).click();
        assert.equal(await page.evaluate(() => window.__nochargePrintInvoked), true, 'print button opens the browser print action');
        interactionChecks += 1;
        await page.getByRole('combobox', { name: 'Paper size' }).selectOption('letter');
      }
    }
  }

  assert.ok(guideRoutes.length > 0, 'published printable-support and other guide detail routes are discoverable from the canonical sitemap');
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const route of guideRoutes) {
    await page.emulateMedia({ media: 'screen' });
    const response = await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200, `${route} guide route responds successfully`);
    assert.equal(await page.locator('.guide-article-body').count(), 1, `${route} renders its editorial body`);
    assert.equal(await page.locator('[data-ad-slot="guides-detail-mid-editorial"]').count(), 1, `${route} retains the standard mid-editorial guide placement`);
    assert.ok(await page.locator('.guide-article-body').locator('[data-ad-slot="guides-detail-mid-editorial"]').count(), `${route} places the guide ad at an editorial section boundary`);
    routeVisits += 1;
    await page.emulateMedia({ media: 'print' });
    await assertAdSlotsCollapseForPrint(page, route);
    for (const size of ['letter', 'a4']) {
      const pdf = pdfSummary(await page.pdf({ format: size === 'letter' ? 'Letter' : 'A4', printBackground: true, preferCSSPageSize: false }));
      assertPdfPaper(pdf, size, route);
      printChecks += 2;
    }
  }

  assert.deepEqual(externalRequests, [], 'printable and guide routes make no unapproved third-party requests');
  assert.ok(adsterraRequests.length > 0, 'active printable and guide placements load only through the Adsterra test stub');
  assert.ok(adsterraRequests.every((url) => isAdsterraDeliveryUrl(url) || ADSTERRA_CREATIVE_PATTERN.test(url)), 'every captured ad request targets an approved Adsterra delivery or creative host');
  assert.deepEqual(nonGetRequests, [], 'printable controls submit no form or page data');
  assert.deepEqual(failedRequests, [], 'all local, route-stubbed ad, and printable asset requests succeed');
  assert.deepEqual(pageErrors, [], 'printable and guide pages have no uncaught browser errors');
  assert.deepEqual(consoleErrors, [], 'printable and guide pages have no browser console errors');
  console.log(`Printables and guide browser/PDF checks passed: ${routeVisits} route visits across desktop/mobile/narrow, ${overflowChecks} overflow checks, ${interactionChecks} answer-key/local-progress/print-button interactions, ${printChecks} print-media/PDF assertions, ${adsterraRequests.length} Adsterra requests intercepted by test stubs (${adsterraAbortedRequests.length} benign aborts during route changes), and zero unapproved external requests or uploads.`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
