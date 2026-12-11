/**
 * Phase 1 interface-language browser suite (docs/MULTI_LANGUAGE_PLAN.md §7).
 *
 * Verifies the shipped production build in a real browser:
 * - prerendered English chrome by default, with `<html lang="en">`;
 * - the footer language selector persists `nocharge-locale`, swaps
 *   `<html lang>`/`data-locale`, and re-renders header/footer/arcade/consent
 *   chrome in Spanish without navigation or Accept-Language sniffing;
 * - a stored choice returns after reload, switching back restores English, and
 *   an unsupported stored value falls back to English without being rewritten;
 * - 1440×900, 390×844, and 320×700 viewports keep page-level horizontal
 *   overflow at zero and the footer, arcade stage row, full-screen button, and
 *   consent banner inside the viewport.
 *
 * Browser contexts pin `locale: 'en-US'` so nothing depends on the host CI
 * locale; only the explicit `nocharge-locale` choice changes the chrome.
 */

import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await preview({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0, strictPort: false },
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'narrow-320', width: 320, height: 700 },
];
let browser;
let checks = 0;

async function collectOverflow(page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const scrollWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    if (scrollWidth <= width + 1) return [];
    return [`scrollWidth ${scrollWidth} > viewport ${width}`];
  });
}

/** Contained (non-decorative) chrome must fit inside the viewport itself. */
async function chromeOverflow(page, selector) {
  return page.evaluate((target) => {
    const width = document.documentElement.clientWidth;
    const element = document.querySelector(target);
    if (!element) return [`missing ${target}`];
    const rectangle = element.getBoundingClientRect();
    return rectangle.right > width + 0.5 || rectangle.left < -0.5
      ? [`${target} [${rectangle.left.toFixed(1)},${rectangle.right.toFixed(1)}] vs ${width}`]
      : [];
  }, selector);
}

try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    args: ['--no-sandbox'],
  });
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      colorScheme: 'light',
      timezoneId: 'America/New_York',
      reducedMotion: 'reduce',
      locale: 'en-US',
    });
    await stubGa4Network(context);
    await stubAdsterraNetwork(context);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const consoleErrors = [];
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', (error) => consoleErrors.push(error.message));

    for (const route of ['/', '/arcade/', '/arcade/twenty-forty-eight/', '/privacy/']) {
      await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
      await page.locator('.site-footer__language-select').waitFor({ state: 'visible' });
      assert.equal(await page.locator('html').getAttribute('lang'), 'en', `${route} ships english by default (${viewport.name})`);
      const overflow = await collectOverflow(page);
      assert.deepEqual(overflow, [], `${route} has no horizontal overflow at ${viewport.width}px (${viewport.name})`);
      assert.deepEqual(await chromeOverflow(page, '.site-footer__language'), [], `the language selector fits at ${viewport.width}px (${route})`);
      assert.deepEqual(await chromeOverflow(page, '.site-footer'), [], `the footer fits at ${viewport.width}px (${route})`);
      checks += 1;
    }

    // Footer selector: compact, labelled, and at least 32px tall (44px on phones).
    await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    const selector = page.locator('.site-footer__language-select');
    await selector.waitFor({ state: 'visible' });
    assert.equal(await selector.inputValue(), 'en', 'selector starts on English');
    const labelText = await page.locator('.site-footer__language-label').innerText();
    assert.ok(labelText.includes('Language'), 'selector has a visible label');
    const box = await selector.boundingBox();
    assert.ok(box.width >= 60 && box.height >= (viewport.width <= 680 ? 40 : 30), `selector is a usable target (${box.width}×${box.height})`);
    assert.equal(await page.locator(`label[for="${await selector.getAttribute('id')}"]`).count(), 1, 'the select is programmatically labelled');

    await selector.selectOption('es');
    await page.waitForFunction(() => document.documentElement.lang === 'es' && document.documentElement.dataset.locale === 'es');
    assert.equal(await page.evaluate(() => localStorage.getItem('nocharge-locale')), 'es', 'language choice persists under nocharge-locale (no Accept-Language sniffing)');
    assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Inicio', 'header navigation renders Spanish chrome');
    assert.equal(await page.locator('.site-footer__bottom .back-to-top').innerText().then((text) => text.replace('↑', '').trim()), 'Volver arriba', 'footer chrome renders Spanish');
    assert.equal(await page.locator('.site-footer__link-group a[href="/advertising/"]').innerText(), 'Divulgación publicitaria', 'footer legal link is translated');
    assert.equal((await page.locator('.footer-analytics-toggle span').first().innerText()), 'Ajustes de analítica', 'footer analytics toggle is translated');
    const spanishOverflow = await collectOverflow(page);
    assert.deepEqual(spanishOverflow, [], `Spanish chrome has no horizontal overflow at ${viewport.width}px (${viewport.name})`);

    // The choice survives a reload. Prerendered HTML is English by design
    // (docs/MULTI_LANGUAGE_PLAN.md §3), so the inline head bootstrap sets
    // `<html lang>` before paint and the React tree swaps the chrome text right
    // after hydration. Wait for that hydration swap explicitly instead of
    // racing the lazy page chunk.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.lang === 'es', undefined, { timeout: 8000 });
    assert.equal(await page.locator('html').getAttribute('data-locale'), 'es', 'the head bootstrap applies the stored language to <html> before paint');
    await page.waitForFunction(() => document.querySelector('.site-footer__language-select')?.value === 'es', undefined, { timeout: 8000 });
    assert.equal(await page.locator('.site-footer__language-select').inputValue(), 'es', 'the stored language returns in the selector after hydration');
    await page.waitForFunction(() => document.querySelector('.primary-nav .nav-link')?.textContent === 'Inicio', undefined, { timeout: 8000 });
    assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Inicio', 'the stored language re-renders Spanish chrome after hydration');
    await page.locator('.site-footer__language-select').selectOption('en');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Home', 'switching back restores English chrome');
    assert.equal(await page.evaluate(() => localStorage.getItem('nocharge-locale')), 'en', 'the English choice is stored too');
    checks += 1;

    // Phase 2 hooks: the game HUD and board text are NOT translated yet, so a
    // Spanish chrome must leave gameplay copy and its board semantics intact.
    await page.locator('.site-footer__language-select').selectOption('es');
    await page.waitForFunction(() => document.documentElement.lang === 'es');
    await page.goto(`${origin}/arcade/tic-tac-toe/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.lang === 'es');
    assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Inicio', 'es chrome still renders after a client navigation');
    const hudText = await page.locator('.arcade-tic-tac-toe .module-live-status').innerText();
    assert.equal(hudText, 'Elige un tablero y empieza una partida por turnos de cinco rondas.', 'game HUD copy is localized in Spanish');
    const boardLabels = await page.locator('.tic-tac-toe-grid button').evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
    assert.equal(boardLabels.length, 9, 'the board renders all nine cells');
    assert.ok(boardLabels.every((label) => /^Fila \d, columna \d, (?:vacía|X|O)$/u.test(label ?? '')), 'board controls use Spanish spatial accessible labels in Phase 2');
    await page.locator('.site-footer__language-select').selectOption('en');
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    checks += 1;

    // English is unchanged by an unsupported stored value.
    await page.evaluate(() => localStorage.setItem('nocharge-locale', 'de-DE'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'an unsupported stored locale falls back to English');
    assert.equal(await page.evaluate(() => localStorage.getItem('nocharge-locale')), 'de-DE', 'the site never rewrites a stored value it did not set');
    assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), 'Home', 'an unsupported locale keeps English chrome');
    checks += 1;

    // Arcade stage bar (310px-safe) and its translated full-screen control.
    await page.evaluate(() => localStorage.setItem('nocharge-locale', 'es'));
    await page.goto(`${origin}/arcade/twenty-forty-eight/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.lang === 'es');
    await page.locator('.arcade-game-stage__chrome').waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelector('.game-fullscreen-toggle')?.textContent === 'Pantalla completa');
    const stageText = await page.locator('.game-fullscreen-toggle').textContent();
    assert.equal(stageText, 'Pantalla completa', 'the arcade stage bar translates its full-screen control');
    assert.equal(await page.locator('.arcade-game-stage').getAttribute('aria-label'), 'Escenario de Twenty Forty-Eight', 'the stage aria label is translated');
    const stageBox = await page.locator('.arcade-game-stage__chrome').boundingBox();
    assert.ok(stageBox.width <= viewport.width, 'the stage bar fits the viewport');
    const stageOverflow = await collectOverflow(page);
    assert.deepEqual(stageOverflow, [], `the stage bar has no overflow at ${viewport.width}px (${viewport.name})`);
    assert.deepEqual(await chromeOverflow(page, '.arcade-game-stage__chrome'), [], `the arcade chrome row fits at ${viewport.width}px (${viewport.name})`);
    assert.deepEqual(await chromeOverflow(page, '.game-fullscreen-toggle'), [], `the full-screen control fits at ${viewport.width}px (${viewport.name})`);
    // Spanish "Pantalla completa" is wider than "Full screen". The viewport check
    // above cannot see the button covering the stage label, so the two boxes are
    // compared directly: the label may ellipsize, never overlap the control.
    const labelVsControl = await page.evaluate(() => {
      const label = document.querySelector('.arcade-game-stage__label').getBoundingClientRect();
      const control = document.querySelector('.game-fullscreen-toggle').getBoundingClientRect();
      return +(label.right - control.left).toFixed(1);
    });
    assert.ok(labelVsControl <= 0.5, `the stage label never runs under the full-screen control at ${viewport.width}px (${viewport.name}): ${labelVsControl}px`);
    await page.locator('.game-fullscreen-toggle').click();
    await page.waitForFunction(() => document.querySelector('.game-fullscreen-toggle')?.textContent === 'Salir de pantalla completa');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.game-fullscreen-toggle')?.textContent === 'Pantalla completa');
    checks += 1;

    // New LTR locales: selector, persistence, prefixed routes and arcade geometry.
    for (const locale of ['pt-BR', 'hi', 'ru', 'it']) {
      await page.locator('.site-footer__language-select').selectOption(locale);
      assert.equal(await page.evaluate(() => localStorage.getItem('nocharge-locale')), locale);
      for (const route of [`/${locale}/`, ...['arcade', 'tools', 'about', 'advertising', 'privacy', 'terms'].map(section => `/${locale}/${section}/`), '/arcade/twenty-forty-eight/']) {
        await page.goto(`${origin}${route}`, { waitUntil: 'networkidle' });
        await page.waitForFunction((value) => document.documentElement.lang === value, locale);
        assert.equal(await page.locator('.primary-nav .nav-link').first().innerText(), ({ 'pt-BR': 'Início', hi: 'होम', ru: 'Главная', it: 'Home' })[locale], `${locale} actually translates navigation`);
        assert.deepEqual(await collectOverflow(page), [], `${locale} ${route} fits ${viewport.width}px`);
        assert.deepEqual(await chromeOverflow(page, '.site-footer__language'), [], `${locale} selector fits`);
        const clipped = await page.locator('.site-footer__language-label, .game-fullscreen-toggle').evaluateAll((nodes) => nodes.filter((node) => node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent));
        assert.deepEqual(clipped, [], `${locale} labels are not clipped`);
        if (route.startsWith('/arcade/')) {
          const overlap = await page.evaluate(() => document.querySelector('.arcade-game-stage__label').getBoundingClientRect().right - document.querySelector('.game-fullscreen-toggle').getBoundingClientRect().left);
          assert.ok(overlap <= 0.5, `${locale} stage controls never overlap`);
        }
        checks++;
      }
    }

    // Consent banner chrome in Spanish (EEA context forces the banner).
    const consentContext = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      timezoneId: 'Europe/Berlin',
      locale: 'en-US',
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    await stubGa4Network(consentContext);
    await stubAdsterraNetwork(consentContext);
    await consentContext.addInitScript(() => {
      try { localStorage.setItem('nocharge-locale', 'es'); } catch { /* assertions below still run */ }
    });
    const consentPage = await consentContext.newPage();
    await consentPage.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
    const banner = consentPage.locator('[data-consent-banner="true"]');
    await banner.waitFor({ state: 'visible' });
    assert.equal(await banner.locator('.consent-banner__title').innerText(), 'Preferencia de analítica', 'consent banner title is translated');
    assert.equal(await banner.getByRole('button', { name: 'Aceptar' }).count(), 1, 'consent accept button is translated');
    assert.equal(await banner.getByRole('button', { name: 'Rechazar' }).count(), 1, 'consent decline button is translated');
    const bannerOverflow = await collectOverflow(consentPage);
    assert.deepEqual(bannerOverflow, [], `the consent banner fits at ${viewport.width}px (${viewport.name})`);
    assert.deepEqual(await chromeOverflow(consentPage, '.consent-banner'), [], `the consent banner box fits at ${viewport.width}px (${viewport.name})`);
    await consentContext.close();

    assert.deepEqual(consoleErrors, [], `no console errors at ${viewport.width}px (${viewport.name})`);
    await context.close();
  }

  // Privacy page discloses the new key and the no-sniffing behavior.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  await stubGa4Network(context);
  await stubAdsterraNetwork(context);
  const page = await context.newPage();
  await page.goto(`${origin}/privacy/`, { waitUntil: 'domcontentloaded' });
  const privacyText = await page.locator('.legal-page').innerText();
  assert.ok(privacyText.includes('nocharge-locale'), 'Privacy discloses the nocharge-locale key');
  assert.ok(privacyText.includes('Accept-Language') && privacyText.includes('footer language selector'), 'Privacy explains the language selector and that there is no Accept-Language sniffing');
  await context.close();
  checks += 1;

  console.log(`Interface-language checks passed across ${viewports.length} viewports (${checks} checks).`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
