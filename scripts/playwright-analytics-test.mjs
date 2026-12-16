import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEASUREMENT_ID = 'G-GYQ8TEM6DS';
const TTL_180_DAYS_MS = 180 * 24 * 60 * 60 * 1000;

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

function extractPageViews(dataLayerEntries) {
  return dataLayerEntries
    .filter((entry) => entry && entry[0] === 'event' && entry[1] === 'page_view')
    .map((entry) => entry[2]);
}

try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });

  // 1. Non-EEA/UK/CH visitor (US: America/New_York, en-US)
  {
    const gaRequests = [];
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      timezoneId: 'America/New_York',
      locale: 'en-US',
    });
    await stubGa4Network(context, (url) => gaRequests.push(url));
    // Banners are unrelated to the analytics consent under test; stub them.
    await stubAdsterraNetwork(context);
    context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (event) => window.__cspViolations.push(event.violatedDirective));
    });

    await page.goto(`${origin}/?syntheticSecret=do-not-send#marker`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('[data-analytics-toggle="true"]')?.getAttribute('data-analytics-state') === 'accepted');
    assert.equal(await page.locator('[data-consent-banner="true"]').count(), 0, 'US visitor does not see the consent banner on first load');

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('nocharge:consent') || 'null'));
    assert.equal(stored?.status, 'accepted', 'US visitor defaults nocharge:consent to accepted');
    assert.equal(typeof stored?.updatedAt, 'number', 'US visitor stores numeric updatedAt timestamp');

    const gtagScripts = await page.locator(`script[src*="googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}"]`).count();
    assert.equal(gtagScripts, 1, 'exactly one gtag.js script tag is injected');
    assert.ok(gaRequests.some((url) => url.includes(`id=${MEASUREMENT_ID}`)), 'gtag.js network request fired with G-GYQ8TEM6DS');

    const initialDataLayer = await page.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args)));
    const initialViews = extractPageViews(initialDataLayer);
    assert.equal(initialViews.length, 1, 'initial load fires exactly one page_view event (no double counting)');
    assert.equal(initialViews[0].page_path, '/');
    assert.equal(initialViews[0].page_location, `${origin}/`);
    assert.equal(initialViews[0].page_referrer, '');
    assert.ok(!JSON.stringify(initialDataLayer).includes('syntheticSecret'), 'GA commands exclude the initial query marker');
    await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'private error marker' })));
    const siteError = (await page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)))).find(args => args[1] === 'site_error');
    assert.equal(siteError?.[2].error_category, 'runtime');
    assert.ok(!JSON.stringify(siteError).includes('private error marker'));

    // SPA route navigation must fire exactly one additional page_view with updated destination title
    await page.locator('.primary-nav a[href="/arcade/"]').click();
    await page.waitForURL(`${origin}/arcade/`);
    await page.waitForFunction(() => document.title === 'Arcade | NoCharge');
    await page.waitForFunction(() => (window.dataLayer || []).some((args) => args[0] === 'event' && args[1] === 'page_view' && args[2]?.page_path === '/arcade/'));

    const postNavViews = extractPageViews(await page.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args))));
    assert.equal(postNavViews.length, 2, 'SPA navigation fires one additional page_view without duplicating initial load');
    assert.equal(postNavViews[1].page_path, '/arcade/');
    assert.equal(postNavViews[1].page_title, 'Arcade | NoCharge');
    assert.equal(await page.locator(`script[src*="googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}"]`).count(), 1, 'SPA navigation does not duplicate gtag.js script');

    // Footer Analytics Settings toggle allows one-click opt-out anytime and clears _ga cookies
    await page.evaluate(() => {
      document.cookie = '_ga=GA1.1.123456.7890; Path=/; SameSite=Lax';
    });
    const footerToggle = page.locator('[data-analytics-toggle="true"]');
    assert.equal(await footerToggle.getAttribute('aria-checked'), 'true');
    await footerToggle.click();
    assert.equal(await footerToggle.getAttribute('aria-checked'), 'false');

    const optedOut = await page.evaluate((id) => ({
      stored: JSON.parse(localStorage.getItem('nocharge:consent') || 'null'),
      disabled: window[`ga-disable-${id}`],
      cookies: document.cookie,
    }), MEASUREMENT_ID);
    assert.equal(optedOut.stored?.status, 'declined', 'footer opt-out writes declined status');
    assert.ok(optedOut.stored.updatedAt >= stored.updatedAt, 'footer opt-out resets updatedAt');
    assert.equal(optedOut.disabled, true, 'footer opt-out sets ga-disable flag');
    assert.equal(optedOut.cookies.includes('_ga='), false, 'footer opt-out removes _ga cookies');

    const eventsBeforeDeclinedError = await page.evaluate(() => window.dataLayer.length);
    await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'declined marker' })));
    assert.equal(await page.evaluate(() => window.dataLayer.length), eventsBeforeDeclinedError, 'declined errors are not queued');

    // Subsequent SPA navigation while opted out must not emit page_view events
    await page.locator('.primary-nav a[href="/tools/"]').click();
    await page.waitForURL(`${origin}/tools/`);
    await page.waitForFunction(() => document.title === 'Tools | NoCharge');
    const viewsAfterOptOut = extractPageViews(await page.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args))));
    assert.equal(viewsAfterOptOut.length, 2, 'no page_view events fire after opting out');

    // Reloading within 180 days keeps banner suppressed and analytics off
    const requestsBeforeReload = gaRequests.length;
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-consent-banner="true"]').count(), 0, 'declined opt-out stays suppressed within 180 days');
    assert.equal(gaRequests.length, requestsBeforeReload, 'no GA4 requests fire on reload while opted out');

    // Fast-forwarding past 180 days re-prompts on next visit
    await page.evaluate((ttl) => {
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() - ttl }));
    }, TTL_180_DAYS_MS);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-consent-banner="true"]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-consent-banner="true"]').count(), 1, 'banner reappears once 180-day opt-out window expires');
    assert.equal(gaRequests.length, requestsBeforeReload, 'expired decline still keeps GA4 off until re-accepted');

    assert.deepEqual(await page.evaluate(() => window.__cspViolations), [], 'no CSP violations in US flow');
    await context.close();
  }

  // 2. EEA/UK/CH visitor (Europe/Berlin, de-DE)
  {
    const gaRequests = [];
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      timezoneId: 'Europe/Berlin',
      locale: 'de-DE',
    });
    await stubGa4Network(context, (url) => gaRequests.push(url));
    // Banners are unrelated to the analytics consent under test; stub them.
    await stubAdsterraNetwork(context);
    context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });

    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    const banner = page.locator('[data-consent-banner="true"]');
    await banner.waitFor({ state: 'visible' });
    assert.equal(gaRequests.length, 0, 'EEA visitor makes zero GA4 requests before explicit opt-in');
    assert.equal(await page.evaluate(() => document.cookie), '', 'EEA visitor sets zero cookies before opt-in');

    // Check equal Accept and Decline buttons & mobile overflow
    const declineBtn = banner.locator('[data-consent-action="decline"]');
    const acceptBtn = banner.locator('[data-consent-action="accept"]');
    const declineBox = await declineBtn.boundingBox();
    const acceptBox = await acceptBtn.boundingBox();
    assert.ok(declineBox && acceptBox);
    assert.ok(declineBox.height >= 44 && acceptBox.height >= 44, 'banner buttons meet 44px mobile touch target');
    assert.ok(Math.abs(declineBox.width - acceptBox.width) <= 2 && Math.abs(declineBox.height - acceptBox.height) <= 1, 'Accept and Decline buttons have equal visual size');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    assert.equal(overflow, true, 'banner causes no horizontal overflow on 390px mobile');

    // Clicking Decline stores { status: 'declined', updatedAt } and suppresses banner for 180 days
    await declineBtn.click();
    assert.equal(await banner.count(), 0, 'Decline hides the banner');
    assert.equal(gaRequests.length, 0, 'Decline makes zero GA4 requests');
    const declined = await page.evaluate(() => JSON.parse(localStorage.getItem('nocharge:consent') || 'null'));
    assert.equal(declined?.status, 'declined');
    assert.equal(typeof declined?.updatedAt, 'number');

    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await banner.count(), 0, 'banner remains hidden within 180 days of Decline');
    assert.equal(gaRequests.length, 0);

    // Expire the 180-day decline -> banner reappears -> Accept enables GA4
    await page.evaluate((ttl) => {
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() - ttl }));
    }, TTL_180_DAYS_MS);
    await page.reload({ waitUntil: 'networkidle' });
    await banner.waitFor({ state: 'visible' });
    assert.equal(gaRequests.length, 0, 'expired decline does not fire GA4 until user clicks Accept');

    await banner.locator('[data-consent-action="accept"]').click();
    assert.equal(await banner.count(), 0, 'Accept hides the banner');
    await page.waitForFunction((id) => document.querySelectorAll(`script[src*="googletagmanager.com/gtag/js?id=${id}"]`).length === 1, MEASUREMENT_ID);
    const accepted = await page.evaluate(() => JSON.parse(localStorage.getItem('nocharge:consent') || 'null'));
    assert.equal(accepted?.status, 'accepted');
    const views = extractPageViews(await page.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args))));
    assert.equal(views.length, 1, 'Accept fires initial page_view once');

    // Navigating to BRC Experience fires one SPA page_view
    await page.goto(`${origin}/experiences/barn-road-chronicles/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => (window.dataLayer || []).some((args) => args[0] === 'event' && args[1] === 'page_view' && args[2]?.page_path === '/experiences/barn-road-chronicles/'));
    const brcViews = extractPageViews(await page.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args))));
    assert.equal(brcViews.length, 1);
    assert.equal(brcViews[0].page_path, '/experiences/barn-road-chronicles/');

    await context.close();
  }

  // 3. Unavailable timezone fallback (Intl returns empty/undefined timeZone)
  {
    const gaRequests = [];
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      locale: 'en-US',
    });
    await stubGa4Network(context, (url) => gaRequests.push(url));
    // Banners are unrelated to the analytics consent under test; stub them.
    await stubAdsterraNetwork(context);
    context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    await page.addInitScript(() => {
      const originalResolved = Intl.DateTimeFormat.prototype.resolvedOptions;
      Intl.DateTimeFormat.prototype.resolvedOptions = function () {
        const result = originalResolved.call(this);
        return { ...result, timeZone: '' };
      };
    });

    await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
    await page.locator('[data-consent-banner="true"]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-consent-banner="true"]').count(), 1, 'unavailable timezone falls back to strict opt-in banner');
    assert.equal(gaRequests.length, 0, 'unavailable timezone blocks GA4 until opt-in');
    await context.close();
  }

  assert.deepEqual(pageErrors, [], 'zero uncaught page errors across analytics scenarios');
  assert.deepEqual(consoleErrors, [], 'zero console errors across analytics scenarios');
  console.log('Analytics browser checks passed: US auto-accept, EEA strict opt-in, unavailable timezone fallback, 180-day decline TTL, footer toggle, single gtag.js load, SPA page_view tracking, and zero CSP/console errors.');
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
