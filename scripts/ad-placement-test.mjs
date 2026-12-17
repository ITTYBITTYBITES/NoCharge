import { verifyH5Lifecycle } from './h5-lifecycle-cases.mjs';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
});

function htmlPathForRoute(route) {
  const parts = route.split('/').filter(Boolean);
  return parts.length ? path.join(dist, ...parts, 'index.html') : path.join(dist, 'index.html');
}

function expectedSlotIds(route) {
  if (route === '/') return ['home-footer'];
  if (['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/'].includes(route)) return [];
  if (route === '/arcade/') return ['arcade-hub-footer'];
  if (route === '/experiences/') return ['experiences-hub-footer'];
  if (route === '/tools/') return ['tools-hub-top'];
  if (route === '/guides/') return ['guides-hub-footer'];
  if (route === '/printables/') return ['printables-hub-footer'];
  if (route.startsWith('/printables/categories/')) return ['printables-category-footer'];
  if (route === '/discover/') return ['discover-footer'];
  const parts = route.split('/').filter(Boolean);
  // Order matters: the gameplay banner sits directly below the stage, the
  // companion banner below that.
  if (parts.length === 2 && parts[0] === 'arcade') return ['arcade-gameplay-leaderboard', 'arcade-detail-companion'];
  if (parts.length === 2 && parts[0] === 'printables') return ['printables-detail-header', 'printables-detail-below-sheet'];
  if (parts.length === 2 && parts[0] === 'experiences') {
    return ['shattered-foil', 'yearglass-sanctuary', 'profivue', 'rideside', 'barn-road-chronicles', 'coosjoint', 'twosecondwitness'].includes(parts[1])
      ? []
      : ['experience-detail-after-interaction'];
  }
  if (parts.length === 2 && parts[0] === 'tools') return ['tools-detail-post-documentation'];
  if (parts.length === 2 && parts[0] === 'guides') return ['guides-detail-mid-editorial'];
  return [];
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'u'))?.[1] ?? null;
}

async function collectFiles(directory) {
  const children = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(children.map((child) => {
    const childPath = path.join(directory, child.name);
    return child.isDirectory() ? collectFiles(childPath) : [childPath];
  }));
  return nested.flat();
}

const blockedAdNetworkPatterns = [
  /adsbygoogle/i,
  /googlesyndication/i,
  /doubleclick\.net/i,
  /googleadservices/i,
  /ca-pub-[\da-z-]+/i,
];

// Adsterra markup may exist only inside an iframe srcdoc document. If any of
// these appear in the top-level HTML, the network leaked into the host DOM.
const blockedAdsterraDocumentPatterns = [
  /atOptions/iu,
  /bauval\.org/iu,
  /highperformanceformat/iu,
  /adsterra\.com/iu,
];

// Video ads, popunders, social bars, and auto-interstitials are never approved.
const blockedIntrusiveAdPatterns = [
  /(?:invoke|load|show)\w*Popunder/iu,
  /socialBarInvokeBreak/iu,
  /AdsterraInterstitial/iu,
  /inPagePush\s*\(/iu,
];

const blockedStaticAnalyticsPatterns = [
  /googletagmanager/i,
  /google-analytics/i,
  /analytics\.js/i,
  /gtag\/(?:js|js\?)/i,
];

try {
  const advertising = await vite.ssrLoadModule('/src/integrations/advertising.ts');
  const site = await vite.ssrLoadModule('/src/site.ts');
  const arcadeRuntime = await vite.ssrLoadModule('/src/modules/arcade/runtime.ts');
  await verifyH5Lifecycle(arcadeRuntime.ArcadeRuntimeCoordinator, advertising.h5GamesAdsAdapter);
  assert.equal(advertising.MONETIZATION_CONFIG.enabled, true, 'the Adsterra display provider is active centrally');
  assert.equal(advertising.MONETIZATION_CONFIG.networkRequestsAllowed, true, 'Adsterra delivery requests are allowed centrally');
  assert.equal(advertising.MONETIZATION_CONFIG.adsense.enabled, false, 'AdSense is disabled centrally');
  assert.equal(advertising.MONETIZATION_CONFIG.h5GamesAds.enabled, false, 'H5 Games Ads is disabled centrally');
  assert.equal(advertising.MONETIZATION_CONFIG.adsterra.provider, 'adsterra', 'Adsterra is the only active display provider');
  assert.equal(advertising.MONETIZATION_CONFIG.adsterra.deliveryHost, 'https://bauval.org', 'Adsterra delivery uses the approved host');
  assert.equal(advertising.getAdSlotStatus(), 'active', 'all rendered slot status derives as active for Adsterra');
  assert.equal(advertising.H5_GAMES_ADS_ENABLED, false, 'H5 adapter cannot initialize while H5 Games Ads stays off');
  assert.deepEqual(advertising.MONETIZATION_CONFIG.adsense, {
    enabled: false,
    requestedEnabled: false,
    publisherIdValid: false,
  }, 'AdSense has no requested activation or publisher ID by default');
  assert.deepEqual(advertising.MONETIZATION_CONFIG.h5GamesAds, {
    enabled: false,
    requestedEnabled: false,
  }, 'H5 Games Ads remains inactive by default');

  const futureActivationRequest = advertising.createMonetizationConfig({
    VITE_ADSENSE_CLIENT_ID: 'ca-pub-1234567890123456',
    VITE_ADS_ENABLED: 'true',
    VITE_H5_ADS_ENABLED: 'true',
  });
  assert.equal(futureActivationRequest.adsense.requestedEnabled, true, 'VITE_ADS_ENABLED is read as future activation intent');
  assert.equal(futureActivationRequest.adsense.publisherIdValid, true, 'VITE_ADSENSE_CLIENT_ID is format-checked without being exposed');
  assert.equal(futureActivationRequest.h5GamesAds.requestedEnabled, true, 'VITE_H5_ADS_ENABLED is read as future activation intent');
  assert.equal(futureActivationRequest.adsense.enabled, false, 'a valid ID and opt-in flag still do not activate AdSense');
  assert.equal(futureActivationRequest.h5GamesAds.enabled, false, 'H5 opt-in still does not activate the adapter');
  assert.equal(futureActivationRequest.adsterra.provider, 'adsterra', 'Adsterra remains the provider even with retired intent variables');
  const invalidPublisherRequest = advertising.createMonetizationConfig({
    VITE_ADSENSE_CLIENT_ID: 'publisher-placeholder',
    VITE_ADS_ENABLED: 'true',
  });
  assert.equal(invalidPublisherRequest.adsense.publisherIdValid, false, 'malformed publisher identifiers fail closed');
  assert.equal(invalidPublisherRequest.adsense.enabled, false, 'malformed publisher identifiers never activate AdSense');

  // Adsterra unit registry and the sandboxed iframe document builder.
  const expectedUnits = {
    'leaderboard-728x90': { size: '728x90', width: 728, height: 90, key: 'a199226578c2c0b962341e6036074857' },
    'rectangle-300x250': { size: '300x250', width: 300, height: 250, key: 'bbf27229842bc99d26b859e45478df34' },
    'mobile-leaderboard-320x50': { size: '320x50', width: 320, height: 50, key: '40e152263863504f784358cd6dba0c2b' },
    'banner-468x60': { size: '468x60', width: 468, height: 60, key: '05341facdbdd1fd01334371a4430eb5b' },
  };
  assert.deepEqual(Object.keys(advertising.ADSTERRA_UNITS), Object.keys(expectedUnits), 'exactly the four approved Adsterra units are registered');
  for (const [unitId, expected] of Object.entries(expectedUnits)) {
    const unit = advertising.ADSTERRA_UNITS[unitId];
    assert.equal(unit.provider, 'adsterra', `${unitId} is an Adsterra unit`);
    assert.equal(unit.size, expected.size, `${unitId} advertises its exact size`);
    assert.equal(unit.width, expected.width, `${unitId} width matches its size token`);
    assert.equal(unit.height, expected.height, `${unitId} height matches its size token`);
    assert.equal(unit.key, expected.key, `${unitId} uses the issued Adsterra key`);
    assert.equal(unit.scriptUrl, `https://bauval.org/22/${expected.key}`, `${unitId} loads its script from the approved delivery host`);
    const frameDocument = advertising.buildAdsterraIframeDocument(unit);
    assert.ok(frameDocument.includes(advertising.buildAdsterraAtOptionsScript(unit)), `${unitId} frame embeds the exact atOptions object`);
    assert.ok(frameDocument.includes(`atOptions = { 'key' : '${expected.key}', 'format' : 'iframe', 'height' : ${expected.height}, 'width' : ${expected.width}, 'params' : {} };`),
      `${unitId} atOptions uses the iframe format with matching width and height`);
    assert.ok(frameDocument.includes(`<script type="text/javascript" data-cfasync="false" src="https://bauval.org/22/${expected.key}"></script>`),
      `${unitId} frame loads data-cfasync="false" from the delivery host`);
    assert.ok(!/window\.top|window\.parent\.location|top\.location|opener\.location/i.test(frameDocument), `${unitId} frame document contains no top-level navigation code`);
  }
  assert.equal(advertising.AD_IFRAME_SANDBOX, 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox', 'the approved frame sandbox is exactly the reviewed token set');
  assert.deepEqual(advertising.AD_IFRAME_SANDBOX.split(' ').sort(), ['allow-popups', 'allow-popups-to-escape-sandbox', 'allow-same-origin', 'allow-scripts'],
    'the ad sandbox grants scripts, same-origin, and popups only');
  assert.ok(!advertising.AD_IFRAME_SANDBOX.includes('allow-top-navigation'), 'the ad sandbox never grants allow-top-navigation');
  assert.equal(advertising.AD_IFRAME_REFERRER_POLICY, 'no-referrer-when-downgrade', 'ad frames use the reviewable referrer policy');
  assert.deepEqual([...advertising.ADSTERRA_CREATIVE_HOSTS], ['https://*.adsterra.com', 'https://*.highperformanceformat.com'], 'creative subframe hosts are documented for the edge CSP');
  const approvedUnitIds = Object.keys(advertising.ADSTERRA_UNITS);
  for (const [slotId, layout] of Object.entries(advertising.AD_SLOT_LAYOUTS)) {
    assert.ok(approvedUnitIds.includes(layout.wideUnit), `${slotId} uses an approved wide unit`);
    assert.ok(approvedUnitIds.includes(layout.mediumUnit), `${slotId} uses an approved medium unit`);
    if ('narrowUnit' in layout) assert.ok(approvedUnitIds.includes(layout.narrowUnit), `${slotId} uses an approved narrow unit`);
    assert.ok(layout.desktopMinHeight >= 90 + 46, `${slotId} reserves at least the leaderboard height plus the label allowance`);
    for (const id of [layout.wideUnit, layout.mediumUnit, ...(layout.narrowUnit ? [layout.narrowUnit] : [])]) {
      assert.ok(layout.desktopMinHeight >= advertising.ADSTERRA_UNITS[id].height + 46, `${slotId} reserves every eligible desktop creative, including narrow columns`);
    }
    // The narrow breakpoint must never under-reserve, or the slot collapses
    // when a taller creative is selected below 728px.
    assert.equal(layout.mobileMinHeight, Math.max(...[layout.mediumUnit, ...(layout.narrowUnit ? [layout.narrowUnit] : [])].map(id => advertising.ADSTERRA_UNITS[id].height)) + 46,
      `${slotId} reserves the tallest selectable mobile creative plus the label allowance`);
  }
  const homeLayout = advertising.AD_SLOT_LAYOUTS['home-footer'];
  const editorialLayout = advertising.AD_SLOT_LAYOUTS['guides-detail-mid-editorial'];
  assert.equal(advertising.resolveAdsterraUnit(homeLayout, 1164), 'leaderboard-728x90', 'a full-width desktop container selects the 728×90 leaderboard');
  assert.equal(advertising.resolveAdsterraUnit(homeLayout, 340), 'mobile-leaderboard-320x50', 'a phone-width container selects the 320×50 leaderboard');
  assert.equal(advertising.resolveAdsterraUnit(editorialLayout, 700), 'rectangle-300x250', 'an editorial column just under 728px selects the 300×250 rectangle');
  assert.equal(advertising.resolveAdsterraUnit(editorialLayout, 290), null, 'a container narrower than every approved unit stays empty instead of cropping a creative');
  const printableBannerLayout = advertising.AD_SLOT_LAYOUTS['printables-detail-header'];
  assert.deepEqual(
    [1000, 600, 340, 290].map((width) => advertising.resolveAdsterraUnit(printableBannerLayout, width)),
    ['leaderboard-728x90', 'banner-468x60', 'mobile-leaderboard-320x50', null],
    'printable header slots resolve all three existing banner tiers and stay empty below 320px rather than cropping',
  );
  const printableLowerLayout = advertising.AD_SLOT_LAYOUTS['printables-detail-below-sheet'];
  assert.deepEqual(
    [1000, 600, 290].map((width) => advertising.resolveAdsterraUnit(printableLowerLayout, width)),
    ['leaderboard-728x90', 'rectangle-300x250', null],
    'the below-sheet placement resolves to the approved 300×250 rectangle when the leaderboard no longer fits',
  );

  // The gameplay slot is the only three-tier layout: 728 → 468 → 320 → empty.
  const gameplay = advertising.AD_SLOT_LAYOUTS['arcade-gameplay-leaderboard'];
  assert.equal(gameplay.pageType, 'arcade-detail', 'the gameplay slot belongs to arcade detail pages');
  assert.equal(gameplay.zone, 'gameplay-stage-footer', 'the gameplay slot declares its below-stage zone');
  assert.deepEqual(
    [1184, 748, 599, 322, 252].map((width) => advertising.resolveAdsterraUnit(gameplay, width)),
    ['leaderboard-728x90', 'leaderboard-728x90', 'banner-468x60', 'mobile-leaderboard-320x50', null],
    'the gameplay slot selects 728x90, then 468x60, then 320x50, and stays empty below 320px instead of cropping',
  );
  assert.equal(gameplay.mobileMinHeight, 60 + 46, 'the gameplay slot reserves the taller 468x60 banner even below the mobile CSS breakpoint');

  const eligibleGame = {
    contentId: 'arcade-pattern-pairs',
    contentType: 'game',
    published: true,
    h5AdsEligible: true,
  };
  assert.equal(advertising.canInitializeH5GamesAds(eligibleGame), false, 'central config keeps even an otherwise eligible game inactive');
  assert.deepEqual(await advertising.h5GamesAdsAdapter.init(eligibleGame), { status: 'inactive' }, 'H5 adapter init resolves immediately as inactive');
  const lifecycleCalls = { before: 0, after: 0, dismissed: 0, done: 0 };
  for (const type of ['preroll', 'next', 'reward']) {
    const result = await advertising.h5GamesAdsAdapter.requestBreak({
      type,
      onBeforeAd: () => { lifecycleCalls.before += 1; },
      onAfterAd: () => { lifecycleCalls.after += 1; },
      onAdDismissed: () => { lifecycleCalls.dismissed += 1; },
      onBreakDone: (breakResult) => {
        assert.equal(breakResult.type, type, `${type} no-op completion preserves its lifecycle type`);
        lifecycleCalls.done += 1;
      },
    });
    assert.deepEqual(result, { status: 'inactive', type }, `${type} break resolves as an inactive no-op`);
  }
  assert.deepEqual(lifecycleCalls, { before: 0, after: 0, dismissed: 0, done: 3 }, 'inactive lifecycle never pauses/mutes or reports a dismiss; completion proceeds safely');
  for (const lifecycleMethod of ['onBeforeAd', 'onAfterAd', 'onAdDismissed']) {
    assert.equal(typeof advertising.h5GamesAdsAdapter[lifecycleMethod], 'function', `${lifecycleMethod} is exposed as a typed lifecycle hook`);
    assert.doesNotThrow(() => advertising.h5GamesAdsAdapter[lifecycleMethod](), `${lifecycleMethod} is inert while disabled`);
  }

  const runtimeEvents = [];
  const requestedBreaks = [];
  const emittedBreakpoints = [];
  const coordinator = new arcadeRuntime.ArcadeRuntimeCoordinator({
    contentId: 'arcade-simon',
    allowedBreakpoints: ['round-end', 'game-over'],
    adapter: { requestBreak: async (request) => {
      requestedBreaks.push(request);
      return { status: 'inactive', type: request.type };
    } },
    onBreakpoint: (point) => emittedBreakpoints.push(point),
  });
  const mockRuntime = {
    init: () => runtimeEvents.push('init'),
    start: () => runtimeEvents.push('start'),
    pause: (reason) => runtimeEvents.push(`pause:${reason}`),
    resume: () => runtimeEvents.push('resume'),
    destroy: () => runtimeEvents.push('destroy'),
    onRoundEnd: async () => {},
    onGameOver: async () => {},
  };
  const unregisterRuntime = coordinator.register(mockRuntime);
  coordinator.start();
  coordinator.setPauseReason('hidden', true);
  coordinator.setPauseReason('blur', true);
  coordinator.setPauseReason('hidden', false);
  assert.equal(runtimeEvents.includes('resume'), false, 'clearing one pause reason cannot resume a game while another reason remains');
  coordinator.setPauseReason('blur', false);
  assert.deepEqual(runtimeEvents.slice(0, 4), ['init', 'start', 'pause:hidden', 'resume'], 'the coordinator dispatches typed lifecycle start/pause/resume actions');
  const naturalEvent = { outcome: 'win', round: 1 };
  await coordinator.requestBreak('round-end', naturalEvent);
  await coordinator.requestBreak('game-over', naturalEvent);
  await coordinator.requestBreak('routine-move', naturalEvent);
  assert.equal(requestedBreaks.length, 0, 'terminal notifications never request automatic ads');
  assert.deepEqual(emittedBreakpoints, ['round-end', 'game-over']);
  let grants = 0;
  await coordinator.requestRewardedBreak('test', () => { grants += 1; });
  const reward = requestedBreaks[0];
  assert.equal(reward.type, 'reward');
  // Late callbacks after a completed request must be ignored.
  reward.onAdViewed();
  assert.equal(grants, 0);

  let resolveReward;
  const pendingRequests = [];
  const pendingCoordinator = new arcadeRuntime.ArcadeRuntimeCoordinator({
    contentId: 'test', allowedBreakpoints: [],
    adapter: { requestBreak: (request) => { pendingRequests.push(request); return new Promise((resolve) => { resolveReward = resolve; }); } },
  });
  const stopPending = pendingCoordinator.register(mockRuntime);
  const promise = pendingCoordinator.requestRewardedBreak('hint', () => { grants += 1; });
  const current = pendingRequests[0];
  current.onBeforeAd();
  pendingCoordinator.setPauseReason('hidden', true);
  current.onAdViewed(); current.onAdViewed();
  assert.equal(grants, 1, 'view grants once');
  current.onAfterAd();
  assert.equal(runtimeEvents.at(-1), 'pause:ad-break', 'ad end cannot clear hidden pause');
  pendingCoordinator.setPauseReason('hidden', false);
  resolveReward({ status: 'inactive', type: 'reward' });
  await promise;
  const dismissedPromise = pendingCoordinator.requestRewardedBreak('hint', () => { grants += 1; });
  pendingRequests[1].onAdDismissed(); pendingRequests[1].onAdViewed();
  resolveReward({ status: 'inactive', type: 'reward' }); await dismissedPromise;
  assert.equal(grants, 1, 'dismissal does not grant');
  const restartedPromise = pendingCoordinator.requestRewardedBreak('hint', () => { grants += 1; });
  pendingCoordinator.start(); pendingRequests[2].onAdViewed();
  resolveReward({ status: 'inactive', type: 'reward' }); await restartedPromise;
  assert.equal(grants, 1, 'restart invalidates an outstanding reward');
  const stalePromise = pendingCoordinator.requestRewardedBreak('hint', () => { grants += 1; });
  stopPending(); pendingRequests[3].onAdViewed();
  resolveReward({ status: 'inactive', type: 'reward' }); await stalePromise;
  assert.equal(grants, 1, 'unmounted game cannot receive a reward');
  pendingCoordinator.dispose();
  unregisterRuntime();
  coordinator.dispose();
  assert.equal(runtimeEvents.filter((event) => event === 'destroy').length, 2, 'each registered game is destroyed exactly once');

  const htmlPaths = new Map();
  for (const route of site.prerenderPages.map((page) => page.path)) {
    htmlPaths.set(route, htmlPathForRoute(route));
  }
  const routeHtml = new Map();
  for (const [route, file] of htmlPaths) routeHtml.set(route, await readFile(file, 'utf8'));
  routeHtml.set('/__404__/', await readFile(path.join(dist, '404.html'), 'utf8'));

  let slotCount = 0;
  for (const [route, html] of routeHtml) {
    const expected = route === '/__404__/' ? [] : expectedSlotIds(route);
    const tags = [...html.matchAll(/<aside\b[^>]*\bdata-ad-slot="([^"]+)"[^>]*>/giu)].map((match) => match[0]);
    const actual = tags.map((tag) => attribute(tag, 'data-ad-slot'));
    assert.deepEqual(actual, expected, `${route} renders exactly its approved ad slots and no others`);

    for (const tag of tags) {
      const slotId = attribute(tag, 'data-ad-slot');
      const layout = advertising.AD_SLOT_LAYOUTS[slotId];
      assert.ok(layout, `${route} ad slot ${slotId} exists in the central placement registry`);
      assert.equal(attribute(tag, 'data-ad-page-type'), layout.pageType, `${slotId} has its configured page type`);
      assert.equal(attribute(tag, 'data-ad-zone'), layout.zone, `${slotId} has its configured placement zone`);
      assert.equal(attribute(tag, 'data-ad-status'), 'active', `${slotId} is active in prerendered HTML`);
      assert.equal(attribute(tag, 'data-ad-enabled'), 'true', `${slotId} is enabled in prerendered HTML`);
      assert.equal(attribute(tag, 'data-ad-network-requests'), 'true', `${slotId} may request its Adsterra banner`);
      assert.equal(attribute(tag, 'data-ad-provider'), 'adsterra', `${slotId} names Adsterra as its provider`);
      assert.equal(attribute(tag, 'data-ad-label'), 'Advertisement', `${slotId} carries the required ad label`);
      assert.ok(html.includes(`<span class="ad-slot__label" id="ad-slot-label-${slotId}">Advertisement</span>`), `${slotId} contains the visible Advertisement label that names the ad frame`);
      slotCount += 1;
    }

    for (const pattern of blockedAdNetworkPatterns) {
      assert.ok(!pattern.test(html), `${route} contains no AdSense/DoubleClick endpoint or publisher ID (${pattern})`);
    }
    for (const pattern of blockedStaticAnalyticsPatterns) {
      assert.ok(!pattern.test(html), `${route} contains no static unsolicited analytics tag (${pattern})`);
    }
    for (const pattern of blockedAdsterraDocumentPatterns) {
      assert.ok(!pattern.test(html), `${route} never writes Adsterra markup into the host document (${pattern})`);
    }

    // Only same-origin scripts plus the Adsterra delivery host (which is confined
    // to the iframe srcdoc) may appear; no top-level ad script is injected.
    const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/giu)].map((match) => match[1]);
    for (const source of scriptSources) {
      const url = new URL(source, 'https://nocharge.net');
      assert.equal(url.origin, 'https://nocharge.net', `${route} loads only same-origin top-level scripts`);
    }

    // Every rendered ad frame must carry the exact sandbox and never grant
    // top-level navigation. Prerendered HTML contains no ad iframe because the
    // measured frame mounts after hydration; any iframe that does appear is
    // verified here so an injected remote frame fails this suite.
    const iframeTags = [...html.matchAll(/<iframe\b[^>]*>/giu)].map((match) => match[0]);
    for (const iframeTag of iframeTags) {
      assert.ok(attribute(iframeTag, 'sandbox'), `${route} ad frames must declare a sandbox attribute`);
      assert.ok(!/allow-top-navigation/iu.test(attribute(iframeTag, 'sandbox') ?? ''), `${route} ad frames must never allow top-level navigation`);
    }
    assert.equal(matchesIn(html, /<iframe\b[^>]*\bsrc=/giu), 0, `${route} has no remote src iframe before hydration`);
  }

  const sellerRecord = 'google.com, pub-1566091161594729, DIRECT, f08c47fec0942fa0\n';
  const sourceAdsTxt = await readFile(path.join(root, 'public', 'ads.txt'), 'utf8');
  const sourceAppAdsTxt = await readFile(path.join(root, 'public', 'app-ads.txt'), 'utf8');
  const adsTxt = await readFile(path.join(dist, 'ads.txt'), 'utf8');
  const appAdsTxt = await readFile(path.join(dist, 'app-ads.txt'), 'utf8');
  assert.equal(sourceAdsTxt, sellerRecord, 'public/ads.txt contains exactly the live root seller record');
  assert.equal(sourceAppAdsTxt, sellerRecord, 'public/app-ads.txt contains exactly the live root seller record');
  assert.equal(adsTxt, sellerRecord, 'dist/ads.txt contains exactly the live root seller record');
  assert.equal(appAdsTxt, sellerRecord, 'dist/app-ads.txt contains exactly the live root seller record');
  assert.equal(adsTxt, appAdsTxt, 'both emitted seller files match the live root responses byte-for-byte');
  const envExample = await readFile(path.join(root, '.env.example'), 'utf8');
  for (const variable of ['VITE_ADSENSE_CLIENT_ID=', 'VITE_ADS_ENABLED=false', 'VITE_H5_ADS_ENABLED=false']) {
    assert.ok(envExample.includes(variable), `.env.example documents safe default ${variable}`);
  }

  const bundleFiles = (await collectFiles(path.join(dist, 'assets'))).filter((file) => /\.js$/u.test(file));
  assert.ok(bundleFiles.length > 0, 'production build has JavaScript bundles to inspect for dormant vendor code');
  let combinedBundle = '';
  for (const bundleFile of bundleFiles) {
    const bundle = await readFile(bundleFile, 'utf8');
    combinedBundle += `\n${bundle}`;
    for (const pattern of blockedAdNetworkPatterns) {
      assert.ok(!pattern.test(bundle), `${path.relative(dist, bundleFile)} contains no AdSense/DoubleClick endpoint or publisher ID (${pattern})`);
    }
    // Denial copy such as "no popunders, social bars, or auto-interstitials" is
    // allowed; what must never ship is an actual offer-type loader.
    for (const pattern of blockedIntrusiveAdPatterns) {
      assert.ok(!pattern.test(bundle), `${path.relative(dist, bundleFile)} contains no live popunder, social-bar, or interstitial unit (${pattern})`);
    }
  }
  assert.ok(combinedBundle.includes('G-GYQ8TEM6DS') && combinedBundle.includes('nocharge:consent'), 'production bundles carry consent-gated GA4 decoupled from the Adsterra display provider');
  assert.ok(combinedBundle.includes('allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'), 'production bundles pin the reviewed ad-frame sandbox');
  // Only the shared sandbox token constant may name a top-navigation token; the
  // legal copy also explains that it is denied. No sandbox value may include it.
  const grantedSandboxValues = [...combinedBundle.matchAll(/allow-top-navigation(?:-by-user-activation)?/gu)]
    .filter((match) => combinedBundle.slice(Math.max(0, match.index - 80), match.index).includes('allow-scripts'));
  assert.deepEqual(grantedSandboxValues, [], 'no ad sandbox value in any bundle grants top-level navigation');
  for (const key of ['a199226578c2c0b962341e6036074857', 'bbf27229842bc99d26b859e45478df34', '40e152263863504f784358cd6dba0c2b', '05341facdbdd1fd01334371a4430eb5b']) {
    assert.ok(combinedBundle.includes(key), `production bundles carry the approved Adsterra unit key ${key}`);
  }
  assert.ok(combinedBundle.includes('https://bauval.org') && combinedBundle.includes('/22/'), 'production bundles derive delivery URLs only from the approved Adsterra host');

  // ---- Gameplay banner isolation -----------------------------------------
  // The below-stage banner is an arcade-detail surface and nothing else. Every
  // excluded surface is asserted by the route loop above through
  // `expectedSlotIds()`; these checks pin the *positive* case and the
  // structural rules that keep the banner out of the fullscreen stage.
  const gameplaySlotsOnArcade = [];
  for (const [route, html] of routeHtml) {
    const isArcadeDetail = /^\/arcade\/[^/]+\/$/u.test(route) && !['/arcade/daily/', '/arcade/trophies/', '/arcade/sync/'].includes(route) && route !== '/arcade/categories/' && !route.startsWith('/arcade/categories/');
    const hasGameplaySlot = html.includes('data-ad-slot="arcade-gameplay-leaderboard"');
    if (hasGameplaySlot) gameplaySlotsOnArcade.push(route);
    assert.equal(hasGameplaySlot, isArcadeDetail, `${route} ${isArcadeDetail ? 'carries' : 'never carries'} the gameplay banner`);
  }
  assert.ok(gameplaySlotsOnArcade.length >= 25, 'every published arcade detail route renders the gameplay banner');
  for (const excluded of ['/experiences/barn-road-chronicles/', '/experiences/coosjoint/', '/experiences/profivue/',
    '/experiences/rideside/', '/experiences/twosecondwitness/', '/experiences/']) {
    const html = routeHtml.get(excluded);
    assert.ok(html, `${excluded} is prerendered`);
    assert.ok(!html.includes('arcade-gameplay-leaderboard'), `${excluded} never renders the gameplay banner`);
  }

  // The banner must be a sibling *after* the fullscreen stage, never inside it.
  for (const route of gameplaySlotsOnArcade) {
    const html = routeHtml.get(route);
    const stageStart = html.indexOf('data-game-stage=');
    const slotAt = html.indexOf('data-ad-slot="arcade-gameplay-leaderboard"');
    assert.ok(stageStart > -1, `${route} renders the arcade stage wrapper`);
    assert.ok(slotAt > stageStart, `${route} places the gameplay banner after the stage opens`);
    // The stage element closes before the ad slot: no ad markup is nested in it.
    const betweenStageAndSlot = html.slice(stageStart, slotAt);
    const stageCloseAt = betweenStageAndSlot.indexOf('</div></div>');
    assert.ok(stageCloseAt > -1 && !betweenStageAndSlot.slice(stageCloseAt).includes('data-ad-slot='),
      `${route} keeps the gameplay banner outside the fullscreen stage subtree`);
  }

  // Print and fullscreen styling must exist and keep ads out of both.
  const appCss = [...(await readdir(path.join(dist, 'assets'))).filter((file) => /^index-.*\.css$/u.test(file))];
  assert.ok(appCss.length === 1, 'the build emits exactly one host stylesheet');
  const hostCss = await readFile(path.join(dist, 'assets', appCss[0]), 'utf8');
  assert.ok(hostCss.includes('@media print'), 'the host stylesheet ships a print block');
  assert.ok(/@media print\{[^}]*\.ad-slot/iu.test(hostCss.replaceAll('\n', '')) || /@media print[\s\S]{0,200}\.ad-slot/iu.test(hostCss),
    'print styles hide ad slots');
  assert.ok(hostCss.includes('min-height:0!important;height:0!important;margin:0!important;padding:0!important;border:0!important'),
    'compiled print styles collapse ad minimum height, margins, padding, and borders to prevent blank page gaps');
  const editorialCss = await readFile(path.join(root, 'src', 'editorial.css'), 'utf8');
  assert.ok(editorialCss.includes('.ad-slot, [data-ad-slot] { min-height: 0 !important; height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; }'),
    'editorial printable/guide print rules zero out every ad reservation');
  assert.ok(hostCss.includes('.ad-slot--arcade-gameplay-leaderboard'), 'the gameplay slot has dedicated buffer styling');
  assert.ok(/margin-block:\s*24px/u.test(hostCss.replaceAll('\n', '')), 'the gameplay banner keeps at least a 24px non-ad tap buffer');
  assert.ok(!/position:\s*(?:fixed|sticky)/u.test(hostCss.slice(hostCss.indexOf('.ad-slot--arcade-gameplay-leaderboard'), hostCss.indexOf('.ad-slot--arcade-gameplay-leaderboard') + 200)),
    'the gameplay banner is never fixed or sticky');
  assert.ok(hostCss.includes(':fullscreen') || hostCss.includes(':-webkit-full-screen'), 'the stage ships native fullscreen styling');
  assert.ok(/data-game-fullscreen=("?fallback"?)\]/u.test(hostCss), 'the stage ships a viewport-fill fullscreen fallback');

  const notFound = routeHtml.get('/__404__/');
  assert.ok(notFound && !notFound.includes('data-ad-slot='), 'the 404 page has no ad slot');
  for (const excludedRoute of ['/search/', '/shop/', '/about/', '/contact/', '/advertising/', '/privacy/', '/terms/']) {
    const html = routeHtml.get(excludedRoute);
    assert.ok(html && !html.includes('data-ad-slot='), `${excludedRoute} is an excluded ad surface`);
  }

  // The static HTML template carries no CSP meta tag. The production policy is a
  // Cloudflare response header (see SECURITY.md); a meta tag would break the
  // consent-gated GA4 loader and could iframe-block YouTube in some browsers.
  const indexTemplate = await readFile(path.join(dist, 'index.html'), 'utf8');
  assert.ok(!/<meta[^>]*http-equiv=["']Content-Security-Policy["']/iu.test(indexTemplate), 'index.html ships no CSP meta tag; the edge header owns the policy');

  // The legal pages must disclose the Adsterra banners and their sandbox.
  const privacyHtml = routeHtml.get('/privacy/');
  const termsHtml = routeHtml.get('/terms/');
  assert.ok(privacyHtml?.includes('Adsterra') && privacyHtml.includes('sandboxed frame'), 'Privacy discloses Adsterra display banners in sandboxed frames');
  assert.ok(privacyHtml?.includes('allow-top-navigation'), 'Privacy explains that top-level navigation is denied to ad frames');
  assert.ok(privacyHtml?.includes('no-referrer-when-downgrade'), 'Privacy documents the ad frame referrer policy');
  assert.ok(privacyHtml?.includes('cookies') && privacyHtml.includes('browser’s settings'), 'Privacy explains cookie management in browser settings');
  assert.ok(privacyHtml?.includes('G-GYQ8TEM6DS') && privacyHtml.includes('nocharge:consent') && privacyHtml.includes('180 days') && privacyHtml.includes('Analytics Settings'),
    'Privacy preserves the GA4, consent, 180-day window, and footer Analytics Settings disclosures');
  assert.ok(!/display advertising (?:remains|is) completely inactive/iu.test(privacyHtml ?? ''), 'Privacy no longer claims display advertising is inactive');
  assert.ok(termsHtml?.includes('Adsterra') && termsHtml.includes('sandboxed frame'), 'Terms states that banners are served by a third-party network inside sandboxed frames');
  assert.ok(termsHtml?.includes('third party’s own terms'), 'Terms states that external ad destinations are governed by third-party terms');
  assert.ok(termsHtml?.includes('click-fraud') && termsHtml.includes('bot traffic') && termsHtml.includes('iframe sandbox protections'),
    'Terms prohibits click-fraud, bot traffic, and sandbox bypass');
  assert.ok(termsHtml?.includes('provided for general use') && termsHtml.includes('no purchase is required'), 'Terms keeps the existing free-to-play / as-is game and tool terms');

  const arcadeDetail = routeHtml.get('/arcade/pattern-pairs/');
  assert.ok(arcadeDetail, 'representative Arcade detail route is prerendered');
  assert.ok(arcadeDetail.includes('data-h5-runtime-contract="nocharge-arcade-v1"'), 'Arcade detail exposes the typed lifecycle contract');
  assert.ok(arcadeDetail.includes('data-h5-breakpoint-hooks="game-over"'), 'Pattern Pairs exposes only its natural terminal boundary');
  assert.ok(arcadeDetail.includes('data-h5-adapter-status="inactive"'), 'Arcade detail H5 adapter remains explicitly inactive');
  assert.ok(arcadeDetail.indexOf('class="interactive-viewport"') < arcadeDetail.indexOf('data-ad-slot="arcade-detail-companion"'), 'Arcade companion slot follows the entire game surface');
  assert.ok(arcadeDetail.indexOf('class="detail-instructions"') < arcadeDetail.indexOf('data-ad-slot="arcade-detail-companion"'), 'Arcade slot never precedes the game instructions or Play controls');
  const simonDetail = routeHtml.get('/arcade/simon/');
  assert.ok(simonDetail, 'the published Simon reference pilot is prerendered');
  assert.ok(simonDetail.includes('data-h5-breakpoint-hooks="round-end game-over"'), 'Simon exposes only completed-round and terminal-game callbacks');
  assert.ok(simonDetail.includes('data-h5-adapter-status="inactive"'), 'Simon remains connected only to the dormant H5 adapter');
  assert.ok(simonDetail.indexOf('class="interactive-viewport"') < simonDetail.indexOf('data-ad-slot="arcade-detail-companion"'), 'Simon companion slot follows its complete playable surface');
  for (const heading of ['How to Play', 'Controls', 'Rules &amp; Scoring', 'Tips', 'Related Guides &amp; Tools']) {
    assert.ok(simonDetail.includes(heading), `Simon ${heading} section is prerendered`);
  }
  const toolPages = site.publishedContentPages.filter((page) => /^\/tools\/[^/]+\/$/u.test(page.path));
  assert.equal(toolPages.length, site.toolEmbedPages.length, 'every published tool has a canonical page and embed');
  for (const toolPage of toolPages) {
    const slug = toolPage.path.split('/')[2];
    const embedPath = `${toolPage.path}embed/`;
    const embedHtml = routeHtml.get(embedPath);
    const normalHtml = routeHtml.get(toolPage.path);
    assert.ok(embedHtml && normalHtml, `${toolPage.path} and its dedicated embed document are prerendered`);
    assert.ok(normalHtml.includes('data-tool-embed-instructions') && normalHtml.includes('Copy iframe code'), `${toolPage.path} exposes copyable iframe instructions`);
    assert.ok(normalHtml.includes(`https://nocharge.net/tools/${slug}/embed/`), `${toolPage.path} snippet points to its dedicated embed path`);
    assert.ok(normalHtml.includes('data-ad-slot="tools-detail-post-documentation"'), `${toolPage.path} keeps its normal-page documentation ad slot`);
    assert.ok(embedHtml.includes('data-tool-embed-view') && embedHtml.includes(`data-tool-slug="${slug}"`), `${embedPath} identifies the requested embedded tool`);
    assert.ok(embedHtml.includes(`href="https://nocharge.net/tools/${slug}/"`) && embedHtml.includes('Powered by NoCharge'), `${embedPath} has the canonical attribution link`);
    assert.equal(matchesIn(embedHtml, /data-ad-slot=/giu), 0, `${embedPath} renders no AdSlot`);
    assert.equal(matchesIn(embedHtml, /bauval\.org|adsterra/giu), 0, `${embedPath} renders no Adsterra markup`);
    assert.equal(matchesIn(embedHtml, /<iframe\b/giu), 0, `${embedPath} has no iframe or nested advertisement`);
    assert.ok(!embedHtml.includes('site-header') && !embedHtml.includes('site-footer') && !embedHtml.includes('tool-documentation'), `${embedPath} omits site chrome and documentation`);
  }

  const toolsHub = routeHtml.get('/tools/');
  assert.ok(toolsHub?.includes('data-ad-slot="tools-hub-top"'), 'Tools hub uses one reserved directory-top slot');
  assert.equal(matchesIn(toolsHub, /data-ad-slot=/giu), 1, 'Tools hub keeps one display slot after moving the former footer placement');
  assert.equal(matchesIn(toolsHub, /class="tool-category-group"/giu), 0, 'Tools hub no longer prerenders duplicate static category lists');
  const toolsIntroAt = toolsHub.indexOf('class="page-intro');
  const toolsAdAt = toolsHub.indexOf('data-ad-slot="tools-hub-top"');
  const toolsDirectoryAt = toolsHub.indexOf('class="catalog-directory"');
  const toolsEmbedAt = toolsHub.indexOf('data-tool-embed-showcase');
  const toolsFaqAt = toolsHub.indexOf('data-tool-hub-faq');
  assert.ok(toolsIntroAt < toolsAdAt && toolsAdAt < toolsDirectoryAt && toolsDirectoryAt < toolsEmbedAt && toolsDirectoryAt < toolsFaqAt,
    'Tools hub places its reserved upper slot before the interactive directory and embed help after it');

  const toolDetail = routeHtml.get('/tools/word-counter/');
  assert.ok(toolDetail, 'representative Tool detail route is prerendered');
  assert.ok(toolDetail.indexOf('class="tool-documentation"') < toolDetail.indexOf('data-ad-slot="tools-detail-post-documentation"'), 'Tool slot follows documentation and FAQs');
  const guideDetail = routeHtml.get('/guides/a-local-first-workflow-for-browser-tools/');
  assert.ok(guideDetail, 'representative Guide detail route is prerendered');
  assert.ok(guideDetail.indexOf('class="guide-article-body"') < guideDetail.indexOf('data-ad-slot="guides-detail-mid-editorial"'), 'Guide slot is inside the editorial body at a section boundary');
  const guideRoutes = site.publishedContentPages.filter((page) => /^\/guides\/[^/]+\/$/u.test(page.path));
  for (const guide of guideRoutes) {
    const html = routeHtml.get(guide.path);
    assert.ok(html?.includes('data-ad-slot="guides-detail-mid-editorial"'), `${guide.path} keeps the standard mid-editorial placement`);
    const bodyStart = html.indexOf('class="guide-article-body"');
    const slotAt = html.indexOf('data-ad-slot="guides-detail-mid-editorial"');
    assert.ok(bodyStart >= 0 && slotAt > bodyStart, `${guide.path} places its ad inside the editorial body`);
  }
  const printableHub = routeHtml.get('/printables/');
  assert.ok(printableHub?.includes('data-ad-slot="printables-hub-footer"'), 'Printables hub has a responsive directory-footer slot');
  const printableCategories = site.printableCategoryPages;
  assert.ok(printableCategories.length > 0, 'printable category routes are derived from the published registry');
  for (const category of printableCategories) {
    assert.ok(routeHtml.get(category.path)?.includes('data-ad-slot="printables-category-footer"'), `${category.path} has a responsive category-footer slot`);
  }
  const printableDetails = site.publishedContentPages.filter((page) => /^\/printables\/[^/]+\/$/u.test(page.path));
  assert.ok(printableDetails.length > 10, 'the expanded printable set is present in the published route list');
  for (const printable of printableDetails) {
    const html = routeHtml.get(printable.path);
    const headerAt = html.indexOf('data-ad-slot="printables-detail-header"');
    const sheetAt = html.indexOf('data-printable-sheet=');
    const sheetFooterAt = html.indexOf('class="printable-sheet__footer"');
    const sheetEndAt = html.indexOf('</section>', sheetFooterAt);
    const lowerAt = html.indexOf('data-ad-slot="printables-detail-below-sheet"');
    const relatedAt = html.indexOf('class="printable-page__after"');
    assert.ok(headerAt > html.indexOf('class="printable-page__intro"') && headerAt < html.indexOf('class="printable-page-tools"'), `${printable.path} has a header placement outside the sheet`);
    assert.ok(sheetAt < sheetFooterAt && sheetFooterAt < sheetEndAt && sheetEndAt < lowerAt && lowerAt < relatedAt,
      `${printable.path} places its second ad below the sheet and above related content`);
  }

  console.log(`Ad placement static checks passed (${slotCount} active Adsterra slots across ${site.prerenderPages.length} prerender routes; ${Object.keys(advertising.ADSTERRA_UNITS).length} approved units; sandboxed frames without top-level navigation; zero AdSense/DoubleClick references; GA4 decoupled and consent-gated; H5 no-op lifecycle verified).`);
} finally {
  await vite.close();
}

function matchesIn(value, pattern) {
  return [...value.matchAll(pattern)].length;
}
