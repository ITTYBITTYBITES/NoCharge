import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { boundedRoute } from './route-timeout.mjs';
import { isSpeculativePrefetchAbort } from './network-noise.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const modes = ['light', 'dark'];
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 1000 },
  { name: 'mobile-390', width: 390, height: 844 },
];
const products = [
  { id: 'ittybittybites-product-coosjoint', slug: 'coosjoint', name: "Coo's Joint: Coffee Idle", category: 'Games & Interactive Releases', canonicalPath: '/experiences/coosjoint/', retiredSubdomains: ['coosjoint.nocharge.net', 'coos.nocharge.net'], platform: 'Android · itch.io prototype', action: 'Explore café release' },
  { id: 'ittybittybites-product-twosecondwitness', slug: 'twosecondwitness', name: 'The 2-Second Witness', category: 'Games & Interactive Releases', canonicalPath: '/experiences/twosecondwitness/', retiredSubdomains: ['twosecondwitness.nocharge.net', 'witness.nocharge.net'], platform: 'Android · itch.io project', action: 'See reflex modes' },
  { id: 'ittybittybites-product-profivue', slug: 'profivue', name: 'ProfiVue', category: 'Practical Utilities', canonicalPath: '/experiences/profivue/', retiredSubdomains: ['profivue.nocharge.net'], platform: 'Android · reseller utility', action: 'Review reseller metrics' },
  { id: 'ittybittybites-product-rideside', slug: 'rideside', name: 'RideSide', category: 'Practical Utilities', canonicalPath: '/experiences/rideside/', retiredSubdomains: ['rideside.nocharge.net'], platform: 'Android · boat & PWC logbook', action: 'Explore riding checklists' },
];
const staticExperienceSlugs = ['profivue', 'rideside'];
const showcaseExperienceSlugs = ['coosjoint', 'twosecondwitness'];
const interactiveExperienceSlugs = ['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary'];
const experienceSlugs = [...showcaseExperienceSlugs, ...interactiveExperienceSlugs, ...staticExperienceSlugs];
const experiencesHtml = await readFile(path.join(dist, 'experiences', 'index.html'), 'utf8');
const calendarMatch = experiencesHtml.match(/<script id="nocharge-holiday-calendar" type="application\/json">([^<]+)<\/script>/u);
assert.ok(calendarMatch, 'production shell embeds the seasonal event registry');
const events = JSON.parse(calendarMatch[1]);
assert.equal(events.length, 17, 'all seventeen seasonal palettes are registered');
const eventIds = events.map(({ id }) => id);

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
const adsterraRequests = [];
const failedRequests = [];
const expectedTrailerAborts = [];
const pageErrors = [];
const consoleErrors = [];
let routeChecks = 0;
let productLinkChecks = 0;
let viewportChecks = 0;
let experiencePaletteChecks = 0;
let brcDirectoryChecks = 0;
let brcDirectoryContrastChecks = 0;
let miniSitePaletteChecks = 0;
let miniSiteContrastChecks = 0;
let miniSiteImageChecks = 0;
let staticShowcaseChecks = 0;
let staticShowcaseContrastChecks = 0;
let brcInteractiveChecks = 0;
let trailerClickChecks = 0;

function routeUrl(route, event = 'halloween') {
  const url = new URL(route, origin);
  url.searchParams.set('previewEvent', event);
  return url.href;
}

async function waitForTheme(page, mode, event) {
  await page.waitForFunction(({ expectedTheme, expectedEvent }) => {
    const rootElement = document.documentElement;
    return rootElement.dataset.theme === expectedTheme
      && rootElement.dataset.event === expectedEvent
      && document.querySelector('select[aria-label="Seasonal theme preference"]')?.value === 'auto';
  }, { expectedTheme: mode, expectedEvent: event });
}

async function expectNoOverflow(page, label, width) {
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    client: document.documentElement.clientWidth,
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert.equal(state.width, width, `${label} uses the expected viewport`);
  assert.ok(state.html <= state.client + 1 && state.body <= state.client + 1, `${label} has no horizontal overflow (${JSON.stringify(state)})`);
  viewportChecks += 1;
}

async function inspectBarnRoadDirectory(page, mode, viewport, event) {
  const card = page.locator('.catalog-grid .catalog-card').filter({ has: page.locator('a[href="/experiences/barn-road-chronicles/"]') });
  assert.equal(await card.count(), 1, `Barn Road Chronicles has one local directory card (${mode}/${viewport.name}/${event})`);
  const result = await card.evaluate((element) => {
    const textContrast = [...element.querySelectorAll('.catalog-card__meta span, h3, p, .catalog-card__tags a')].flatMap((item) => {
      const text = (item.innerText ?? item.textContent ?? '').trim();
      if (!text || !item.getClientRects().length) return [];
      let background = '';
      let ancestor = item;
      while (ancestor && !background) {
        const candidate = getComputedStyle(ancestor).backgroundColor;
        const channels = candidate.match(/[\d.]+/gu)?.map(Number) ?? [];
        const alpha = channels.length > 3 ? channels[3] : 1;
        if (channels.length >= 3 && alpha >= 0.99) background = candidate;
        ancestor = ancestor.parentElement;
      }
      if (!background) background = getComputedStyle(document.body).backgroundColor;
      return [{ text: text.replace(/\s+/gu, ' ').slice(0, 72), foreground: getComputedStyle(item).color, background }];
    });
    return {
      category: element.getAttribute('data-category'),
      href: element.querySelector('a.catalog-card__title-link')?.getAttribute('href'),
      links: [...element.querySelectorAll('a[href]')].map((link) => link.getAttribute('href')),
      title: element.querySelector('h3')?.innerText ?? '',
      hasImages: Boolean(element.querySelector('img, svg, [data-asset-id]')),
      textContrast,
      theme: document.documentElement.dataset.theme,
      event: document.documentElement.dataset.event,
    };
  });
  assert.equal(result.category, 'Games & Interactive Releases', `Barn Road Chronicles is categorized with games and interactive releases (${mode}/${event})`);
  assert.equal(result.href, '/experiences/barn-road-chronicles/', `the directory card points only to the local BRC route (${mode}/${event})`);
  assert.ok(result.links.every(href => href === '/experiences/barn-road-chronicles/' || href.startsWith('/experiences/?tag=')), `the BRC card contains only its local route and local filter links (${mode}/${event})`);
  assert.ok(result.title.includes('Barn Road Chronicles: Act 1'), `the BRC title remains readable in the directory (${mode}/${event})`);
  assert.equal(result.hasImages, false, `the Experience card has no unregistered or remote artwork (${mode}/${event})`);
  assert.equal(result.theme, mode, `the BRC directory card is checked in ${mode} theme`);
  assert.equal(result.event, event, `the BRC directory card is checked in the ${event} palette`);
  assert.ok(result.textContrast.length >= 5, `the BRC directory card contributes text to the contrast audit (${mode}/${event})`);
  for (const item of result.textContrast) {
    const ratio = contrastRatio(item.foreground, item.background);
    assert.ok(ratio >= 4.5, `BRC directory text “${item.text}” clears 4.5:1 in ${mode}/${event} (${ratio.toFixed(2)}:1)`);
    brcDirectoryContrastChecks += 1;
  }
  brcDirectoryChecks += 1;
}

function contrastRatio(foreground, background) {
  const luminance = (color) => {
    const values = color.match(/[\d.]+/gu)?.slice(0, 3).map(Number);
    assert.ok(values?.length === 3, `browser computed an RGB color for contrast: ${color}`);
    const channels = values.map((value) => {
      const normalized = value / 255;
      return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [high, low] = [luminance(foreground), luminance(background)].sort((left, right) => right - left);
  return (high + 0.05) / (low + 0.05);
}

async function inspectStaticMiniSite(page, slug, mode, viewport, event) {
  const expectedIds = slug === 'profivue' ? ['NC-PV-01', 'NC-PV-02', 'NC-PV-03'] : ['NC-RS-01', 'NC-RS-02'];
  const article = page.locator(`article[data-static-experience-route="${slug}"]`);
  await article.waitFor({ state: 'visible' });
  assert.equal(await article.getAttribute('data-experience-theme'), slug, `${slug} applies its dedicated per-app theme (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.locator(`[data-app-microsite-footer="${slug}"]`).count(), 1, `${slug} renders its standalone micro-site footer (${mode}/${viewport.name}/${event})`);
  const shell = article.locator(`[data-experience-mini-site="${slug}"][data-editorial-experience="true"]`);
  assert.equal(await shell.count(), 1, `${slug} has one static editorial mini-site (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.locator('.interactive-viewport, [data-demo], .detail-instructions, .experience-documentation').count(), 0,
    `${slug} contains no interactive or preview scaffolding (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.locator('[data-ad-slot]').count(), 0, `${slug} has no post-demo ad slot (${mode}/${viewport.name}/${event})`);
  assert.equal(await page.locator('a[href="/shop/"]').count(), 0, `${slug} route has no Shop link in shared navigation or content (${mode}/${viewport.name}/${event})`);

  const links = await article.locator('a[href]').evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
  assert.ok(links.every((href) => href?.startsWith('/') || href?.startsWith('#')), `${slug} links only to internal NoCharge resources`);
  assert.equal(await article.locator('a[href^="https://"]').count(), 0, `${slug} has no redundant external product destination`);
  assert.equal(await article.locator('a[href*="play.google.com"], a[href*="apps.apple.com"], a[href^="/shop/"]').count(), 0,
    `${slug} contains no store, app-store, or Shop destinations`);
  assert.doesNotMatch(await page.locator('body').innerText(), /Google Play|App Store|\bdownload\b|NoCharge Shop/iu,
    `${slug} contains no store/download callout in visible page copy`);

  const images = article.locator('.experience-mini-site__figure img');
  assert.equal(await images.count(), expectedIds.length, `${slug} renders the expected number of locally registered listing images`);
  for (let index = 0; index < expectedIds.length; index += 1) {
    const figure = article.locator('.experience-mini-site__figure').nth(index);
    const image = images.nth(index);
    assert.equal(await figure.getAttribute('data-asset-id'), expectedIds[index], `${slug} image uses source manifest ID ${expectedIds[index]}`);
    assert.equal(await figure.getAttribute('data-runtime-asset-id'), `${expectedIds[index]}-OPT`, `${slug} image records its optimized runtime ID`);
    assert.equal(await image.getAttribute('loading'), 'lazy', `${expectedIds[index]} is lazy-loaded`);
    assert.equal(await image.getAttribute('decoding'), 'async', `${expectedIds[index]} decodes asynchronously`);
    const alt = await image.getAttribute('alt');
    assert.ok(alt && alt.length >= 50, `${expectedIds[index]} has useful descriptive alternative text`);
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction((element) => element instanceof HTMLImageElement && element.complete && element.naturalWidth === 768 && element.naturalHeight === 1376, await image.elementHandle());
    const imageState = await image.evaluate((element) => ({ src: element.currentSrc, width: element.naturalWidth, height: element.naturalHeight }));
    const resolvedImage = new URL(imageState.src);
    assert.equal(resolvedImage.origin, origin, `${expectedIds[index]} is fetched from the same-origin Vite asset bundle`);
    assert.equal(imageState.width, 768, `${expectedIds[index]} keeps the listing image source width`);
    assert.equal(imageState.height, 1376, `${expectedIds[index]} keeps the listing image source height`);
    miniSiteImageChecks += 1;
  }

  const audit = await shell.evaluate((root) => {
    const candidates = [...root.querySelectorAll('h2, h3, p, li, dt, dd, figcaption, a, button, .eyebrow')];
    const textContrast = candidates.flatMap((element) => {
      const text = (element.innerText ?? element.textContent ?? '').trim();
      if (!text || !element.getClientRects().length) return [];
      let background = '';
      let ancestor = element;
      while (ancestor && !background) {
        const candidate = getComputedStyle(ancestor).backgroundColor;
        const channels = candidate.match(/[\d.]+/gu)?.map(Number) ?? [];
        const alpha = channels.length > 3 ? channels[3] : 1;
        if (channels.length >= 3 && alpha >= .99) background = candidate;
        ancestor = ancestor.parentElement;
      }
      if (!background) background = getComputedStyle(document.body).backgroundColor;
      return [{ text: text.replace(/\s+/gu, ' ').slice(0, 100), foreground: getComputedStyle(element).color, background }];
    });
    return {
      textContrast,
      hasLiveEngine: Boolean(root.querySelector('.interactive-viewport, [data-demo]')),
      event: document.documentElement.dataset.event,
      theme: document.documentElement.dataset.theme,
      staticFaqCount: root.querySelectorAll('.experience-mini-site__faq-item').length,
    };
  });
  assert.equal(audit.theme, mode, `${slug} contrast audit uses ${mode} theme`);
  assert.equal(audit.event, event, `${slug} contrast audit uses the ${event} seasonal palette`);
  assert.equal(audit.hasLiveEngine, false, `${slug} static article has no loaded interactive engine`);
  assert.ok(audit.staticFaqCount >= 5, `${slug} exposes its FAQ answers visibly in the static page`);
  assert.ok(audit.textContrast.length >= 35, `${slug} contributes substantive visible text to the contrast audit`);
  for (const item of audit.textContrast) {
    const ratio = contrastRatio(item.foreground, item.background);
    assert.ok(ratio >= 4.5, `${slug} text “${item.text}” clears 4.5:1 in ${mode}/${event} (${ratio.toFixed(2)}:1)`);
    miniSiteContrastChecks += 1;
  }
  miniSitePaletteChecks += 1;
}


async function inspectStaticShowcase(page, slug, mode, viewport, event) {
  const article = page.locator(`article[data-static-experience-route="${slug}"]`);
  const shell = article.locator(`[data-experience-showcase="${slug}"][data-nocharge-demo="absent"]`);
  assert.equal(await article.count(), 1, `${slug} has a canonical static showcase article (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.getAttribute('data-experience-theme'), slug, `${slug} applies its dedicated per-app theme (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.locator(`[data-app-microsite-footer="${slug}"]`).count(), 1, `${slug} renders its standalone micro-site footer (${mode}/${viewport.name}/${event})`);
  assert.equal(await shell.count(), 1, `${slug} has one showcase shell and explicitly no NoCharge demo`);
  assert.equal(await article.locator('.interactive-viewport, [data-demo], .interactive-module, .detail-instructions, .experience-documentation, [data-ad-slot]').count(), 0,
    `${slug} has no game runtime, interactive preview scaffolding, or ad slot`);
  assert.equal(await page.locator('a[href="/shop/"]').count(), 0, `${slug} app/release page has no Shop navigation or CTA`);
  assert.equal(await article.locator('a[href="https://store.nocharge.net"]').count(), 0, `${slug} has no store destination`);
  assert.equal(await page.locator('iframe').count(), 0, `${slug} does not create a remote iframe before a trailer click`);
  assert.equal(await article.locator('.experience-showcase__faq > div').count() >= 3, true, `${slug} has its static FAQ entries`);
  const externalLinks = await article.locator('a[href^="https://"]').evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
  const playUrl = slug === 'coosjoint'
    ? 'https://play.google.com/store/apps/details?id=com.ittybittybites.cooscafe'
    : 'https://play.google.com/store/apps/details?id=com.ittybittybites.the2secondwitness';
  const itchUrl = slug === 'coosjoint'
    ? 'https://ittybittybites.itch.io/coos-joint-idle-coffee-syndicate'
    : 'https://ittybittybites.itch.io/2-second-witness';
  const expectedExternalLinks = [playUrl, itchUrl,
    ...(slug === 'coosjoint' ? ['https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/'] : [])];
  assert.deepEqual(externalLinks, expectedExternalLinks, `${slug} has only its approved product, release, and social destinations`);
  if (slug === 'coosjoint') {
    const facebookLink = article.locator('[data-facebook-link="coosjoint"]');
    assert.equal(await facebookLink.count(), 1, 'Coo’s Joint publishes one static Facebook profile link');
    assert.equal(await facebookLink.getAttribute('href'), 'https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/', 'Facebook anchor points to the exact requested profile');
    assert.equal(await facebookLink.getAttribute('target'), '_blank', 'Facebook destination opens separately');
    assert.equal(await facebookLink.getAttribute('rel'), 'noopener noreferrer', 'Facebook destination uses safe isolation');
    const facebookLabel = (await facebookLink.innerText()).trim();
    assert.match(facebookLabel, /Coo.s Joint on Facebook/u, 'Facebook destination is visibly labeled');
    assert.ok(facebookLabel.includes('https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/'), 'exact Facebook URL appears in visible, crawlable link text');
    const spellingFaqText = await article.locator('.experience-showcase__faq-section').innerText();
    assert.ok(spellingFaqText.includes('cooze joint') && spellingFaqText.includes('coozejoint'), 'plain-text FAQ includes both spelling variants');
    const schemaText = await page.locator('#structured-data').textContent();
    const schema = JSON.parse(schemaText ?? '{}');
    const schemaNodes = Array.isArray(schema['@graph']) ? schema['@graph'] : [schema];
    const coosApp = schemaNodes.find((node) => node['@type']?.includes?.('SoftwareApplication') || node['@type'] === 'SoftwareApplication');
    assert.ok(["Coo's Joint", "Coo's Joint: Coffee Idle", "Coo's Joint: Idle Coffee Syndicate", 'Cooze Joint', 'Coozejoint']
      .every((name) => coosApp?.alternateName?.includes(name)), 'Coo’s Joint JSON-LD includes the requested alternateName values');
    assert.ok(coosApp?.sameAs?.includes('https://www.facebook.com/p/Coos-Joint-Idle-Coffee-Syndicate-61596369614569/'), 'Coo’s Joint JSON-LD sameAs includes the exact Facebook page URL');
  } else {
    assert.equal(await article.locator('[data-facebook-link]').count(), 0, `${slug} has no unrelated Facebook destination`);
  }
  assert.equal(await article.locator('[data-app-legal-links]').count(), 1, `${slug} has one app-policy link group`);
  assert.equal(await article.locator('[data-app-legal-link="privacy"]').count(), 1, `${slug} has one privacy link`);
  assert.equal(await article.locator('[data-app-legal-link="terms"]').count(), 1, `${slug} has one terms link`);
  const expectedLegalStatus = 'source-provided';
  assert.equal(await article.locator(`[data-app-legal-links][data-legal-source-status="${expectedLegalStatus}"]`).count(), 1, `${slug} policy links carry their correct source status`);
  assert.equal(await article.locator('[data-youtube-trailer]').count(), 1, `${slug} has one approved click-only trailer`);
  const expectedVideo = slug === 'coosjoint' ? 'bNMkbd4iv-g' : 'tOFySpe6yt0';
  assert.equal(await article.locator('[data-youtube-video-id]').getAttribute('data-youtube-video-id'), expectedVideo, `${slug} uses its approved trailer ID`);
  assert.equal(await article.locator(`[data-trailer-play="${slug}"]`).count(), 1, `${slug} offers one explicit Play action`);

  const audit = await shell.evaluate((root) => {
    const candidates = [...root.querySelectorAll('h2, h3, p, li, dt, dd, a, button, .eyebrow, .youtube-trailer__eyebrow, .youtube-trailer__note')];
    const textContrast = candidates.flatMap((element) => {
      const text = (element.innerText ?? element.textContent ?? '').trim();
      if (!text || !element.getClientRects().length) return [];
      let background = '';
      let ancestor = element;
      while (ancestor && !background) {
        const candidate = getComputedStyle(ancestor).backgroundColor;
        const channels = candidate.match(/[\d.]+/gu)?.map(Number) ?? [];
        const alpha = channels.length > 3 ? channels[3] : 1;
        if (channels.length >= 3 && alpha >= .99) background = candidate;
        ancestor = ancestor.parentElement;
      }
      if (!background) background = getComputedStyle(document.body).backgroundColor;
      return [{ text: text.replace(/\s+/gu, ' ').slice(0, 100), foreground: getComputedStyle(element).color, background }];
    });
    return { textContrast, theme: document.documentElement.dataset.theme, event: document.documentElement.dataset.event };
  });
  assert.equal(audit.theme, mode, `${slug} showcase contrast audit uses ${mode} theme`);
  assert.equal(audit.event, event, `${slug} showcase contrast audit uses ${event} palette`);
  assert.ok(audit.textContrast.length >= 12, `${slug} showcase contributes its static copy to contrast checks`);
  for (const item of audit.textContrast) {
    const ratio = contrastRatio(item.foreground, item.background);
    assert.ok(ratio >= 4.5, `${slug} text “${item.text}” clears 4.5:1 in ${mode}/${event} (${ratio.toFixed(2)}:1)`);
    staticShowcaseContrastChecks += 1;
  }
  staticShowcaseChecks += 1;
}

async function inspectLocalBarnRoad(page, mode, viewport, event, exerciseGame = false) {
  const article = page.locator('article[data-experience-page="interactive-demo"]');
  assert.equal(await article.count(), 1, `BRC has one interactive Experience article (${mode}/${viewport.name}/${event})`);
  assert.equal(await article.getAttribute('data-experience-theme'), 'barn-road-chronicles', 'BRC applies its local-game theme');
  assert.equal(await article.getAttribute('data-h5-candidate'), 'true', 'BRC only marks future H5 Games Ads candidacy');
  assert.equal(await article.getAttribute('data-h5-candidate-status'), 'deferred', 'BRC ad candidacy remains deferred');
  assert.equal(await article.locator('[data-app-microsite-footer="barn-road-chronicles"]').count(), 1, 'BRC renders its dedicated footer');
  assert.equal(await article.locator('[data-microsite-footer-link="site-privacy"]').getAttribute('href'), '/privacy/', 'BRC uses general NoCharge Privacy');
  assert.equal(await article.locator('[data-microsite-footer-link="site-terms"]').getAttribute('href'), '/terms/', 'BRC uses general NoCharge Terms');
  assert.equal(await article.locator('[data-app-legal-links], [data-app-legal-link], [data-h5-game-id], [data-h5-ad-slot]').count(), 0,
    'BRC has no Android-specific legal route or H5 ad placement');
  assert.equal(await article.locator('.experience-documentation h2').count() >= 5, true, 'BRC documents its local game and Act I');
  await article.locator('.experience-stage').getByRole('button', { name: 'Play', exact: true }).click();
  await article.locator('.brc-native-root').waitFor({ state: 'visible' });
  assert.equal(await article.locator('iframe:not([data-ad-frame])').count(), 0, 'BRC contains no non-ad iframe');
  assert.equal(await article.locator('.brc-native-root').count(), 1, 'BRC mounts the native game container directly');
  assert.equal(await article.locator('.barn-road-game__frame-shell[data-game-controls-separated="true"]').count(), 1, 'shell controls remain separate from the responsive game container');
  const externalLinks = await article.locator('a[href^="https://"]').evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
  assert.deepEqual(externalLinks, ['https://ittybittybites.itch.io/barn-road-chronicles-act-1/'], 'the only external BRC link is the optional verified itch.io destination');

  const game = article.locator('.brc-native-root');
  await game.locator('#game-viewport').waitFor({ state: 'visible' });
  assert.equal(await game.locator('.scene-view').count(), 10, 'the supplied local game retains all ten scenes (Act 1 + Act 2)');
  assert.equal(await game.locator('#game-viewport').getAttribute('data-view'), 'view-exterior', 'the game opens at Barn Gate');
  assert.equal(await page.locator('html').getAttribute('data-theme'), mode, `the NoCharge ${mode} theme is active on the native game`);
  assert.equal(await article.locator('.arcade-runtime-provider').getAttribute('data-arcade-paused'), 'false', 'focusing the native game does not trigger a false shell-window blur pause');
  assert.equal(await article.locator('.brc-native-root.runtime-paused').count(), 0, 'the focused local game is not covered by a false pause overlay');
  assert.equal(await page.locator('iframe:not([data-ad-frame])').count(), 0, 'no remote trailer or non-ad iframe is mounted');

  if (exerciseGame) {
    await game.scrollIntoViewIfNeeded();
    const nameModal = game.locator('#player-name-modal');
    assert.equal(await nameModal.getAttribute('aria-hidden'), 'false', 'a new local save asks for an optional call sign');
    await game.locator('#player-name-input').fill('Scout');
    await game.locator('#btn-name-confirm').click();
    await page.waitForFunction(() => document.querySelector('.brc-native-root #player-name-modal')?.getAttribute('aria-hidden') === 'true');
    const savedCallSign = await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') ?? '{}').playerName);
    assert.equal(savedCallSign, 'Scout', 'the optional call sign is stored with the browser-local game progress');
    await game.locator('#btn-step-out.ready').click();
    assert.equal(await game.locator('#arrival-overlay').getAttribute('aria-hidden'), 'true', 'the player can step out of the optional arrival sequence');
    await game.locator('button[aria-label="Inspect Mailbox"]').click();
    await game.locator('#inspect-modal[aria-hidden="false"]').waitFor({ state: 'visible' });
    await game.locator('#btn-collect').click();
    const savedInventory = await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') ?? '{}').inventory);
    assert.deepEqual(savedInventory.map(({ id }) => id).sort(), ['magnifying-glass', 'postcard-1958'], 'collecting the mailbox loot persists the game state locally');

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.locator('.arcade-runtime-provider[data-arcade-paused="true"]').waitFor({ state: 'attached' });
    await article.locator('.brc-native-root.runtime-paused').waitFor({ state: 'visible' });
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));
    });
    await page.locator('.arcade-runtime-provider[data-arcade-paused="false"]').waitFor({ state: 'attached' });
    await article.locator('.brc-native-root:not(.runtime-paused)').waitFor({ state: 'visible' });

      assert.equal(await article.locator('[data-arcade-trophies="excluded"]').count(), 1, 'BRC explicitly excludes its local rewards from Arcade trophies');
    const arcadeProgressKeys = await page.evaluate(() => Object.keys(localStorage).filter(key => /arcade-progress|arcade-daily/.test(key)));
    assert.deepEqual(arcadeProgressKeys, [], 'playing an Experience neither creates nor updates Arcade trophies, XP or daily completion');
    const rewardCard = article.locator('.barn-road-game__reward');
    assert.equal((await rewardCard.locator('.barn-road-game__reward-label').innerText()).trim(), 'Need a Field Clue?', 'BRC presents polished player-facing clue copy');
    assert.ok((await rewardCard.locator('.barn-road-game__reward-copy').innerText()).includes('every scene is 100% solvable on your own'), 'production clue copy confirms every scene is solvable without ads');
    assert.equal(await rewardCard.locator('button').count(), 0, 'the inactive production adapter exposes no ad button before H5 Ads approval');
    assert.ok(!(await game.locator('#pickup-toast').innerText()).includes('FIELD CLUE'), 'no field clue appears without a completed rewarded view');
  }
  brcInteractiveChecks += 1;
}

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}), args: ['--no-sandbox'] });
  for (const viewport of viewports) {
    for (const mode of modes) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: mode,
        reducedMotion: 'reduce',
        timezoneId: 'America/New_York',
        // Phase 1 i18n: assert the English chrome and seasonal control.
        locale: 'en-US',
      });
      // Stub Adsterra so the sandboxed site-wide banners never make a live call.
      await stubAdsterraNetwork(context);
      await context.addInitScript((theme) => {
        try {
          localStorage.setItem('nocharge-theme', theme);
          localStorage.setItem('nocharge-locale', 'en');
          localStorage.setItem('nocharge-seasonal-mode', 'auto');
          localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
        } catch { /* Explicit root assertions below report a preference mismatch. */ }
      }, mode);
      const page = await context.newPage();
      page.setDefaultTimeout(8_000);
      page.setDefaultNavigationTimeout(15_000);
      let currentRoute = '';
      let currentEvent = '';
      page.on('pageerror', (error) => pageErrors.push({ mode, viewport: viewport.name, route: currentRoute, event: currentEvent, message: error.message }));
      page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push({ mode, viewport: viewport.name, route: currentRoute, event: currentEvent, message: message.text() }); });
      page.on('requestfailed', (request) => {
        const failure = request.failure()?.errorText ?? 'unknown';
        const failed = { mode, viewport: viewport.name, route: currentRoute, event: currentEvent, url: request.url(), reason: failure };
        if (request.url().startsWith('https://www.youtube-nocookie.com/embed/') && failure === 'net::ERR_ABORTED') {
          expectedTrailerAborts.push(failed);
          return;
        }
        // A speculative route chunk cancelled by the next navigation is expected;
        // a broken asset still fails with a status >= 400.
        if (isSpeculativePrefetchAbort(request, origin)) return;
        failedRequests.push(failed);
      });
      page.on('request', (request) => {
        const requestUrl = request.url();
        if (new URL(requestUrl).origin === origin) return;
        // The approved Adsterra delivery frame is stubbed and accounted for
        // separately; every other third-party request is still a failure.
        if (/^https:\/\/bauval\.org\//u.test(requestUrl)) {
          adsterraRequests.push(requestUrl);
          return;
        }
        externalRequests.push({ mode, viewport: viewport.name, route: currentRoute, event: currentEvent, url: requestUrl });
      });

      currentRoute = '/experiences/coosjoint/theater/';
      currentEvent = 'halloween';
      await page.goto(routeUrl(currentRoute), { waitUntil: 'networkidle' });
      const posters = page.locator('[data-poster-image]');
      assert.equal(await posters.count(), 18, 'all eighteen episode posters render');
      for (const poster of await posters.all()) {
        await poster.scrollIntoViewIfNeeded();
        await poster.evaluate((image) => image.decode());
        assert.equal(await poster.evaluate((image) => image.naturalWidth), 1600, 'local optimized poster loads');
        assert.ok(await poster.getAttribute('alt'), 'episode artwork has accessible alternative text');
      }
      assert.equal(await page.locator('iframe:not([data-ad-frame])').count(), 0, 'theater does not load players before activation');
      assert.equal(externalRequests.length, 0, 'local posters make no third-party requests');
      const firstPoster = page.locator('[data-trailer-click-only]').first();
      await firstPoster.focus();
      assert.equal(await firstPoster.evaluate((button) => button === document.activeElement), true, 'poster is keyboard focusable');
      await expectNoOverflow(page, `${mode}/${viewport.name}/theater`, viewport.width);

      currentRoute = '/experiences/';
      currentEvent = 'halloween';
      let response = await page.goto(routeUrl('/experiences/'), { waitUntil: 'domcontentloaded' });
      assert.equal(response?.status(), 200, 'the Experiences directory returns HTTP 200');
      await waitForTheme(page, mode, 'halloween');
      await page.getByRole('heading', { name: 'Built-in HTML5 games', exact: true }).waitFor({ state: 'visible' });
      await page.getByRole('heading', { name: 'Android apps', exact: true }).waitFor({ state: 'visible' });
      assert.equal(await page.locator('a.exp-jump-pill[href="#play-in-browser"]').count(), 1, 'Play in Browser jump pill renders');
      assert.equal(await page.locator('a.exp-jump-pill[href="#android-apps"]').count(), 1, 'Android Apps jump pill renders');
      assert.equal(await page.locator('[data-experience-group="play-in-browser"] .exp-track > *').count(), 3, 'three built-in HTML5 game cards render');
      assert.equal(await page.locator('[data-experience-group="android-apps"] .exp-track > *').count(), 4, 'four Android app cards render');
      assert.equal(await page.locator('[data-experience-entry="color-studio"]').count(), 0, 'Color Studio is no longer listed on Experiences');
      // Detail drawer: open from a card, verify content, close with Escape.
      await page.locator('[data-experience-details="barn-road-chronicles"]').first().click();
      const drawer = page.locator('.exp-drawer__panel');
      await drawer.waitFor({ state: 'visible' });
      assert.match(await drawer.innerText(), /Barn Road Chronicles/u, 'drawer shows the tapped game');
      assert.match(await drawer.innerText(), /1958/u, 'drawer carries description highlights');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.exp-drawer__panel').count(), 0, 'Escape closes the detail drawer');
      assert.equal(await page.locator('[data-experience-product-directory="ittybittybites"] .ittybitty-product-card').count(), 4,
        'all four ITTYBITTYBITES app cards render in Experiences');
      assert.equal(await page.locator('a[href="/shop/"], a[href="https://store.nocharge.net"]').count(), 0, 'Shop and store links are absent from the Experiences shell');
      assert.equal(await page.locator('.primary-nav a[href="/experiences/"]').count(), 1, 'Experiences navigation remains available');
      assert.equal(await page.locator('.catalog-filters select').count(), 4, 'Experience filters include category, availability, tag and sort');
      assert.equal(await page.locator('.catalog-grid .catalog-card').count(), 7, 'the local BRC game, two static release showcases, and two editorial overviews remain searchable');
      assert.equal(await page.locator('a[href="https://store.nocharge.net"]').count(), 0, 'the Experiences directory has no NoCharge store destination or commerce CTA');
      assert.equal(await page.locator('main a[href^="https://play.google.com"], main a[download], main [data-nocharge-store-link]').count(), 0, 'the Experiences directory does not promote downloads, app-store installs, or NoCharge commerce');
      await inspectBarnRoadDirectory(page, mode, viewport, 'halloween');
      for (const slug of experienceSlugs) {
        assert.equal(await page.locator(`.catalog-grid .catalog-card a.catalog-card__title-link[href="/experiences/${slug}/"]`).count(), 1, `${slug} remains linked as a published local experience`);
      }
      for (const product of products) {
        const card = page.locator(`[data-experience-product-id="${product.id}"]`);
        assert.equal(await card.count(), 1, `${product.name} product card exists exactly once`);
        assert.equal(await card.getAttribute('data-experience-category'), product.category, `${product.name} category is exact`);
        assert.equal(await card.getAttribute('data-experience-canonical'), `https://nocharge.net${product.canonicalPath}`, `${product.name} canonical URL is exact`);
        assert.equal(await card.locator('a[data-experience-product-link]').count(), 0, `${product.name} has no duplicate product site CTA`);
        assert.equal(await card.locator('a[data-experience-detail-link]').getAttribute('href'), `/experiences/${product.slug}/`, `${product.name} has its own local product route`);
        assert.equal(await card.locator('.studio-chip--platform').textContent(), product.platform, `${product.name} platform badge preserves its source label`);
        const isEditorialProduct = product.slug === 'profivue' || product.slug === 'rideside';
        assert.equal(await card.locator('a[data-experience-detail-link]').getAttribute('data-experience-detail-kind'), isEditorialProduct ? 'editorial-mini-site' : 'showcase', `${product.name} directory link advertises its editorial overview or static showcase`);
        assert.equal((await card.locator('a[data-experience-detail-link]').innerText()).trim(), product.action, `${product.name} card uses its specific release or utility action`);
        productLinkChecks += 1;
      }
      await expectNoOverflow(page, `${mode}/${viewport.name}/experiences`, viewport.width);
      routeChecks += 1;

      currentRoute = '/shop/';
      response = await page.goto(routeUrl('/shop/'), { waitUntil: 'domcontentloaded' });
      assert.equal(response?.status(), 200, 'the existing Shop route remains HTTP 200');
      await waitForTheme(page, mode, 'halloween');
      await page.getByRole('heading', { name: 'Shop', exact: true }).waitFor({ state: 'visible' });
      assert.equal(await page.locator('[data-shop-status="hidden"]').count(), 1, 'the direct Shop route renders its hidden state');
      assert.equal(await page.locator('[data-experience-product-directory]').count(), 0, 'the hidden Shop route renders no application cards');
      assert.equal(await page.locator('.storefront-card').count(), 0, 'the hidden Shop route renders no storefront cards');
      assert.equal(await page.locator('a[href="/shop/"], a[href="https://store.nocharge.net"]').count(), 0, 'the hidden Shop route has no internal or external store links');
      assert.equal(await page.locator('meta[name="robots"][content*="index"]').getAttribute('content'), 'noindex,follow', 'the Shop route remains noindex');
      for (const product of products) {
        for (const retiredHost of product.retiredSubdomains) {
          assert.equal(await page.locator(`a[href="https://${retiredHost}/"]`).count(), 0, `${product.name} (${retiredHost}) does not leak into Shop`);
        }
      }
      await expectNoOverflow(page, `${mode}/${viewport.name}/shop`, viewport.width);
      routeChecks += 1;


      for (const slug of ['coosjoint', 'twosecondwitness', 'profivue', 'rideside']) {
        for (const kind of ['privacy', 'terms']) {
          currentRoute = `/${kind}/${slug}/`;
          response = await page.goto(routeUrl(currentRoute), { waitUntil: 'domcontentloaded' });
          assert.equal(response?.status(), 200, `${currentRoute} app-specific legal route returns HTTP 200`);
          await waitForTheme(page, mode, 'halloween');
          const legalPage = page.locator(`article[data-app-legal-route="${slug}"][data-app-legal-kind="${kind}"]`);
          assert.equal(await legalPage.count(), 1, `${currentRoute} renders the app-specific legal record`);
          assert.equal(await legalPage.getAttribute('data-experience-theme'), slug, `${currentRoute} uses the matching per-app visual theme`);
          assert.equal(await legalPage.locator('h1').count(), 1, `${currentRoute} has one policy heading`);
          assert.equal(await legalPage.getAttribute('data-app-legal-status'), 'source-provided', `${currentRoute} publishes a complete policy record`);
          assert.equal(await legalPage.locator('[data-app-legal-draft-warning]').count(), 0, `${currentRoute} has no unresolved draft warning`);
          assert.ok(await legalPage.locator('.app-legal-content .app-legal-section').count() > 0, `${currentRoute} renders the attributed policy sections`);
          assert.equal(await legalPage.locator('a[data-app-legal-source-link]').count(), 1, `${currentRoute} links to its exact publisher source`);
          assert.equal(await legalPage.locator('a[href="https://store.nocharge.net"]').count(), 0, `${currentRoute} keeps the separate NoCharge store out of app policy pages`);
          await expectNoOverflow(page, `${mode}/${viewport.name}/${currentRoute}`, viewport.width);
          routeChecks += 1;
        }
      }

      for (const event of eventIds) {
        for (const slug of experienceSlugs) {
          if (interactiveExperienceSlugs.includes(slug) && event !== 'halloween') continue;
          currentEvent = event;
          currentRoute = `/experiences/${slug}/`;
          if (interactiveExperienceSlugs.includes(slug)) {
            await page.evaluate(() => {
              localStorage.removeItem('brc_act1_state');
              localStorage.removeItem('brc_act1_mute');
            });
          }
          const externalRequestCountBeforeRoute = externalRequests.length;
          response = await page.goto(routeUrl(currentRoute, event), { waitUntil: 'domcontentloaded' });
          assert.equal(response?.status(), 200, `${currentRoute} renders (${mode}/${viewport.name}/${event})`);
          await waitForTheme(page, mode, event);
          if (staticExperienceSlugs.includes(slug)) {
            await inspectStaticMiniSite(page, slug, mode, viewport, event);
          } else if (showcaseExperienceSlugs.includes(slug)) {
            await inspectStaticShowcase(page, slug, mode, viewport, event);
            assert.equal(externalRequests.length, externalRequestCountBeforeRoute, `${slug} makes no external request on initial page load`);
            const privacyLink = page.locator('[data-app-legal-link="privacy"]');
            const termsLink = page.locator('[data-app-legal-link="terms"]');
            assert.equal(await privacyLink.getAttribute('href'), `/privacy/${slug}/`, `${slug} privacy link targets its own policy route`);
            assert.equal(await termsLink.getAttribute('href'), `/terms/${slug}/`, `${slug} terms link targets its own policy route`);
            const playButton = page.locator(`[data-trailer-play="${slug}"]`);
            const videoId = slug === 'coosjoint' ? 'bNMkbd4iv-g' : 'tOFySpe6yt0';
            const externalCountBeforePlay = externalRequests.length;
            assert.equal(await page.locator('iframe:not([data-ad-frame])').count(), 0, `${slug} has no remote video iframe before Play`);
            assert.equal(externalRequests.length, externalCountBeforePlay, `${slug} makes no external request before explicit Play`);
            await page.route('https://www.youtube-nocookie.com/**', boundedRoute(async (route) => {
              await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Trailer request intercepted by test</title>' });
            }));
            const trailerRequestPromise = page.waitForRequest((request) => request.url().startsWith(`https://www.youtube-nocookie.com/embed/${videoId}`));
            await playButton.click();
            const trailerRequest = await trailerRequestPromise;
            assert.ok(trailerRequest.url().includes(`/${videoId}?autoplay=1`), `${slug} loads its approved trailer only after the visitor clicks Play`);
            const player = page.locator(`[data-youtube-player="${slug}"]`);
            await player.waitFor({ state: 'attached' });
            assert.equal(await player.getAttribute('src'), `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`, `${slug} uses the privacy-enhanced YouTube embed URL`);
            const explicitRequests = externalRequests.slice(externalCountBeforePlay);
            assert.equal(explicitRequests.length, 1, `${slug} creates exactly one external request after the Play action`);
            assert.ok(explicitRequests[0].url.startsWith(`https://www.youtube-nocookie.com/embed/${videoId}`), `${slug} explicit external request targets only the approved video`);
            externalRequests.splice(externalCountBeforePlay, explicitRequests.length);
            await page.unroute('https://www.youtube-nocookie.com/**');
            trailerClickChecks += 1;
          } else if (interactiveExperienceSlugs.includes(slug)) {
            if (slug === 'barn-road-chronicles') await inspectLocalBarnRoad(page, mode, viewport, event, mode === 'light' && viewport.name === 'desktop-1440');
            else {
              await page.locator('.experience-stage').getByRole('button', { name: 'Play', exact: true }).click();
              await page.locator('.interactive-module').waitFor();
              assert.equal(await page.locator('.arcade-inline-banner-strip, [data-arcade-inline-banner-strip]').count(), 0, `${slug} does not reuse Arcade strips`);
              if (slug === 'yearglass-sanctuary') await page.getByRole('button', { name: 'Enter your sanctuary', exact: true }).click();
              else await page.locator('[data-sf-click]').filter({ hasText: 'Play Solitaire' }).click();
            }
            // Shattered Foil declares the hidden banner policy: its single slot is
            // reserved in the readable page and unmounted once the stage is immersive.
            const bannerHiddenAfterPlay = slug === 'shattered-foil';
            assert.equal(await page.locator('[data-ad-slot]').count(), bannerHiddenAfterPlay ? 0 : 1,
              bannerHiddenAfterPlay ? `${slug} drops its stage rail while immersive` : `${slug} has exactly one display-ad slot`);
            assert.equal(await page.locator('.experience-stage [data-ad-slot="experience-detail-after-interaction"]').count(), bannerHiddenAfterPlay ? 0 : 1,
              bannerHiddenAfterPlay ? `${slug} leaves no creative behind the hidden rail` : `${slug} banner is inside fullscreen target`);
            assert.equal(externalRequests.length, externalRequestCountBeforeRoute, 'Experience makes no third-party request on load or play without selecting its optional external link');
          } else {
            assert.fail(`${slug} is not a supported Experience presentation`);
          }
          await expectNoOverflow(page, `${mode}/${viewport.name}/${event}/${slug}`, viewport.width);
          experiencePaletteChecks += 1;

          routeChecks += 1;
        }
      }
      await context.close();
    }
  }

  assert.equal(experiencePaletteChecks, 4 * events.length * 2 * 2 + interactiveExperienceSlugs.length * 2 * 2, `four static Experiences cover all ${events.length} palettes and all three local engines cover both themes and viewports`);
  assert.equal(miniSitePaletteChecks, 2 * events.length * 2 * 2, `both editorial mini-sites receive contrast audits in both themes, both widths, and all ${events.length} palettes`);
  assert.equal(miniSiteImageChecks, 5 * events.length * 2 * 2, 'all five local mini-site images load in every required palette/theme/viewport state');
  assert.ok(miniSiteContrastChecks >= miniSitePaletteChecks * 35, 'static mini-site text clears 4.5:1 in every required state');
  assert.equal(staticShowcaseChecks, 2 * events.length * 2 * 2, `both static Android release showcases are audited in both themes, both widths, and all ${events.length} palettes`);
  assert.ok(staticShowcaseContrastChecks >= staticShowcaseChecks * 12, 'static showcase text clears 4.5:1 in every required state');
  assert.equal(brcInteractiveChecks, 2 * 2, 'the BRC interactive route and local game frame render in both themes and viewports');
  assert.equal(trailerClickChecks, 2 * events.length * 2 * 2, 'both official trailers create their external iframe only after an explicit Play click');
  assert.equal(brcDirectoryChecks, 2 * 2, 'the Barn Road Chronicles directory card is checked at both widths in both themes');
  assert.ok(brcDirectoryContrastChecks >= brcDirectoryChecks * 5, 'Barn Road Chronicles directory copy is contrast-audited for every theme and width');
  assert.deepEqual(externalRequests, [], 'Experience and Shop pages do not automatically request external product sites');
  assert.ok(expectedTrailerAborts.length <= trailerClickChecks, 'only explicitly loaded YouTube embed requests may abort during test navigation/teardown');
  assert.deepEqual(failedRequests, [], 'Experience and Shop routes have no unexpected failed requests');
  assert.deepEqual(pageErrors, [], 'Experience and Shop routes have no uncaught page errors');
  assert.deepEqual(consoleErrors, [], 'Experience and Shop routes have no console errors');
  console.log(`Experience / Shop browser checks passed: ${routeChecks} route visits; ${experiencePaletteChecks} Experience/theme/viewport visits (256 static palette checks and twelve local engine checks); ${miniSitePaletteChecks} editorial mini-site palette checks (${miniSiteContrastChecks} contrast checks, ${miniSiteImageChecks} image loads); ${staticShowcaseChecks} static showcase palette checks (${staticShowcaseContrastChecks} contrast checks); ${trailerClickChecks} explicit trailer loads; ${expectedTrailerAborts.length} expected YouTube aborts during route teardown; ${productLinkChecks} exact app links; ${viewportChecks} overflow checks; app legal routes, source status, and Shop handoff verified; zero unapproved external, unexpected failed, page, or console requests.`)
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
