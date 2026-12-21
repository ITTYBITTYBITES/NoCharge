import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const commands = page => page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)));
try {
  const requests = [];
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, timezoneId: 'America/New_York', locale: 'en-US' });
  await stubGa4Network(context, url => requests.push(url)); await stubAdsterraNetwork(context);
  const page = await context.newPage();
  await page.goto(`${origin}/arcade/last-token/?secret=private-query#private-fragment`);
  await page.waitForFunction(() => document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') === 'accepted');
  await page.locator('.arcade-last-token').waitFor();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Player 1 name (optional)').fill('private-player-name');
  await page.getByLabel('Pause between turns for handoff').uncheck();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: '15 tokens', exact: true }).click();
  await page.getByRole('button', { name: 'Start round' }).evaluate(button => { button.click(); button.click(); });
  await page.waitForFunction(() => (window.dataLayer || []).some(a => a[1] === 'game_start'));
  await page.evaluate(() => {
    setTimeout(() => { throw new Error('private-uncaught-error'); }, 0);
    Promise.reject(new Error('private-rejection'));
  });
  await page.waitForFunction(() => (window.dataLayer || []).filter(a => a[1] === 'game_error').length >= 2);
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Take 3 tokens' }).click();
  await page.waitForFunction(() => (window.dataLayer || []).some(a => a[1] === 'game_complete'));
  const current = await commands(page);
  assert.equal(current.filter(a => a[1] === 'game_complete').length, 1);
  const view = current.find(a => a[1] === 'page_view');
  assert.equal(view[2].page_path, '/arcade/last-token/');
  assert.equal(view[2].page_location, `${origin}/arcade/last-token/`);
  const errors = current.filter(a => a[1] === 'game_error');
  assert.deepEqual(errors.map(a => a[2].error_category).sort(), ['promise', 'runtime']);
  const event = current.find(a => a[1] === 'game_start');
  assert.equal(current.filter(a => a[1] === 'game_start').length, 1, 'rapid repeated starts and runtime rerenders emit one game_start per session');
  assert.deepEqual(event[2], { game_slug: 'last-token', mode: 'standard' });
  assert.deepEqual(current.filter(a => a[1] === 'game_complete').map(a => a[2]), [{ game_slug: 'last-token', mode: 'standard' }]);
  assert.ok(!/private-(?:query|fragment|player|uncaught|rejection)/u.test(JSON.stringify(current)), 'commands do not contain user-provided data');
  // Decline after a prior grant: neither new errors nor new game sessions enter the existing queue.
  await page.locator('[data-analytics-toggle="true"]').click();
  const before = await commands(page), requestCount = requests.length;
  await page.evaluate(() => {
    setTimeout(() => { throw new Error('private-declined-error'); }, 0);
    Promise.reject(new Error('private-declined-rejection'));
  });
  await page.getByRole('button', { name: 'Play again' }).click();
  await page.waitForTimeout(150);
  assert.deepEqual(await commands(page), before, 'declined diagnostics and starts are discarded, not queued');
  assert.equal(requests.length, requestCount, 'no GA requests after declining');
  await page.locator('[data-analytics-toggle="true"]').click();
  await page.waitForTimeout(100);
  assert.ok(!JSON.stringify(await commands(page)).includes('private-declined'), 'declined events are not replayed on reacceptance');
  await context.close();

  // Fresh declined visit: no Google request and no dataLayer, including on real errors.
  const deniedRequests = [];
  const denied = await browser.newContext({ timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  await stubGa4Network(denied, url => deniedRequests.push(url)); await stubAdsterraNetwork(denied);
  const deniedPage = await denied.newPage();
  await deniedPage.goto(`${origin}/arcade/last-token/?secret=declined#fragment`);
  await deniedPage.locator('[data-consent-action="decline"]').click();
  await deniedPage.getByRole('button', { name: 'Start round' }).click();
  await deniedPage.evaluate(() => { setTimeout(() => { throw Error('declined-uncaught'); }, 0); Promise.reject(Error('declined-promise')); });
  await deniedPage.waitForTimeout(150);
  assert.equal(deniedRequests.length, 0);
  assert.deepEqual(await commands(deniedPage), []);
  await denied.close();
  // Inject a DOM creation failure inside a route render. React's boundary
  // must recover and send only the bounded render category, not the thrown text.
  const boundaryContext = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
  await stubGa4Network(boundaryContext); await stubAdsterraNetwork(boundaryContext);
  const boundaryPage = await boundaryContext.newPage();
  await boundaryPage.goto(`${origin}/`);
  await boundaryPage.waitForFunction(() => document.querySelector('[data-analytics-toggle]')?.getAttribute('data-analytics-state') === 'accepted');
  await boundaryPage.evaluate(() => {
    const original = document.createElement.bind(document);
    document.createElement = function(name, options) {
      if (name.toLowerCase() === 'h2') {
        throw new Error('private-render-error');
      }
      return original(name, options);
    };
  });
  await boundaryPage.locator('.primary-nav a[href="/tools/"]').click();
  await boundaryPage.getByRole('alert').waitFor();
  const boundaryCommands = await commands(boundaryPage);
  const renderError = boundaryCommands.find(a => a[1] === 'site_error' && a[2]?.error_category === 'render');
  assert.ok(renderError, 'React boundary sends a render error');
  assert.ok(!JSON.stringify(boundaryCommands).includes('private-render-error'));
  await boundaryContext.close();
  console.log('Diagnostics browser checks passed: query stripping, real uncaught error/rejection, game start/completion, React boundary and opt-out/no replay (Google script stubbed).');
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
