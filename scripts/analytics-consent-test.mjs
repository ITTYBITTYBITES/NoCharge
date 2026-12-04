import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
}

async function collectFiles(directory) {
  const children = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(children.map((child) => {
    const childPath = path.join(directory, child.name);
    return child.isDirectory() ? collectFiles(childPath) : [childPath];
  }));
  return nested.flat();
}

const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

try {
  const [consent, analytics] = await Promise.all([
    vite.ssrLoadModule('/src/integrations/consent.ts'),
    vite.ssrLoadModule('/src/integrations/analytics.ts'),
  ]);

  assert.equal(consent.CONSENT_STORAGE_KEY, 'nocharge:consent');
  assert.equal(consent.CONSENT_DECLINE_TTL_MS, 180 * 24 * 60 * 60 * 1000);
  assert.equal(analytics.DEFAULT_GA_MEASUREMENT_ID, 'G-GYQ8TEM6DS');
  assert.equal(analytics.GA_MEASUREMENT_ID, 'G-GYQ8TEM6DS');
  assert.equal(analytics.resolveGaMeasurementId('G-TEST1234'), 'G-TEST1234');
  assert.equal(analytics.resolveGaMeasurementId('invalid-id'), 'G-GYQ8TEM6DS');

  // Region detection checks
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'America/New_York', languages: ['en-US', 'en'] }), false);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'America/Los_Angeles', languages: ['en-US'] }), false);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Asia/Tokyo', languages: ['ja-JP'] }), false);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Europe/London', languages: ['en-US'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Europe/Berlin', languages: ['de-DE'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Europe/Zurich', languages: ['de-CH'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Atlantic/Reykjavik', languages: ['en-US'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'America/New_York', languages: ['en-GB', 'en'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'America/New_York', languages: ['de-DE'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: '', languages: ['en-US'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'UTC', languages: ['en-US'] }), true);
  assert.equal(consent.requiresExplicitAnalyticsConsent({ timeZone: 'Etc/UTC', languages: ['en-US'] }), true);

  const now = 1_796_300_000_000;

  // Non-EEA/UK/CH first visit defaults to accepted and persists nocharge:consent without showing banner
  const usStorage = createMemoryStorage();
  const usInitial = consent.resolveInitialConsentState(now, usStorage, {
    timeZone: 'America/New_York',
    languages: ['en-US', 'en'],
  });
  assert.equal(usInitial.accepted, true);
  assert.equal(usInitial.showBanner, false);
  assert.equal(usInitial.requiresExplicitOptIn, false);
  assert.deepEqual(JSON.parse(usStorage.getItem('nocharge:consent')), { status: 'accepted', updatedAt: now });

  // EEA/UK/CH first visit defaults to denied and shows banner without writing consent yet
  const eeaStorage = createMemoryStorage();
  const eeaInitial = consent.resolveInitialConsentState(now, eeaStorage, {
    timeZone: 'Europe/Berlin',
    languages: ['de-DE'],
  });
  assert.equal(eeaInitial.accepted, false);
  assert.equal(eeaInitial.showBanner, true);
  assert.equal(eeaInitial.requiresExplicitOptIn, true);
  assert.equal(eeaStorage.getItem('nocharge:consent'), null);

  // Unavailable timezone falls back to strict opt-in
  const unknownTzStorage = createMemoryStorage();
  const unknownTz = consent.resolveInitialConsentState(now, unknownTzStorage, {
    timeZone: '',
    languages: ['en-US'],
  });
  assert.equal(unknownTz.accepted, false);
  assert.equal(unknownTz.showBanner, true);
  assert.equal(unknownTz.requiresExplicitOptIn, true);

  // Declined state suppresses banner for < 180 days, then re-prompts at >= 180 days
  const declinedAt = now - (179 * 24 * 60 * 60 * 1000);
  const activeDeclineStorage = createMemoryStorage({
    'nocharge:consent': JSON.stringify({ status: 'declined', updatedAt: declinedAt }),
  });
  const activeDecline = consent.resolveInitialConsentState(now, activeDeclineStorage, {
    timeZone: 'America/New_York',
    languages: ['en-US'],
  });
  assert.equal(activeDecline.accepted, false);
  assert.equal(activeDecline.showBanner, false);

  const expiredAt = now - consent.CONSENT_DECLINE_TTL_MS;
  const expiredDeclineStorage = createMemoryStorage({
    'nocharge:consent': JSON.stringify({ status: 'declined', updatedAt: expiredAt }),
  });
  const expiredDecline = consent.resolveInitialConsentState(now, expiredDeclineStorage, {
    timeZone: 'America/New_York',
    languages: ['en-US'],
  });
  assert.equal(expiredDecline.accepted, false);
  assert.equal(expiredDecline.showBanner, true);

  // Accepted state never expires or re-prompts
  const oldAcceptedStorage = createMemoryStorage({
    'nocharge:consent': JSON.stringify({ status: 'accepted', updatedAt: now - 400 * 24 * 60 * 60 * 1000 }),
  });
  const oldAccepted = consent.resolveInitialConsentState(now, oldAcceptedStorage, {
    timeZone: 'Europe/London',
    languages: ['en-GB'],
  });
  assert.equal(oldAccepted.accepted, true);
  assert.equal(oldAccepted.showBanner, false);

  // Blocked localStorage falls back cleanly without throwing
  const throwingStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
  };
  const fallbackState = consent.resolveInitialConsentState(now, throwingStorage, {
    timeZone: 'America/New_York',
    languages: ['en-US'],
  });
  assert.equal(fallbackState.accepted, true);
  assert.equal(fallbackState.showBanner, false);

  // Prerendered HTML files must never embed static third-party gtag/js tags (consent-gated client load only)
  const htmlFiles = (await collectFiles(dist)).filter((file) => file.endsWith('.html'));
  assert.ok(htmlFiles.length >= 335, 'all prerendered HTML files are present in dist/');
  for (const htmlFile of htmlFiles) {
    const html = await readFile(htmlFile, 'utf8');
    assert.ok(!/googletagmanager\.com|gtag\/js/i.test(html), `${path.relative(dist, htmlFile)} has no unsolicited static gtag.js tag`);
  }

  // Built JS assets must include G-GYQ8TEM6DS and nocharge:consent
  const jsFiles = (await collectFiles(path.join(dist, 'assets'))).filter((file) => file.endsWith('.js'));
  const combinedJs = (await Promise.all(jsFiles.map((file) => readFile(file, 'utf8')))).join('\n');
  assert.ok(combinedJs.includes('G-GYQ8TEM6DS'), 'built JS bundles configure GA4 measurement ID G-GYQ8TEM6DS');
  assert.ok(combinedJs.includes('nocharge:consent'), 'built JS bundles include nocharge:consent');

  console.log(`Analytics & consent unit checks passed (${htmlFiles.length} prerendered HTML files checked, region-aware defaults & 180-day decline TTL verified).`);
} finally {
  await vite.close();
}
