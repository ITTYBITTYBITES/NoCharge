import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { isAdsterraDeliveryUrl, stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const reportDirectory = path.join(root, '.nocharge-review', 'adsterra-placement');
const modes = ['light', 'dark'];
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 1000 },
  { name: 'mobile-360', width: 360, height: 844 },
  { name: 'mobile-412', width: 412, height: 844 },
];
const placements = [
  { route: '/', slotId: 'home-footer' },
  { route: '/arcade/', slotId: 'arcade-hub-footer' },
  { route: '/experiences/', slotId: 'experiences-hub-footer' },
  { route: '/tools/', slotId: 'tools-hub-top' },
  { route: '/printables/', slotId: 'printables-hub-top' },
  { route: '/guides/', slotId: 'guides-hub-top' },
  { route: '/guides/', slotId: 'guides-hub-footer' },
  { route: '/discover/', slotId: 'discover-footer' },
  { route: '/arcade/pattern-pairs/', slotId: 'arcade-gameplay-leaderboard' },
  { route: '/arcade/simon/', slotId: 'arcade-gameplay-leaderboard' },
  { route: '/experiences/barn-road-chronicles/', slotId: 'experience-detail-after-interaction' },
  { route: '/tools/word-counter/', slotId: 'tools-detail-mid-documentation' },
  { route: '/tools/word-counter/', slotId: 'tools-detail-post-documentation' },
  { route: '/guides/a-local-first-workflow-for-browser-tools/', slotId: 'guides-detail-mid-editorial' },
  { route: '/guides/a-local-first-workflow-for-browser-tools/', slotId: 'guides-detail-late-editorial' },
  { route: '/guides/a-local-first-workflow-for-browser-tools/', slotId: 'guides-detail-footer' },
  { route: '/articles/', slotId: 'articles-hub-top' },
  { route: '/articles/free-browser-games-no-account/', slotId: 'articles-detail-inline' },
  { route: '/printables/', slotId: 'printables-hub-footer' },
  { route: '/printables/categories/puzzles-logic/', slotId: 'printables-category-footer' },
  { route: '/printables/moonlit-6x6-sudoku/', slotId: 'printables-detail-below-sheet' },
  { route: '/printables/moonlit-6x6-sudoku/', slotId: 'printables-detail-related-footer' },
];
const blockedNetworkPatterns = [
  /adsbygoogle/i,
  /googlesyndication/i,
  /doubleclick\.net/i,
  /googleadservices/i,
  /ca-pub-[\da-z-]+/i,
];
const approvedSandboxTokens = ['allow-popups', 'allow-popups-to-escape-sandbox', 'allow-same-origin', 'allow-scripts'];
const AD_SANDBOX_REPORT_VALUE = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';
const approvedLayoutUnits = {
  'home-footer': ['728x90', '320x50'],
  'arcade-hub-footer': ['728x90', '320x50'],
  'experiences-hub-footer': ['728x90', '320x50'],
  'tools-hub-top': ['728x90', '320x50'],
  'printables-hub-top': ['728x90', '320x50'],
  'guides-hub-top': ['728x90', '320x50'],
  'guides-hub-footer': ['728x90', '320x50'],
  'discover-footer': ['728x90', '320x50'],
  'arcade-gameplay-leaderboard': ['728x90', '468x60', '320x50'],
  'experience-detail-after-interaction': ['728x90', '320x50'],
  'tools-detail-mid-documentation': ['728x90', '468x60', '320x50'],
  'tools-detail-post-documentation': ['728x90', '300x250'],
  'guides-detail-mid-editorial': ['728x90', '300x250'],
  'guides-detail-late-editorial': ['728x90', '300x250'],
  'guides-detail-footer': ['728x90', '320x50'],
  'articles-hub-top': ['728x90', '320x50'],
  'articles-detail-inline': ['728x90', '468x60', '320x50'],
  'printables-hub-footer': ['728x90', '468x60', '320x50'],
  'printables-category-footer': ['728x90', '468x60', '320x50'],
  'printables-detail-related-footer': ['728x90', '300x250'],
  'printables-detail-below-sheet': ['728x90', '300x250'],
};

function expectedUnitFor(slotId, slotClientWidth, horizontalPadding) {
  const available = slotClientWidth - horizontalPadding;
  for (const unit of approvedLayoutUnits[slotId]) {
    const [width] = unit.split('x').map(Number);
    if (available >= width) return unit;
  }
  return null;
}
const approvedAdsterraKeys = {
  '728x90': 'a199226578c2c0b962341e6036074857',
  '468x60': '05341facdbdd1fd01334371a4430eb5b',
  '300x250': 'bbf27229842bc99d26b859e45478df34',
  '320x50': '40e152263863504f784358cd6dba0c2b',
};

const indexHtml = await readFile(path.join(dist, 'index.html'), 'utf8');
const calendarMatch = indexHtml.match(/<script id="nocharge-holiday-calendar" type="application\/json">([^<]+)<\/script>/);
assert.ok(calendarMatch, 'production HTML embeds the event registry for seasonal previews');
const events = JSON.parse(calendarMatch[1]);
assert.equal(events.length, 17, 'all 17 seasonal palettes are available for ad-theme QA');
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const sitemapRoutes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(([, url]) => new URL(url).pathname);
const arcadeDetails = sitemapRoutes.filter((route) => !['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/'].includes(route) && /^\/arcade\/[^/]+\/$/u.test(route));
const toolDetails = sitemapRoutes.filter((route) => /^\/tools\/[^/]+\/$/u.test(route));
assert.ok(arcadeDetails.length > 0 && toolDetails.length > 0, 'Arcade and Tool detail routes are present in the sitemap');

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
const externalRequests = [];
const blockedAdRequests = [];
const adsterraRequests = [];
const unexpectedAdsterraRequests = [];
const unapprovedHostRequests = [];
const failedRequests = [];
const supersededNavigationAborts = [];
const pageErrors = [];
let adFrameChecks = 0;
let sandboxEnforcementChecks = 0;
let responsiveChecks = 0;
let placementChecks = 0;
let arcadeSafetyChecks = 0;
let toolSeparationChecks = 0;
let paletteChecks = 0;
const arcadeSeparationMeasurements = [];
const adVisibilityMeasurements = [];

function urlWithEvent(route, eventId) {
  const url = new URL(route, origin);
  url.searchParams.set('previewEvent', eventId);
  return url.href;
}

function requestIsBlockedAd(url) {
  return blockedNetworkPatterns.some((pattern) => pattern.test(url));
}

async function waitForTheme(page, mode, eventId) {
  await page.waitForFunction(({ theme, event }) => document.documentElement.dataset.theme === theme
    && document.documentElement.dataset.event === event
    && document.querySelector('select[aria-label="Seasonal theme preference"]')?.value === 'auto',
  { theme: mode, event: eventId });
}

async function waitForAdFrame(page, slotId) {
  // The slot measures its container after hydration and then mounts the largest
  // approved creative that fits, so every placement check begins here.
  await page.waitForFunction((id) => {
    const slot = document.querySelector(`[data-ad-slot="${id}"]`);
    const frame = slot?.querySelector('iframe[data-ad-frame]');
    return Boolean(frame && frame.getAttribute('sandbox') && slot.getAttribute('data-ad-unit'));
  }, slotId, { timeout: 8_000 });
  await page.waitForFunction((id) => {
    const slot = document.querySelector(`[data-ad-slot="${id}"]`);
    return getComputedStyle(slot).visibility === 'visible';
  }, slotId, { timeout: 5_000 });
  return page.locator(`[data-ad-slot="${slotId}"]`);
}

async function waitForSlotReservation(page, slotId) {
  const slot = page.locator(`[data-ad-slot="${slotId}"]`);
  await slot.waitFor({ state: 'attached' });
  // The slot's own padding is read from computed CSS: phones drop it to 0 so a
  // 320x50 creative still fits a 360px screen, desktop keeps its 16px inset.
  const { width, horizontalPadding } = await slot.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      width: node.clientWidth,
      horizontalPadding: (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0),
    };
  });
  const expectedUnit = expectedUnitFor(slotId, width, horizontalPadding);
  if (expectedUnit) await waitForAdFrame(page, slotId);
  else await page.waitForFunction((id) => {
    const node = document.querySelector(`[data-ad-slot="${id}"]`);
    return node?.getAttribute('data-ad-status') === 'active' && getComputedStyle(node).visibility === 'visible'
      && !node.querySelector('iframe[data-ad-frame]');
  }, slotId, { timeout: 5_000 });
  return expectedUnit;
}

async function checkAdFrameContract(page, slot, slotId, route, viewport) {
  const state = await slot.evaluate((element) => {
    const frame = element.querySelector('iframe[data-ad-frame]');
    const slotRect = element.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    return {
      frameCount: element.querySelectorAll('iframe').length,
      sandbox: frame.getAttribute('sandbox'),
      loading: frame.getAttribute('loading'),
      referrerPolicy: frame.getAttribute('referrerpolicy'),
      width: Number(frame.getAttribute('width')),
      height: Number(frame.getAttribute('height')),
      renderedWidth: frameRect.width,
      renderedHeight: frameRect.height,
      slotAttribute: element.getAttribute('data-ad-frame-sandbox'),
      provider: element.getAttribute('data-ad-provider'),
      enabled: element.getAttribute('data-ad-enabled'),
      networkRequests: element.getAttribute('data-ad-network-requests'),
      slotStatus: element.getAttribute('data-ad-status'),
      unit: element.getAttribute('data-ad-unit'),
      topNavigationDenied: frame.getAttribute('data-ad-frame-top-navigation'),
      tabIndex: frame.getAttribute('tabindex'),
      labelText: element.querySelector('.ad-slot__label')?.textContent?.trim() ?? '',
      labelVisible: getComputedStyle(element.querySelector('.ad-slot__label')).visibility,
      slotClientWidth: element.clientWidth,
      horizontalPadding: (Number.parseFloat(getComputedStyle(element).paddingLeft) || 0)
        + (Number.parseFloat(getComputedStyle(element).paddingRight) || 0),
      frameInsideSlot: frameRect.left >= slotRect.left - 1 && frameRect.right <= slotRect.right + 1,
    };
  });

  assert.equal(state.frameCount, 1, `${route} ${slotId} renders exactly one ad frame (${viewport})`);
  assert.deepEqual(state.sandbox.split(/\s+/u).sort(), [...approvedSandboxTokens].sort(),
    `${route} ${slotId} iframe sandbox is exactly the approved token set`);
  assert.ok(!state.sandbox.includes('allow-top-navigation'), `${route} ${slotId} never grants allow-top-navigation`);
  assert.equal(state.slotAttribute, state.sandbox, `${route} ${slotId} exposes the same sandbox value for verification`);
  assert.equal(state.topNavigationDenied, 'denied', `${route} ${slotId} records that top navigation is denied`);
  assert.equal(state.tabIndex, '-1', `${route} ${slotId} creative cannot steal keyboard focus`);
  assert.equal(state.loading, 'lazy', `${route} ${slotId} ad frame is lazy-loaded`);
  assert.equal(state.referrerPolicy, 'no-referrer-when-downgrade', `${route} ${slotId} ad frame uses the reviewed referrer policy`);
  assert.equal(state.provider, 'adsterra', `${route} ${slotId} names Adsterra as the provider`);
  assert.equal(state.enabled, 'true', `${route} ${slotId} is enabled`);
  assert.equal(state.networkRequests, 'true', `${route} ${slotId} may request its creatives`);
  assert.equal(state.slotStatus, 'active', `${route} ${slotId} reports the active status`);
  assert.equal(state.labelText, 'Advertisement', `${route} ${slotId} keeps a visible Advertisement label`);
  assert.equal(state.labelVisible, 'visible', `${route} ${slotId} label is not hidden`);
  assert.equal(`${state.width}x${state.height}`, state.unit, `${route} ${slotId} frame attributes match its selected unit`);
  assert.ok(state.renderedWidth > 0 && state.renderedHeight > 0, `${route} ${slotId} frame has a rendered size`);
  assert.ok(state.frameInsideSlot, `${route} ${slotId} frame fits inside its slot without horizontal overflow`);

  assert.ok(Object.keys(approvedAdsterraKeys).includes(state.unit), `${route} ${slotId} uses one of the three approved sizes`);
  assert.equal(state.unit, expectedUnitFor(slotId, state.slotClientWidth, state.horizontalPadding),
    `${route} ${slotId} selects the largest approved unit that fits ${state.slotClientWidth}px (${viewport.name})`);
  adFrameChecks += 1;
  return state;
}

async function checkAdFrameSandboxEnforcement(page, slot, slotId, route) {
  // The frame's own document must contain the exact Adsterra snippet and must
  // not be able to reach or replace the top-level page.
  const frame = page.frameLocator(`[data-ad-slot="${slotId}"] iframe[data-ad-frame]`);
  const snippet = await frame.locator('body').evaluate(() => ({
    atOptionsKey: window.atOptions?.key ?? null,
    atOptionsFormat: window.atOptions?.format ?? null,
    atOptionsWidth: window.atOptions?.width ?? null,
    atOptionsHeight: window.atOptions?.height ?? null,
    deliveryScripts: [...document.querySelectorAll('script[src]')].map((script) => ({
      src: script.getAttribute('src'),
      cfasync: script.getAttribute('data-cfasync'),
    })),
    canNavigateTop: (() => {
      try {
        // A sandboxed frame without allow-top-navigation throws or silently
        // confirms it cannot assign to the top location.
        return window.top !== window.self && window.top.location === window.location;
      } catch {
        return false;
      }
    })(),
    isTopFrame: window.top === window.self,
  }));

  assert.equal(snippet.isTopFrame, false, `${route} ${slotId} ad document is isolated in a child frame`);
  assert.equal(snippet.canNavigateTop, false, `${route} ${slotId} ad document cannot access the top window location`);
  assert.ok(snippet.atOptionsKey, `${route} ${slotId} frame defines atOptions`);
  assert.equal(snippet.atOptionsFormat, 'iframe', `${route} ${slotId} atOptions uses the iframe format`);
  assert.equal(approvedAdsterraKeys[`${snippet.atOptionsWidth}x${snippet.atOptionsHeight}`], snippet.atOptionsKey, `${route} ${slotId} atOptions key matches its approved size`);
  const deliveryScripts = snippet.deliveryScripts.filter(({ src }) => src?.startsWith('https://bauval.org/'));
  assert.equal(deliveryScripts.length, 1, `${route} ${slotId} frame loads exactly one Adsterra delivery script`);
  assert.equal(deliveryScripts[0].src, `https://bauval.org/22/${snippet.atOptionsKey}`, `${route} ${slotId} delivery script targets the approved host and key`);
  assert.equal(deliveryScripts[0].cfasync, 'false', `${route} ${slotId} delivery script keeps data-cfasync="false"`);

  // Demonstrate the sandbox boundary: an attempted top-level redirect is refused.
  const attempt = await frame.locator('body').evaluate(() => {
    try {
      window.top.location.href = 'https://evil.example/nocharge-hijack';
      return 'assigned';
    } catch {
      return 'blocked';
    }
  });
  sandboxEnforcementChecks += 1;
  assert.notEqual(attempt, 'assigned', `${route} ${slotId} ad script cannot assign the top-level location`);
  const topUrl = new URL(page.url());
  assert.equal(topUrl.origin, origin, `${route} ${slotId} top-level document stays on the preview origin`);
  assert.notEqual(topUrl.pathname, '/nocharge-hijack', `${route} ${slotId} top-level document was not redirected by the ad`);
  return snippet;
}

async function checkNoHorizontalOverflow(page, label, width) {
  const state = await page.evaluate(() => ({
    viewport: window.innerWidth,
    htmlClient: document.documentElement.clientWidth,
    htmlScroll: document.documentElement.scrollWidth,
    bodyScroll: document.body.scrollWidth,
  }));
  assert.equal(state.viewport, width, `${label} uses the requested viewport width`);
  assert.ok(state.htmlScroll <= state.htmlClient + 1 && state.bodyScroll <= state.htmlClient + 1,
    `${label} has no horizontal overflow (${JSON.stringify(state)})`);
  responsiveChecks += 1;
}

async function checkSlotVisual(page, slotId, label, width) {
  const state = await page.locator(`[data-ad-slot="${slotId}"]`).evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const labelElement = element.querySelector('.ad-slot__label');
    const labelStyle = labelElement ? getComputedStyle(labelElement) : null;
    return {
      slotStatus: element.getAttribute('data-ad-status'),
      enabled: element.getAttribute('data-ad-enabled'),
      networkRequests: element.getAttribute('data-ad-network-requests'),
      visible: style.visibility === 'visible' && style.display !== 'none',
      text: labelElement?.textContent?.trim() ?? '',
      textColor: labelStyle?.color ?? '',
      backgroundColor: style.backgroundColor,
      fontSize: labelStyle?.fontSize ?? '',
      fontWeight: labelStyle?.fontWeight ?? '',
      left: rect.left,
      right: rect.right,
      top: rect.top,
      documentTop: rect.top + window.scrollY,
      viewportHeight: window.innerHeight,
      pageHeight: document.documentElement.scrollHeight,
      width: rect.width,
      height: rect.height,
      slotScrollWidth: element.scrollWidth,
      slotClientWidth: element.clientWidth,
      horizontalPadding: (Number.parseFloat(getComputedStyle(element).paddingLeft) || 0)
        + (Number.parseFloat(getComputedStyle(element).paddingRight) || 0),
    };
  });
  assert.equal(state.slotStatus, 'active', `${label} reports the active Adsterra slot status`);
  assert.equal(state.enabled, 'true', `${label} is functionally enabled`);
  assert.equal(state.networkRequests, 'true', `${label} may request its stubbed Adsterra creative`);
  assert.equal(state.visible, true, `${label} is visible without test-only styling (${JSON.stringify(state)})`);
  assert.equal(state.text, 'Advertisement', `${label} uses an explicit advertising label`);
  assert.equal(state.fontSize, '10px', `${label} keeps the reserved high-visibility label style`);
  assert.ok(Number(state.fontWeight) >= 700, `${label} label is bold enough to distinguish from content`);
  assert.ok(state.width > 0 && state.height > 0, `${label} retains its reserved dimensions`);
  assert.ok(state.left >= -1 && state.right <= width + 1, `${label} fits inside the viewport`);
  assert.ok(state.slotScrollWidth <= state.slotClientWidth + 1, `${label} itself has no internal horizontal overflow`);
  const ratio = contrastRatio(state.textColor, state.backgroundColor);
  assert.ok(ratio >= 4.5, `${label} ad-label contrast is WCAG AA for normal text (${ratio.toFixed(2)}:1, ${state.textColor} on ${state.backgroundColor})`);
  await checkNoHorizontalOverflow(page, label, width);
  return { ...state, contrastRatio: Number(ratio.toFixed(2)) };
}

async function checkActiveSlotDom(page, slotId, route, expectedZone, expectedPageType) {
  const state = await page.locator(`[data-ad-slot="${slotId}"]`).evaluate((element) => ({
    slot: element.getAttribute('data-ad-slot'),
    zone: element.getAttribute('data-ad-zone'),
    pageType: element.getAttribute('data-ad-page-type'),
    status: element.getAttribute('data-ad-status'),
    provider: element.getAttribute('data-ad-provider'),
    enabled: element.getAttribute('data-ad-enabled'),
    networkRequests: element.getAttribute('data-ad-network-requests'),
    label: element.getAttribute('data-ad-label'),
    role: element.getAttribute('role'),
    ariaLabel: element.getAttribute('aria-labelledby')
      ? document.getElementById(element.getAttribute('aria-labelledby'))?.textContent?.trim() ?? null
      : null,
  }));
  assert.deepEqual(state, {
    slot: slotId,
    zone: expectedZone,
    pageType: expectedPageType,
    status: 'active',
    provider: 'adsterra',
    enabled: 'true',
    networkRequests: 'true',
    label: 'Advertisement',
    role: 'group',
    ariaLabel: 'Advertisement',
  }, `${route} emits a named, active Adsterra slot`);
}

async function checkAdIframesOnPage(page, route, allowEmpty = false) {
  const frames = await page.locator('iframe[data-ad-frame]').evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return {
      sandbox: element.getAttribute('sandbox') ?? '',
      loading: element.getAttribute('loading'),
      referrerPolicy: element.getAttribute('referrerpolicy'),
      top: rect.top,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      unit: element.getAttribute('data-ad-frame'),
    };
  }));
  assert.ok(allowEmpty || frames.length > 0, `${route} renders an approved Adsterra frame where a unit fits`);
  for (const frame of frames) {
    assert.ok(!/allow-top-navigation/iu.test(frame.sandbox), `${route} ad frame sandbox omits allow-top-navigation`);
    assert.ok(approvedSandboxTokens.every((token) => frame.sandbox.split(/\s+/u).includes(token)), `${route} ad frame sandbox carries the reviewed tokens`);
    assert.equal(frame.loading, 'lazy', `${route} ad frame stays lazy`);
    assert.equal(frame.referrerPolicy, 'no-referrer-when-downgrade', `${route} ad frame keeps the reviewed referrer policy`);
    assert.ok(Object.keys(approvedAdsterraKeys).includes(frame.unit), `${route} ad frame uses an approved unit size`);
    assert.ok(frame.width > 0 && frame.height > 0, `${route} ad frame occupies reserved space`);
  }
  return frames;
}

function intersects(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function boxDistance(a, b) {
  const dx = Math.max(0, a.left - b.right, b.left - a.right);
  const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
  return Math.hypot(dx, dy);
}

async function geometryFor(page, slotId) {
  return page.locator(`[data-ad-slot="${slotId}"]`).evaluate((slot) => {
    const toBox = (element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    const interactive = document.querySelector('.interactive-viewport');
    const docs = document.querySelector('.tool-documentation');
    const controls = [...document.querySelectorAll('.interactive-viewport input, .interactive-viewport textarea, .interactive-viewport select, .interactive-viewport button, .interactive-viewport [role="slider"], .interactive-viewport [role="button"]')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      })
      .map(toBox);
    return {
      slot: toBox(slot),
      interactive: interactive ? toBox(interactive) : null,
      documentation: docs ? toBox(docs) : null,
      previous: slot.previousElementSibling ? toBox(slot.previousElementSibling) : null,
      previousId: slot.previousElementSibling?.getAttribute('aria-labelledby') || slot.previousElementSibling?.id || null,
      next: slot.nextElementSibling ? toBox(slot.nextElementSibling) : null,
      nextId: slot.nextElementSibling?.getAttribute('aria-labelledby') || slot.nextElementSibling?.id || null,
      controls,
    };
  });
}

function parseComputedRgb(value) {
  const match = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/u);
  assert.ok(match, `computed CSS color is an opaque RGB value: ${value}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function luminance(value) {
  const channels = parseComputedRgb(value).map((channel) => channel / 255);
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), args: ['--no-sandbox'] });

  for (const viewport of viewports) {
    const eventContrast = new Map();
    for (const mode of modes) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: mode,
        timezoneId: 'America/New_York',
        reducedMotion: 'reduce',
        // Phase 1 i18n: keep the interface language deterministic.
        locale: 'en-US',
      });
      // CI must never make a live Adsterra call. Delivery and creative hosts are
      // stubbed exactly like the GA4 route stub stubs Google Analytics.
      await stubAdsterraNetwork(context, (url) => adsterraRequests.push(url));
      await context.addInitScript((theme) => {
        try {
          localStorage.setItem('nocharge-theme', theme);
          localStorage.setItem('nocharge-seasonal-mode', 'auto');
          localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
        } catch { /* The checks below expose any preference/bootstrap mismatch. */ }
      }, mode);
      const page = await context.newPage();
      page.setDefaultTimeout(8_000);
      page.setDefaultNavigationTimeout(15_000);
      let currentRoute = '';
      let navigationGeneration = 0;
      const requestGenerations = new WeakMap();
      const requestRoutes = new WeakMap();
      const navigateToRoute = (route, event) => {
        currentRoute = route;
        navigationGeneration += 1;
        return page.goto(urlWithEvent(route, event), { waitUntil: 'domcontentloaded' });
      };
      page.on('pageerror', (error) => pageErrors.push({ mode, viewport: viewport.name, route: currentRoute, message: error.message }));
      page.on('request', (request) => {
        requestGenerations.set(request, navigationGeneration);
        requestRoutes.set(request, currentRoute);
        const requestUrl = request.url();
        if (requestIsBlockedAd(requestUrl)) blockedAdRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: requestUrl });
        if (new URL(requestUrl).origin === origin) return;
        if (isAdsterraDeliveryUrl(requestUrl)) {
          adsterraRequests.push(requestUrl);
          if (!/^https:\/\/bauval\.org\/22\/[a-f0-9]{32}$/u.test(requestUrl)) {
            unexpectedAdsterraRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: requestUrl });
          }
          return;
        }
        if (/^https:\/\/\S*\.?bauval\.org\//iu.test(requestUrl)) {
          adsterraRequests.push(requestUrl);
          unexpectedAdsterraRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: requestUrl });
          return;
        }
        unapprovedHostRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: requestUrl });
        externalRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: requestUrl });
      });
      page.on('requestfailed', (request) => {
        const requestGeneration = requestGenerations.get(request);
        const reason = request.failure()?.errorText ?? 'unknown';
        if (reason === 'net::ERR_ABORTED' && requestGeneration !== undefined && requestGeneration < navigationGeneration) {
          // A later page.goto replaced this document while one of its lazy
          // chunks was still loading. Keep these distinct from failures in the
          // currently visited route, which remain hard test failures.
          supersededNavigationAborts.push({
            mode,
            viewport: viewport.name,
            route: requestRoutes.get(request) ?? currentRoute,
            supersededBy: currentRoute,
            requestGeneration,
            navigationGeneration,
            url: request.url(),
          });
          return;
        }
        failedRequests.push({ mode, viewport: viewport.name, route: currentRoute, url: request.url(), reason });
      });

      // Every approved zone is visited with a stubbed Adsterra network so CI
      // never makes a live external ad call. Each frame is verified for its
      // sandbox, delivery host, unit size, and top-navigation denial.
      for (const placement of placements) {
        const response = await navigateToRoute(placement.route, 'halloween');
        assert.equal(response?.status(), 200, `${placement.route} returns HTTP 200`);
        await waitForTheme(page, mode, 'halloween');
        const slot = page.locator(`[data-ad-slot="${placement.slotId}"]`);
        await slot.waitFor({ state: 'attached' });
        const zone = await slot.getAttribute('data-ad-zone');
        const pageType = await slot.getAttribute('data-ad-page-type');
        const expectedUnit = await waitForSlotReservation(page, placement.slotId);
        await checkActiveSlotDom(page, placement.slotId, placement.route, zone, pageType);
        const visual = await checkSlotVisual(page, placement.slotId, `${mode}/${viewport.name}/${placement.route}`, viewport.width);
        adVisibilityMeasurements.push({
          route: placement.route,
          slotId: placement.slotId,
          theme: mode,
          viewport: viewport.name,
          documentTopPx: Number(visual.documentTop.toFixed(1)),
          slotHeightPx: Number(visual.height.toFixed(1)),
          documentBottomPx: Number((visual.documentTop + visual.height).toFixed(1)),
          viewportHeight: visual.viewportHeight,
          pageHeight: visual.pageHeight,
          aboveFold: visual.documentTop + visual.height <= visual.viewportHeight + 1,
        });
        if (['tools-hub-top', 'printables-hub-top', 'guides-hub-top'].includes(placement.slotId)) {
          assert.ok(visual.top >= -1 && visual.top + visual.height <= visual.viewportHeight + 1,
            `${placement.route} upper slot is visible within the first viewport (${mode}/${viewport.name}): ${JSON.stringify(visual)}`);
        }
        assert.ok(visual.contrastRatio >= 4.5, `${placement.route} ad label keeps WCAG AA contrast`);
        if (expectedUnit) {
          await checkAdFrameContract(page, slot, placement.slotId, placement.route, viewport);
          await checkAdFrameSandboxEnforcement(page, slot, placement.slotId, placement.route);
        } else {
          assert.equal(await slot.locator('iframe[data-ad-frame]').count(), 0, `${placement.route} ${placement.slotId} leaves the too-narrow creative empty instead of cropping`);
          assert.equal(await slot.getAttribute('data-ad-unit'), null, `${placement.route} ${placement.slotId} has no selected unit below its fit threshold`);
        }
        await checkAdIframesOnPage(page, placement.route, !expectedUnit);
        assert.equal(await page.evaluate(() => document.cookie), '', `${placement.route} sets no first-party cookies`);
        assert.equal(await page.locator('script[src]').evaluateAll((scripts) => scripts.every((script) => new URL(script.src, location.href).origin === location.origin)), true,
          `${placement.route} injects no top-level third-party script`);
        assert.equal(await page.locator('script[src*="bauval.org"]').count(), 0,
          `${placement.route} keeps the Adsterra script out of the host document`);
        assert.equal(await page.locator('[class*="popunder"], [class*="social-bar"], [class*="interstitial"]').count(), 0,
          `${placement.route} renders no popunder, social bar, or interstitial element`);
        placementChecks += 1;
      }

      // Every published Tool and Arcade detail page gets a safety-spacing check.
      for (const [type, routes] of [['arcade', arcadeDetails], ['tool', toolDetails]]) {
        for (const route of routes) {
          const response = await navigateToRoute(route, 'halloween');
          assert.equal(response?.status(), 200, `${route} returns HTTP 200`);
          await waitForTheme(page, mode, 'halloween');
          await page.locator('.interactive-module').waitFor({ state: 'visible' });
          const slotIds = type === 'arcade'
            ? ['arcade-gameplay-leaderboard']
            : ['tools-detail-mid-documentation', 'tools-detail-post-documentation'];
          for (const slotId of slotIds) {
            await waitForSlotReservation(page, slotId);
            const geometry = await geometryFor(page, slotId);
            assert.ok(geometry.interactive, `${route} has a live interactive surface for the spacing check`);
            const overlaps = geometry.controls.filter((control) => intersects(control, geometry.slot));
            assert.deepEqual(overlaps, [], `${route} ${slotId} ad reservation overlaps no visible game/tool input or control`);
            const controlGaps = geometry.controls.map((control) => boxDistance(control, geometry.slot));
            const nearestControl = controlGaps.length ? Math.min(...controlGaps) : boxDistance(geometry.interactive, geometry.slot);
            assert.ok(nearestControl >= 24, `${route} ${slotId} keeps at least 24px from the nearest active widget control (${nearestControl.toFixed(1)}px)`);
            if (type === 'arcade') {
              const separation = geometry.slot.top - geometry.interactive.bottom;
              assert.ok(separation >= 24, `${route} keeps its single banner at least 24px below the play surface (${separation}px)`);
              arcadeSeparationMeasurements.push({ route, mode, viewport: viewport.name, separationPx: Number(separation.toFixed(1)) });
              arcadeSafetyChecks += 1;
            } else if (slotId === 'tools-detail-mid-documentation') {
              assert.equal(geometry.previousId, 'tool-how-it-works', `${route} mid-documentation slot follows How It Works`);
              assert.equal(geometry.nextId, 'tool-worked-example', `${route} mid-documentation slot precedes Worked Example`);
              const beforeGap = geometry.slot.top - geometry.previous.bottom;
              const afterGap = geometry.next.top - geometry.slot.bottom;
              assert.ok(beforeGap >= 24 && afterGap >= 24,
                `${route} mid-documentation ad stays at least 24px from both major sections (${beforeGap}px / ${afterGap}px)`);
              toolSeparationChecks += 1;
            } else {
              assert.ok(geometry.documentation, `${route} includes full documentation before its post-documentation slot`);
              const documentationGap = geometry.slot.top - geometry.documentation.bottom;
              assert.ok(documentationGap >= 24, `${route} post-documentation ad keeps at least 24px after documentation/FAQ (${documentationGap}px)`);
              toolSeparationChecks += 1;
            }
          }
          await checkNoHorizontalOverflow(page, `${mode}/${viewport.name}/${route}`, viewport.width);
          assert.equal(await page.evaluate(() => document.cookie), '', `${route} does not set cookies`);
        }
      }

      // All 17 event palettes are tested on the visible footer slot in both
      // Light and Dark modes. A 360px phone leaves the 320x50 creative empty
      // by design (reserved, never cropped), so the label is the surface under
      // test there; the 412px phone proves the creative still mounts.
      for (const event of events) {
        const response = await navigateToRoute('/', event.id);
        assert.equal(response?.status(), 200, `home returns HTTP 200 for ${event.id}`);
        await waitForTheme(page, mode, event.id);
        const expectedUnit = await waitForSlotReservation(page, 'home-footer');
        const visual = await checkSlotVisual(page, 'home-footer', `${mode}/${viewport.name}/${event.id}`, viewport.width);
        const frameCount = await page.locator('[data-ad-slot="home-footer"] iframe[data-ad-frame]').count();
        assert.equal(frameCount, expectedUnit ? 1 : 0,
          `${event.id} home footer ${expectedUnit ? 'mounts its approved creative' : 'stays empty rather than cropping at 360px'}`);
        const seasonalAccent = await page.evaluate(() => {
          const hero = document.querySelector('.home-hero__visual');
          if (!hero) return null;
          const style = getComputedStyle(hero, '::after');
          return { content: style.content, animation: style.animationName };
        });
        const christmasAccent = ['christmas-day', 'winter-holiday-season', 'holiday-season'].includes(event.id);
        assert.equal(Boolean(seasonalAccent && seasonalAccent.content !== 'none' && seasonalAccent.content !== ''),
          christmasAccent, `${event.id} ${christmasAccent ? 'shows' : 'does not show'} the winter hero accent`);
        if (christmasAccent) {
          assert.equal(seasonalAccent.animation, 'none', `${event.id} winter accent respects prefers-reduced-motion`);
        }
        eventContrast.set(`${viewport.name}/${event.id}/${mode}`, { text: visual.textColor, surface: visual.backgroundColor, ratio: visual.contrastRatio });
        paletteChecks += 1;
      }
      for (const excluded of ['/shop/', '/search/?q=memory', '/about/', '/arcade/categories/puzzle/', '/not-a-real-route/']) {
        const response = await navigateToRoute(excluded, 'halloween');
        assert.equal(response?.status(), 200, `${excluded} resolves through the app shell`);
        assert.equal(await page.locator('[data-ad-slot]').count(), 0, `${excluded} is excluded from ad placement`);
        await checkNoHorizontalOverflow(page, `${mode}/${viewport.name}/${excluded}`, viewport.width);
      }
      // Articles and Guides: the reserved anchor must own exactly one mounted
      // slot, and the anchor's reserved height must cover the creative so the
      // reading column never shifts.
      for (const [route, anchorSlotId] of [
        ['/articles/', 'articles-hub-top'],
        ['/articles/free-browser-games-no-account/', 'articles-detail-inline'],
        ['/articles/checkers-variant-and-mandatory-captures/', 'articles-detail-inline'],
        ['/setup/', 'setup-hub-top'],
        ['/setup/60-keyboards-and-arrow-key-access/', 'setup-detail-inline'],
        ['/setup/a-low-noise-desk-setup/', 'setup-detail-inline'],
      ]) {
        const response = await navigateToRoute(route, 'halloween');
        assert.equal(response?.status(), 200, `${route} returns HTTP 200`);
        await page.waitForFunction((id) => {
          const anchor = document.querySelector(`[data-article-ad-anchor="${id}"]`);
          const slot = anchor?.querySelector('[data-ad-slot]');
          return Boolean(slot && slot.getAttribute('data-ad-unit') && slot.querySelector('iframe[data-ad-frame]'));
        }, anchorSlotId, { timeout: 10_000 });
        const anchors = await page.evaluate(() => [...document.querySelectorAll('[data-article-ad-anchor]')].map((anchor) => {
          const slot = anchor.querySelector('[data-ad-slot]');
          const slotRect = slot?.getBoundingClientRect();
          const anchorRect = anchor.getBoundingClientRect();
          return {
            id: anchor.getAttribute('data-article-ad-anchor'),
            anchorsSlots: anchor.querySelectorAll('[data-ad-slot]').length,
            anchorHeight: anchorRect.height,
            slotHeight: slotRect?.height ?? 0,
            unit: slot?.getAttribute('data-ad-unit') ?? null,
            frame: Boolean(slot?.querySelector('iframe[data-ad-frame]')),
            previousTag: anchor.previousElementSibling?.tagName ?? null,
            nextTag: anchor.nextElementSibling?.tagName ?? null,
          };
        }));
        assert.ok(anchors.length >= 1, `${route} reserves at least one article banner`);
        assert.ok(anchors.length <= 2, `${route} reserves at most two article banners`);
        for (const anchor of anchors) {
          assert.equal(anchor.anchorsSlots, 1, `${route} ${anchor.id} mounts exactly one slot in its reserved anchor`);
          assert.ok(anchor.unit, `${route} ${anchor.id} selects an approved unit at ${viewport.name}`);
          assert.equal(anchor.frame, true, `${route} ${anchor.id} mounts its creative`);
          assert.ok(anchor.anchorHeight + 1 >= anchor.slotHeight,
            `${route} ${anchor.id} reserved height covers the creative (${anchor.anchorHeight}px / ${anchor.slotHeight}px)`);
          if (route === '/articles/' || route === '/setup/') {
            assert.equal(anchor.previousTag, 'HEADER', `${route} upper banner follows the hero header`);
          } else {
            assert.equal(anchor.nextTag, 'H2', `${route} inline banner sits between reading sections`);
            assert.notEqual(anchor.previousTag, 'NAV', `${route} inline banner never crowds navigation links`);
          }
        }
        await checkNoHorizontalOverflow(page, `${mode}/${viewport.name}/${route}`, viewport.width);
        assert.equal(await page.evaluate(() => document.cookie), '', `${route} sets no cookies`);
      }

      await context.close();
    }
    for (const event of events) {
      const light = eventContrast.get(`${viewport.name}/${event.id}/light`);
      const dark = eventContrast.get(`${viewport.name}/${event.id}/dark`);
      assert.ok(light && dark, `${event.id} was checked in both Light and Dark modes`);
      assert.notEqual(light.text, dark.text, `${event.id} ad-label foreground adapts between Light and Dark`);
      assert.notEqual(light.surface, dark.surface, `${event.id} ad surface adapts between Light and Dark`);
    }
  }

  // ---- No hidden creative rotation ---------------------------------------
  // The Arcade footer slot is a single documented Adsterra frame. There is no
  // refresh timer in AdSlot or the advertising module, so the same creative must
  // stay mounted for at least two minutes instead of silently swapping (a
  // mid-read creative swap both shifts nothing and hides what the publisher
  // agreed to show). This observation window is intentionally long: 120s is the
  // interval operators reported as "not changing".
  {
    const rotationContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      colorScheme: 'light',
      timezoneId: 'America/New_York',
      locale: 'en-US',
      reducedMotion: 'reduce',
    });
    const rotationRequests = [];
    await stubAdsterraNetwork(rotationContext, (url) => rotationRequests.push(url));
    await rotationContext.addInitScript(() => {
      try {
        localStorage.setItem('nocharge-theme', 'light');
        localStorage.setItem('nocharge-seasonal-mode', 'auto');
        localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
      } catch { /* Preferences are optional for this check. */ }
    });
    const rotationPage = await rotationContext.newPage();
    await rotationPage.goto(`${origin}/arcade/?previewEvent=halloween`, { waitUntil: 'domcontentloaded' });
    await waitForTheme(rotationPage, 'light', 'halloween');
    await waitForAdFrame(rotationPage, 'arcade-hub-footer');
    const before = await rotationPage.evaluate(() => {
      const slot = document.querySelector('[data-ad-slot="arcade-hub-footer"]');
      const frame = slot.querySelector('iframe[data-ad-frame]');
      window.__arcadeBannerFrame = frame;
      return { unit: slot.getAttribute('data-ad-unit'), frameKey: frame.getAttribute('data-ad-frame') };
    });
    const requestsBefore = rotationRequests.length;
    await rotationPage.waitForTimeout(120_000);
    const after = await rotationPage.evaluate(() => {
      const slot = document.querySelector('[data-ad-slot="arcade-hub-footer"]');
      const frame = slot.querySelector('iframe[data-ad-frame]');
      return {
        unit: slot.getAttribute('data-ad-unit'),
        frameKey: frame?.getAttribute('data-ad-frame') ?? null,
        sameFrame: frame === window.__arcadeBannerFrame,
        frameCount: document.querySelectorAll('[data-ad-slot="arcade-hub-footer"] iframe[data-ad-frame]').length,
      };
    });
    assert.equal(after.sameFrame, true, 'the /arcade/ footer banner keeps the same iframe for 120 seconds');
    assert.equal(after.frameCount, 1, 'the /arcade/ footer banner never stacks a replacement creative');
    assert.equal(after.unit, before.unit, 'the /arcade/ footer banner keeps its selected unit for 120 seconds');
    assert.equal(after.frameKey, before.frameKey, 'the /arcade/ footer banner keeps the same creative key for 120 seconds');
    assert.equal(rotationRequests.length, requestsBefore,
      'no ad refresh request fires during the 120-second observation window');
    await rotationContext.close();
  }

  assert.deepEqual(blockedAdRequests, [], 'the browser makes zero requests to AdSense, DoubleClick, or H5 endpoints');
  assert.deepEqual(externalRequests, [], 'with analytics declined, the browser makes zero unapproved third-party requests');
  assert.deepEqual(unapprovedHostRequests, [], 'every non-origin request targets only the approved Adsterra delivery host');
  assert.deepEqual(unexpectedAdsterraRequests, [], 'every Adsterra request uses the exact /22/<32-hex-key> delivery path');
  assert.ok(adsterraRequests.length > 0, 'the stubbed Adsterra delivery script is requested from the sandboxed frames');
  assert.deepEqual(failedRequests, [], 'placement and detail visits have no failed requests');
  assert.deepEqual(pageErrors, [], 'placement and detail visits have no uncaught page errors');

  // The sandbox contains a hostile delivery script: it may run, but it can never
  // navigate the top-level page. Each frame is exercised with a real attempt.
  {
    const hostileContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      timezoneId: 'America/New_York',
      locale: 'en-US',
    });
    await stubAdsterraNetwork(hostileContext);
    hostileContext.setDefaultTimeout(12_000);
    hostileContext.setDefaultNavigationTimeout(20_000);
    const hostilePage = await hostileContext.newPage();
    await hostilePage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    await waitForAdFrame(hostilePage, 'home-footer', { load: true });
    const hostileSlot = hostilePage.locator('[data-ad-slot="home-footer"]');
    await checkAdFrameSandboxEnforcement(hostilePage, hostileSlot, 'home-footer', '/');
    const spawn = await hostilePage.evaluate(() => {
      const slot = document.querySelector('[data-ad-slot="home-footer"]');
      const frame = slot?.querySelector('iframe[data-ad-frame]');
      return {
        frameSandbox: frame?.getAttribute('sandbox') ?? '',
        frameAllowsTopNavigation: /allow-top-navigation/iu.test(frame?.getAttribute('sandbox') ?? ''),
      };
    });
    assert.equal(spawn.frameAllowsTopNavigation, false, 'the mounted root ad frame never allows top navigation');
    assert.equal(new URL(hostilePage.url()).pathname, '/', 'the hostile delivery script cannot change the top-level route');

    // The legal pages must disclose the Adsterra frames to real visitors.
    await hostilePage.goto(`${origin}/privacy/`, { waitUntil: 'domcontentloaded' });
    await hostilePage.getByRole('heading', { name: 'Display ads served by Adsterra', exact: true }).waitFor({ state: 'visible' });
    await hostilePage.getByText('allow-top-navigation', { exact: false }).first().waitFor({ state: 'visible' });
    assert.equal(await hostilePage.locator('iframe').count(), 0, 'Privacy does not render an ad frame');
    await hostilePage.goto(`${origin}/terms/`, { waitUntil: 'domcontentloaded' });
    await hostilePage.getByRole('heading', { name: 'Display banners and ad destinations', exact: true }).waitFor({ state: 'visible' });
    await hostilePage.getByText('click-fraud', { exact: false }).first().waitFor({ state: 'visible' });
    await hostilePage.getByText('iframe sandbox protections', { exact: false }).first().waitFor({ state: 'visible' });
    await hostileContext.close();
  }

  // Verify GA4 is cleanly decoupled from ad slots: a US visitor loads GA4 while
  // the Adsterra frames still render independently of the analytics consent.
  const gaContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId: 'America/New_York',
    locale: 'en-US',
  });
  const gaDecoupledRequests = [];
  await stubGa4Network(gaContext, (url) => gaDecoupledRequests.push(url));
  await stubAdsterraNetwork(gaContext);
  await gaContext.addInitScript(() => localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'accepted', updatedAt: Date.now() })));
  gaContext.setDefaultTimeout(12_000);
    gaContext.setDefaultNavigationTimeout(20_000);
    const gaPage = await gaContext.newPage();
  const gaAdRequests = [];
  gaPage.on('request', (request) => {
    if (requestIsBlockedAd(request.url())) gaAdRequests.push(request.url());
  });
  const gaScriptResponse = gaPage.waitForResponse(response => response.url().includes('googletagmanager.com/gtag/js?id=G-GYQ8TEM6DS'));
  await gaPage.goto(urlWithEvent('/', 'halloween'), { waitUntil: 'domcontentloaded' });
  await gaScriptResponse;
  assert.ok(gaDecoupledRequests.some((url) => url.includes('G-GYQ8TEM6DS')), 'GA4 G-GYQ8TEM6DS loads for explicitly opted-in/US visitors');
  assert.deepEqual(gaAdRequests, [], 'AdSense and H5 ad endpoints remain strictly blocked even when GA4 is active');
  await waitForAdFrame(gaPage, 'home-footer');
  assert.equal(await gaPage.locator('[data-ad-slot="home-footer"]').getAttribute('data-ad-status'), 'active', 'the Adsterra slot is active alongside GA4');
  assert.equal(await gaPage.locator('[data-ad-slot="home-footer"] iframe[data-ad-frame]').count(), 1, 'the Adsterra frame mounts with GA4 accepted');

  // Ads render regardless of analytics consent so GA4 stays decoupled from them.
  const declinedContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId: 'Europe/Berlin',
    locale: 'de-DE',
  });
  await stubAdsterraNetwork(declinedContext);
  declinedContext.setDefaultTimeout(12_000);
    declinedContext.setDefaultNavigationTimeout(20_000);
    const declinedPage = await declinedContext.newPage();
  await declinedPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  await waitForAdFrame(declinedPage, 'home-footer');
  assert.equal(await declinedPage.locator('script[src*="googletagmanager"]').count(), 0, 'a declined EEA visitor loads no GA4 script');
  assert.equal(await declinedPage.locator('[data-ad-slot="home-footer"] iframe[data-ad-frame]').count(), 1, 'the Adsterra banner still renders when analytics is denied');
  await declinedContext.close();
  await gaContext.close();
  assert.ok(arcadeSeparationMeasurements.length > 0, 'Arcade spacing was measured on every published game route');
  const minimumArcadeSeparationPx = Math.min(...arcadeSeparationMeasurements.map(({ separationPx }) => separationPx));
  const placementVisibilitySummary = placements.map(({ route, slotId }) => {
    const samples = adVisibilityMeasurements.filter(item => item.route === route && item.slotId === slotId);
    return {
      route,
      slotId,
      minDocumentTopPx: Number(Math.min(...samples.map(item => item.documentTopPx)).toFixed(1)),
      maxDocumentTopPx: Number(Math.max(...samples.map(item => item.documentTopPx)).toFixed(1)),
      aboveFoldChecks: samples.filter(item => item.aboveFold).length,
      totalChecks: samples.length,
      belowFoldViewports: samples.filter(item => !item.aboveFold).map(item => `${item.theme}/${item.viewport}`),
    };
  });
  const belowFoldPlacements = placementVisibilitySummary.filter(item => item.aboveFoldChecks < item.totalChecks);

  await mkdir(reportDirectory, { recursive: true });
  const report = {
    generatedAt: new Date().toISOString(),
    result: 'PASS',
    browser: 'Playwright Chromium (headless)',
    themes: modes,
    events: events.map(({ id }) => id),
    viewports,
    approvedPlacements: placements,
    adVisibilityMeasurements,
    placementVisibilitySummary,
    belowFoldPlacements,
    arcadeDetailRoutes: arcadeDetails,
    toolDetailRoutes: toolDetails,
    checks: {
      placementVisits: placementChecks,
      arcadeSafetyChecks,
      minimumArcadeSeparationPx,
      arcadeSeparationMeasurements,
      toolSeparationChecks,
      responsiveOverflowChecks: responsiveChecks,
      seasonalPaletteContrastChecks: paletteChecks,
      adFrameChecks,
      sandboxEnforcementChecks,
      adsterraDeliveryRequests: adsterraRequests.length,
      adsterraDeliveryHost: 'https://bauval.org',
      adFrameSandbox: AD_SANDBOX_REPORT_VALUE,
      adFrameReferrerPolicy: 'no-referrer-when-downgrade',
      blockedAdRequests: blockedAdRequests.length,
      externalRequests: externalRequests.length,
      unapprovedHostRequests: unapprovedHostRequests.length,
      supersededNavigationAborts: supersededNavigationAborts.length,
      supersededNavigationAbortDetails: supersededNavigationAborts.slice(0, 20),
      failedRequests: failedRequests.length,
      pageErrors: pageErrors.length,
    },
    constraints: {
      arcadeMinimumGameBoundaryPx: 24,
      toolMinimumDocumentationAndControlGapPx: 24,
      minimumAdLabelContrast: '4.5:1 WCAG AA',
      approvedUnits: approvedAdsterraKeys,
      topNavigationFromAd: 'denied',
      liveNetworkStubbed: true,
    },
  };
  await writeFile(path.join(reportDirectory, 'browser-results.json'), `${JSON.stringify(report, null, 2)}\n`);
  const markdown = [
    '# NOCHARGE V2 Phase 4A — Ad placement browser verification',
    '',
    `**Result:** ${report.result}  `,
    `**Generated:** ${report.generatedAt}  `,
    `**Browser:** ${report.browser}`, '',
    '## Coverage', '',
    `- Approved Adsterra placements verified: ${placementChecks} route-slot visits across ${new Set(placements.map(item => item.slotId)).size} unique slot layouts, Light/Dark, and 1440px/360px/412px.`,
    `- Above-the-fold audit: /tools/, /printables/, and /guides/ upper slots visible in ${adVisibilityMeasurements.filter(item => ['tools-hub-top', 'printables-hub-top', 'guides-hub-top'].includes(item.slotId) && item.aboveFold).length}/${adVisibilityMeasurements.filter(item => ['tools-hub-top', 'printables-hub-top', 'guides-hub-top'].includes(item.slotId)).length} theme/viewport checks.`,
    `- Placements below the first viewport at one or more test sizes: ${belowFoldPlacements.map(item => `${item.route} (${item.slotId}, ${item.minDocumentTopPx}–${item.maxDocumentTopPx}px)`).join('; ') || 'none'}; these offsets are measured from the top of each page before scrolling. Full per-theme data is in browser-results.json.`,
    `- Arcade game page banner: one placement per game route, ${arcadeSafetyChecks} spacing checks; minimum measured gap ${minimumArcadeSeparationPx}px below the play surface (required: 24px).`,
    `- Tool detail ad spacing: ${toolSeparationChecks} slot checks; at least 24px from the active widget controls and section boundaries, including both sides of the mid-documentation placement.`,
    `- Seasonal label contrast/overflow: ${paletteChecks} checks (every palette × Light/Dark × 1440px/360px/412px); normal text meets 4.5:1.`,
    `- Horizontal overflow checks: ${responsiveChecks}; failures: 0.`,
    `- Sandboxed ad frame checks: ${adFrameChecks}; hostile top-navigation attempts blocked: ${sandboxEnforcementChecks}.`,
    `- Adsterra delivery requests (stubbed): ${adsterraRequests.length} to https://bauval.org; unapproved hosts: ${unapprovedHostRequests.length}.`,
    `- Denied ad endpoints: ${blockedAdRequests.length}; other third-party requests: ${externalRequests.length}; failed requests: ${failedRequests.length}; page errors: ${pageErrors.length}.`,
    `- Navigation-canceled requests from superseded routes: ${supersededNavigationAborts.length}; these are excluded only when the request began before a later page.goto.`,
    '',
    '## Active safeguards', '',
    '- Every banner renders in an iframe with `sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"`; no frame carries `allow-top-navigation`.',
    '- Each frame is lazy-loaded with `referrerPolicy="no-referrer-when-downgrade"` and contains only the exact `atOptions` object and the `bauval.org/22/<key>` delivery script.',
    '- Adsterra delivery and creative hosts are stubbed in CI; no live external ad request is made and no first-party cookie is set.',
    '- No popunder, social bar, in-page push, or auto-interstitial element exists on any route.',
    '',
    'Full route lists and per-matrix counts are in `browser-results.json`.',
    '',
  ].join('\n');
  await writeFile(path.join(reportDirectory, 'browser-results.md'), markdown);
  console.log(`Ad placement browser checks passed: ${placementChecks} route-slot visits across ${new Set(placements.map(item => item.slotId)).size} unique slot layouts, ${adFrameChecks} sandboxed-frame checks, ${sandboxEnforcementChecks} hostile top-navigation attempts blocked, ${adsterraRequests.length} stubbed bauval.org requests, ${arcadeSafetyChecks} Arcade spacing checks (minimum ${minimumArcadeSeparationPx}px; required 24px), ${toolSeparationChecks} Tool separation checks, ${paletteChecks} event contrast/overflow checks, ${responsiveChecks} responsive overflow checks, a 120s no-rotation check, and ${supersededNavigationAborts.length} requests canceled by a later page navigation.`);
  console.log(`Report: ${path.join(reportDirectory, 'browser-results.md')}`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
