import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubGa4Network } from './ga4-route-stub.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
const eventCommands = page => page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)).filter(args => args[0] === 'event'));

try {
  const requests = [];
  const context = await browser.newContext({ timezoneId: 'America/New_York', locale: 'en-US' });
  await stubGa4Network(context, url => requests.push(url));
  await stubAdsterraNetwork(context);
  await context.addInitScript(() => { window.__printCalls = 0; window.print = () => { window.__printCalls += 1; }; });
  const page = await context.newPage();
  await page.goto(`${origin}/printables/space-word-search/?privateQuery=print-secret#private-fragment`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('[data-analytics-toggle="true"]')?.getAttribute('data-analytics-state') === 'accepted');
  const printButton = page.getByRole('button', { name: 'Print or save as PDF' });
  await printButton.waitFor({ state: 'visible' });
  await printButton.click();
  await page.getByLabel('Paper size').selectOption('a4'); // A state update forces a rerender between rapid print actions.
  await printButton.click();
  assert.equal(await page.evaluate(() => window.__printCalls), 2, 'both explicit print actions still open the browser print flow');
  let events = await eventCommands(page);
  const printEvents = events.filter(args => args[1] === 'printable_print');
  assert.equal(printEvents.length, 1, 'rapid print clicks produce one event per short action burst');
  assert.deepEqual(printEvents[0][2], {
    item_id: 'printable-space-word-search',
    printable_slug: 'space-word-search',
    category: 'Words & Language',
    locale: 'en',
  });

  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '/downloads/space-word-search.pdf?privateQuery=download-secret#private';
    link.download = 'space-word-search.pdf';
    link.hidden = true;
    link.addEventListener('click', event => event.preventDefault(), { once: true });
    document.querySelector('[data-printable-page]')?.append(link);
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  events = await eventCommands(page);
  const downloadEvents = events.filter(args => args[1] === 'printable_download');
  assert.equal(downloadEvents.length, 1, 'download links on a printable page emit one printable_download');
  assert.deepEqual(downloadEvents[0][2], {
    item_id: 'printable-space-word-search',
    printable_slug: 'space-word-search',
    category: 'Words & Language',
    locale: 'en',
  });

  await page.goto(`${origin}/tools/json-workbench/?privateQuery=tool-secret#private-fragment`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('[data-analytics-toggle="true"]')?.getAttribute('data-analytics-state') === 'accepted');
  const jsonInput = page.getByRole('textbox', { name: 'JSON input' });
  await jsonInput.fill('{"private":"input-secret"}');
  await jsonInput.fill('{"private":"second-secret"}');
  await page.getByRole('button', { name: 'Format JSON' }).click();
  await page.waitForFunction(() => (window.dataLayer || []).some(args => args[0] === 'event' && args[1] === 'tool_run'));
  events = await eventCommands(page);
  const toolRuns = events.filter(args => args[1] === 'tool_run');
  assert.equal(toolRuns.length, 2, 'rerenders and repeated input changes dedupe the default tool action while explicit sub-modes are distinct');
  assert.deepEqual(toolRuns[0][2], { tool_name: 'json-workbench' });
  assert.deepEqual(toolRuns[1][2], { tool_name: 'json-workbench', action: 'format' });
  assert.ok(!JSON.stringify(events).includes('secret'), 'event payloads exclude queries, fragments, and tool input');
  assert.ok(requests.some(url => url.includes('G-GYQ8TEM6DS')), 'consented events use the configured GA4 stream');
  await context.close();

  const deniedRequests = [];
  const denied = await browser.newContext({ timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  await stubGa4Network(denied, url => deniedRequests.push(url));
  await stubAdsterraNetwork(denied);
  await denied.addInitScript(() => { window.print = () => {}; });
  const deniedPage = await denied.newPage();
  await deniedPage.goto(`${origin}/printables/space-word-search/?secret=denied`, { waitUntil: 'networkidle' });
  await deniedPage.locator('[data-consent-banner="true"]').waitFor({ state: 'visible' });
  await deniedPage.locator('[data-consent-action="decline"]').click();
  await deniedPage.getByRole('button', { name: 'Print or save as PDF' }).evaluate(button => { button.click(); button.click(); });
  await deniedPage.getByRole('checkbox', { name: 'Mark STAR as found' }).check();
  assert.deepEqual(await eventCommands(deniedPage), [], 'print and other interactions emit zero GA4 events after decline');
  assert.equal(deniedRequests.length, 0, 'declined users make no GA4 script or collection requests');
  await denied.close();
  console.log('GA4 event browser checks passed: printable print/download, safe tool_run actions, rapid-action dedupe, and no events after decline.');
} finally {
  await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
