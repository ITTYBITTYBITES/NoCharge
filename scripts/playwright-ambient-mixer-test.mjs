import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';

const server = await preview({ logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const address = server.httpServer.address();
assert.ok(address && typeof address === 'object');
const origin = `http://127.0.0.1:${address.port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  const context = await browser.newContext({ timezoneId: 'UTC' });
  // Only the sandboxed Adsterra delivery frame is allowed off-origin; it is stubbed.
  await stubAdsterraNetwork(context);
  context.setDefaultTimeout(12_000);
    context.setDefaultNavigationTimeout(20_000);
    const page = await context.newPage();
  const external = [];
  const errors = [];
  page.on('request', (request) => {
    if (new URL(request.url()).origin === origin) return;
    if (/^https:\/\/bauval\.org\//u.test(request.url())) return;
    external.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.__contexts = [];
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => window.__cspViolations.push(event.violatedDirective));
    const NativeContext = window.AudioContext;
    window.AudioContext = class extends NativeContext {
      constructor() {
        super();
        window.__contexts.push(this);
        const createGain = this.createGain.bind(this);
        this.createGain = () => {
          const gain = createGain();
          if (!this.__master) {
            this.__master = gain;
            this.__analyser = this.createAnalyser();
            gain.connect(this.__analyser);
            this.__analyser.connect(this.destination);
          }
          return gain;
        };
      }
    };
  });
  await page.goto(`${origin}/tools/ambient-mixer/`, { waitUntil: 'networkidle' });
  await page.getByLabel('Soundscape volume').waitFor();
  assert.equal(await page.evaluate(() => window.__contexts.length), 0, 'audio is lazy');
  await page.getByRole('button', { name: 'Play soundscape' }).click();
  await page.getByRole('status').filter({ hasText: 'playing at 24 percent' }).waitFor();
  assert.equal(await page.evaluate(() => window.__contexts[0].state), 'running');
  assert.ok(Math.abs(await page.evaluate(() => window.__contexts[0].__master.gain.value) - 0.24) < 0.000001);
  // Observe actual audio samples, not just a successful UI status.
  await page.waitForFunction(() => {
    const analyser = window.__contexts[0].__analyser;
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    return data.some((sample) => Math.abs(sample) > 0.000001);
  });
  await page.getByRole('button', { name: 'Mute', exact: true }).click();
  assert.equal(await page.evaluate(() => window.__contexts[0].__master.gain.value), 0);
  await page.getByRole('button', { name: 'Unmute', exact: true }).click();
  assert.ok(Math.abs(await page.evaluate(() => window.__contexts[0].__master.gain.value) - 0.24) < 0.000001);
  await page.getByLabel('Soundscape', { exact: true }).selectOption('soft-tones');
  assert.equal(await page.evaluate(() => window.__contexts.length), 1, 'scene changes reuse the active context');
  // A real context suspension must not strand the UI in a false playing state.
  await page.evaluate(()=>window.__contexts[0].suspend());
  await page.getByRole('status').filter({hasText:'Audio interrupted'}).waitFor();
  assert.equal(await page.evaluate(()=>window.__contexts[0].state),'closed');
  await page.getByRole('button',{name:'Play soundscape',exact:true}).click();
  await page.getByRole('status').filter({hasText:'playing at 24 percent'}).waitFor();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  assert.equal(await page.evaluate(() => window.__contexts[1].state), 'closed');
  await page.goto(`${origin}/tools/ambient-mixer/?scene=stream&vol=35`);
  assert.equal(await page.getByLabel('Soundscape',{exact:true}).inputValue(),'stream');
  await page.getByRole('button',{name:'Play soundscape',exact:true}).click();
  await page.getByRole('status').filter({hasText:'Flowing stream playing at 35 percent'}).waitFor();
  await page.getByRole('button',{name:'Stop',exact:true}).click();
  assert.deepEqual(external, [], 'no external audio or other network requests');
  assert.deepEqual(errors, [], 'no uncaught page errors');
  assert.deepEqual(await page.evaluate(() => window.__cspViolations), [], 'no CSP violations');
  console.log('Ambient Mixer browser checks passed: real Web Audio starts on click, produces samples, mutes, changes scene, stops, and makes no external requests.');
} finally {
  if (browser) await browser.close();
  await new Promise((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
}
