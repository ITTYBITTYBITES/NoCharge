import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
const server = await preview({ logLevel: 'error', preview: { host: '0.0.0.0', port: 0 } });
const origin = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
try {
  // No-JS and delayed/offline modules: real static content must paint unaided.
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 390, height: 844 } });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || /\/assets\/.*\.(js|css)$/.test(url.pathname)) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    // Blocked storage must not turn persistent failed modules into reload loops.
    if (javaScriptEnabled) await context.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } });
    });
    await page.goto(origin + '/arcade/', { waitUntil: 'domcontentloaded' });
    await page.locator('main h1').waitFor();
    assert.equal(await page.locator('main h1').innerText(), 'Arcade');
    assert.ok(await page.locator('main').evaluate(el => el.getBoundingClientRect().height > 100));
    assert.equal(new URL(page.url()).searchParams.has('__nc_refresh'), false);
    await context.close();
  }
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    let release;
    const delayed = new Promise(resolve => { release = resolve; });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (/\/assets\/.*\.js$/.test(url.pathname)) await delayed;
      return route.continue();
    });
    const page = await context.newPage();
    const navigation = page.goto(origin + '/arcade/', { waitUntil: 'domcontentloaded' });
    await page.locator('main h1').waitFor();
    assert.equal(await page.locator('main h1').innerText(), 'Arcade', 'static paint precedes delayed modules');
    assert.ok(await page.locator('main').evaluate(el => el.getBoundingClientRect().height > 100));
    release(); await navigation;
    await context.close();
  }
  for (const kind of ['vite', 'rejection', 'script', 'css']) {
    const context = await browser.newContext();
    let navigations = 0;
    await context.route('**/*', route => {
      const request = route.request(), url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      if (request.isNavigationRequest() && request.frame() === request.frame().page().mainFrame()) navigations++;
      // Force repeated entry failure, including after the cache-busting navigation.
      if (/\/assets\/.*\.js$/.test(url.pathname) && (url.pathname.includes('missing-') || request.frame().page().url().includes('__nc_refresh='))) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('nocharge:arcade-slice-v1', '{"preserved":true}');
      localStorage.setItem('brc_act1_state', '{"inventory":[]}');
    });
    await page.goto(origin + '/arcade/?daily=test#keep-sync', { waitUntil: 'domcontentloaded' });
    await page.evaluate(kind => {
      sessionStorage.removeItem('nocharge:asset-recovery-at');
      const error = new TypeError('Failed to fetch dynamically imported module: ' + location.origin + '/assets/old-12345678.js');
      if (kind === 'vite') {
        const event = new Event('vite:preloadError', { cancelable: true });
        event.payload = error; dispatchEvent(event);
      } else if (kind === 'rejection') dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { reason: error, promise: Promise.resolve() }));
      else {
        const element = document.createElement(kind === 'css' ? 'link' : 'script');
        if (kind === 'css') { element.rel = 'stylesheet'; element.href = '/assets/missing-12345678.css'; }
        else { element.type = 'module'; element.src = '/assets/missing-12345678.js'; }
        document.head.append(element); element.dispatchEvent(new Event('error'));
      }
    }, kind);
    await page.waitForURL(url => url.searchParams.has('__nc_refresh'));
    await page.locator('#nocharge-recovery-notice').waitFor();
    await page.waitForTimeout(200);
    assert.equal(navigations, 2, `${kind}: exactly one reload despite repeated failure`);
    assert.equal(new URL(page.url()).hash, '#keep-sync');
    assert.equal(new URL(page.url()).searchParams.get('daily'), 'test');
    assert.equal(await page.evaluate(() => localStorage.getItem('nocharge:arcade-slice-v1')), '{"preserved":true}');
    await page.locator('main h1').waitFor();
    // Unrelated app errors must never trigger recovery.
    const count = navigations;
    await page.evaluate(() => dispatchEvent(new ErrorEvent('error', { message: 'Unrelated application error' })));
    assert.equal(navigations, count);
    await context.close();
  }
  console.log('PASS deployment recovery: static paint with blocked JS/CSS, no JS, blocked storage, stale entry/CSS/dynamic imports, one reload, persistent fallback, preserved URL and save storage.');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
