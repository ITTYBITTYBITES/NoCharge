import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
import { visibleTextContrast } from './visible-text-contrast.mjs';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const viewports = [
  { width: 320, height: 844 },
  { width: 360, height: 900 },
  { width: 375, height: 900 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];
let browser;

async function assertHomeRail(page, { selector, itemSelector, count, label, width }) {
  const track = page.locator(selector);
  const layout = await track.evaluate(node => {
    const style = getComputedStyle(node);
    return { display: style.display, overflowX: style.overflowX, snapType: style.scrollSnapType, minWidth: style.minWidth, contain: style.contain };
  });
  const cards = track.locator(itemSelector);
  assert.equal(await cards.count(), count, `${width} ${label} keeps all ${count} cards`);
  if (width <= 680) {
    assert.equal(layout.display, 'flex', `${width} ${label} uses a mobile rail`);
    assert.equal(layout.overflowX, 'auto', `${width} ${label} rail is horizontally scrollable`);
    assert.equal(layout.snapType, 'x mandatory', `${width} ${label} rail uses mandatory horizontal snap`);
    assert.equal(layout.minWidth, '0px', `${width} ${label} rail can shrink inside its container`);
    assert.equal(layout.contain, 'paint', `${width} ${label} rail bounds paint`);
    for (const card of await cards.all()) {
      const style = await card.evaluate(node => {
        const computed = getComputedStyle(node);
        return { minWidth: computed.minWidth, flexBasis: computed.flexBasis, snapAlign: computed.scrollSnapAlign };
      });
      assert.deepEqual(style, { minWidth: '0px', flexBasis: 'calc(84% + 13.5px)', snapAlign: 'start' }, `${width} ${label} slide can shrink and snaps into place`);
    }
    await track.evaluate(node => { node.scrollLeft = 0; });
    const peek = await track.evaluate((node, cardSelector) => {
      const [first, second] = node.querySelectorAll(cardSelector);
      const trackRect = node.getBoundingClientRect();
      const firstRect = first.getBoundingClientRect();
      const secondRect = second.getBoundingClientRect();
      return {
        visible: Math.min(trackRect.right, secondRect.right) - Math.max(trackRect.left, secondRect.left),
        firstWidth: firstRect.width,
        trackWidth: node.clientWidth,
      };
    }, itemSelector);
    const cardWidthRatio = peek.firstWidth / peek.trackWidth;
    assert.ok(cardWidthRatio >= 0.84 && cardWidthRatio <= 0.88, `${width} ${label} slides occupy 84–88% of the rail: ${JSON.stringify(peek)}`);
    assert.ok(peek.visible >= 24 && peek.visible < peek.firstWidth * 0.2, `${width} ${label} shows a clean next-card peek: ${JSON.stringify(peek)}`);
  } else {
    assert.equal(layout.display, 'grid', `${width} ${label} keeps the desktop grid`);
    const columns = await track.evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/u).length);
    assert.equal(columns, 3, `${width} ${label} keeps its three-column desktop layout`);
  }
}

async function assertHomepageCardRails(page, width) {
  // Five cards: the two withdrawn Experience cards are no longer on the homepage.
  await assertHomeRail(page, { selector: '.home-experiences__grid', itemSelector: '.catalog-card', count: 5, label: 'Experiences', width });
  await assertHomeRail(page, { selector: '[data-home-printables] .home-printables__grid', itemSelector: '.home-printable', count: 3, label: 'Printables', width });
  const intro = await page.locator('.home-experiences .section-heading__copy').innerText();
  const featuredTitles = await page.locator('[data-editorial-features] h3 a').allTextContents();
  for (const title of featuredTitles) assert.ok(!intro.includes(title), `lower Experiences intro does not repeat HomeHighlights title “${title}”`);
  if (width <= 680) {
    for (const card of await page.locator('.home-experiences .catalog-card').all()) {
      assert.equal(await card.locator('.catalog-card__meta > span:nth-child(1)').evaluate(node => getComputedStyle(node).display), 'none', `${width} Experiences card omits the repeated section label`);
      assert.equal(await card.locator('.catalog-card__meta > span:nth-child(2)').evaluate(node => getComputedStyle(node).display), 'none', `${width} Experiences card omits the decorative metadata divider`);
      assert.equal(await card.locator('.catalog-card__meta > span:nth-child(3)').isVisible(), true, `${width} Experiences card keeps its category label`);
      assert.equal(await card.locator('.experience-platform-badge').isVisible(), true, `${width} Experiences card keeps its availability/status label`);
      const featured = card.locator('.catalog-card__featured');
      if (await featured.count()) assert.equal(await featured.evaluate(node => getComputedStyle(node).display), 'none', `${width} Experiences card hides secondary featured metadata`);
      assert.equal(await card.locator('.catalog-card__bottom').evaluate(node => getComputedStyle(node).display), 'none', `${width} Experiences card hides secondary tag clutter`);
    }
  }
}

async function assertHomeToolsTrack(page, width) {
  const track = page.locator('[data-home-tools] .home-tools__grid');
  const layout = await track.evaluate(node => {
    const style = getComputedStyle(node);
    return { display: style.display, overflowX: style.overflowX, snapType: style.scrollSnapType, minWidth: style.minWidth };
  });
  if (width <= 680) {
    assert.equal(layout.display, 'flex', `${width} HomeTools uses the mobile rail`);
    assert.equal(layout.overflowX, 'auto', `${width} HomeTools rail is horizontally scrollable`);
    assert.equal(layout.snapType, 'x mandatory', `${width} HomeTools rail uses mandatory horizontal snap`);
    assert.equal(layout.minWidth, '0px', `${width} HomeTools rail can shrink inside its container`);
    const cards = track.locator('.home-tool');
    assert.equal(await cards.count(), 4);
    for (const card of await cards.all()) {
      const style = await card.evaluate(node => {
        const computed = getComputedStyle(node);
        return { minWidth: computed.minWidth, flexBasis: computed.flexBasis, snapAlign: computed.scrollSnapAlign };
      });
      assert.deepEqual(style, { minWidth: '0px', flexBasis: 'calc(84% + 13.5px)', snapAlign: 'start' }, `${width} HomeTools card can shrink and snaps into place`);
    }
    await track.evaluate(node => { node.scrollLeft = 0; });
    const peek = await track.evaluate(node => {
      const [first, second] = node.querySelectorAll('.home-tool');
      const trackRect = node.getBoundingClientRect();
      const firstRect = first.getBoundingClientRect();
      const secondRect = second.getBoundingClientRect();
      return {
        visible: Math.min(trackRect.right, secondRect.right) - Math.max(trackRect.left, secondRect.left),
        firstWidth: firstRect.width,
        trackWidth: node.clientWidth,
      };
    });
    const cardWidthRatio = peek.firstWidth / peek.trackWidth;
    assert.ok(cardWidthRatio >= 0.84 && cardWidthRatio <= 0.88, `${width} HomeTools cards occupy 84–88% of the track: ${JSON.stringify(peek)}`);
    assert.ok(peek.visible >= 24 && peek.visible < peek.firstWidth * 0.2, `${width} HomeTools shows a clean next-card peek: ${JSON.stringify(peek)}`);

    const links = track.locator('.home-tool a');
    const linkCount = await links.count();
    await page.keyboard.press('Tab');
    await links.first().focus();
    const reached = new Set();
    for (let index = 0; index < linkCount; index += 1) {
      if (index > 0) await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const active = document.activeElement;
        const card = active?.closest('.home-tools__grid .home-tool');
        const rail = active?.closest('.home-tools__grid');
        if (!card || !rail) return null;
        const style = getComputedStyle(active);
        const rect = active.getBoundingClientRect();
        const railRect = rail.getBoundingClientRect();
        const extent = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        const clip = {
          left: railRect.left + rail.clientLeft,
          right: railRect.left + rail.clientLeft + rail.clientWidth,
          top: railRect.top + rail.clientTop,
          bottom: railRect.top + rail.clientTop + rail.clientHeight,
        };
        return {
          slug: card.dataset.toolSlug,
          focusVisible: active.matches(':focus-visible'),
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineInsideRail: rect.left - extent >= clip.left - 1 && rect.right + extent <= clip.right + 1
            && rect.top - extent >= clip.top - 1 && rect.bottom + extent <= clip.bottom + 1,
        };
      });
      assert.ok(focused, `${width} keyboard tab reaches HomeTools card link ${index + 1}`);
      assert.equal(focused.outlineStyle, 'solid', `${width}/${focused.slug} has a visible focus outline`);
      assert.equal(focused.outlineWidth, '3px', `${width}/${focused.slug} keeps the full focus outline`);
      assert.equal(focused.outlineInsideRail, true, `${width}/${focused.slug} focus outline is not clipped by the rail`);
      assert.equal(focused.focusVisible, true, `${width}/${focused.slug} is keyboard focus-visible`);
      reached.add(focused.slug);
    }
    assert.equal(reached.size, 4, `${width} keyboard focus reaches all four HomeTools cards`);
  } else {
    assert.equal(layout.display, 'grid', `${width} HomeTools keeps the desktop grid`);
    const columns = await track.evaluate(node => getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/u).length);
    assert.equal(columns, 2, `${width} HomeTools keeps its two-column desktop layout`);
  }
}

try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox'] });
  for (const mode of ['light', 'dark', 'auto']) for (const { width, height } of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-US' });
    await stubAdsterraNetwork(context);
    await context.addInitScript(mode => {
      localStorage.setItem('nocharge-theme', mode === 'auto' ? 'system' : mode);
      localStorage.setItem('nocharge-seasonal-mode', mode === 'auto' ? 'auto' : 'standard');
      localStorage.setItem('nocharge:consent', JSON.stringify({ status: 'declined', updatedAt: Date.now() }));
      window.__homePageCls = 0;
      window.__homePageClsSupported = PerformanceObserver.supportedEntryTypes.includes('layout-shift');
      if (window.__homePageClsSupported) {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__homePageCls += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
      }
    }, mode);
    const page = await context.newPage();
    await page.goto(`${origin}/${mode === 'auto' ? '?previewEvent=halloween' : ''}`);
    if (mode === 'auto') await page.waitForFunction(() => document.documentElement.dataset.event === 'halloween');
    const section = page.locator('[data-home-printables]');
    assert.equal(await section.locator('article').count(), 3);
    assert.equal(await section.getByRole('link', { name: 'Explore all Printables' }).getAttribute('href'), '/printables/');
    for (const card of await section.locator('article').all()) {
      assert.match(await card.locator('.home-printable__meta').innerText(), /US Letter \/ A4/);
      assert.equal(await card.locator('.home-printable__paper').count(), 1);
      assert.match(await card.locator('h3 a').getAttribute('href'), /^\/printables\//);
    }
    const experienceCards = page.locator('.home-experiences .catalog-card');
    assert.ok(await experienceCards.count() > 0);
    for (const card of await experienceCards.all()) {
      assert.equal(await card.locator('.experience-platform-badge').count(), 1);
      assert.equal(await card.locator('.catalog-card__bottom a:not(.catalog-card__tags a)').count(), 0);
      assert.equal(await card.locator('.catalog-card__action').count(), 1);
      assert.equal(await card.locator('h3').count(), 1);
      if (width <= 412) assert.equal(await card.evaluate(el => getComputedStyle(el).paddingTop), '17px');
    }
    const tools = page.locator('[data-home-tools]');
    assert.equal(await tools.locator('article').count(), 4);
    assert.equal(await tools.getByRole('link', { name: 'Explore all tools' }).getAttribute('href'), '/tools/');
    for (const card of await tools.locator('article').all()) {
      assert.equal(await card.locator('.home-tool__preview').count(), 1);
      assert.match(await card.locator('h3 a').getAttribute('href'), /^\/tools\//);
      assert.equal(await card.locator('a a').count(), 0);
    }
    if (mode === 'light') {
      await assertHomeToolsTrack(page, width);
      await assertHomepageCardRails(page, width);
    }
    const categories = tools.locator('.home-tools__categories a');
    assert.ok(await categories.count() >= 4);
    for (const link of await categories.all()) {
      assert.match(await link.getAttribute('href'), /^\/tools\/\?category=/);
      assert.ok((await link.boundingBox()).height >= 44);
    }
    for (const link of await page.locator('.home-page .home-printable__link').all()) {
      assert.ok((await link.boundingBox()).height >= 44, `${mode}/${width} printable/tool action target`);
    }
    if (width <= 680) {
      const searchButton = await page.locator('.home-hero .home-search-form__field button').boundingBox();
      assert.ok(searchButton && searchButton.height >= 44, `${mode}/${width} hero search target`);
      assert.equal(await page.locator('.home-page > .section-spacing').first().evaluate(el => getComputedStyle(el).marginTop), '48px', `${mode}/${width} homepage-only section spacing`);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1), true, `${mode}/${width} overflow`);
    assert.deepEqual(await page.evaluate(visibleTextContrast), [], `${mode}/${width} contrast`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const height = document.documentElement.scrollHeight;
      for (let y = 0; y < height; y += Math.max(400, innerHeight)) {
        window.scrollTo(0, y);
        await new Promise(resolve => setTimeout(resolve, 60));
      }
      window.scrollTo(0, 0);
      await new Promise(resolve => setTimeout(resolve, 200));
    });
    const cls = await page.evaluate(() => ({ supported: window.__homePageClsSupported, value: window.__homePageCls }));
    assert.equal(cls.supported, true, `${mode}/${width} Chromium exposes layout-shift entries`);
    assert.equal(Number(cls.value.toFixed(4)), 0, `${mode}/${width} homepage CLS is ${cls.value.toFixed(4)}`);
    const slot = page.locator('.ad-slot--home-footer');
    const reservation = await slot.evaluate(node => {
      const before = node.getBoundingClientRect().height;
      const frame = node.querySelector('iframe'); const unit = node.getAttribute('data-ad-unit');
      frame?.remove(); node.removeAttribute('data-ad-unit');
      const empty = node.getBoundingClientRect().height;
      if (unit) node.setAttribute('data-ad-unit', unit); if (frame) node.append(frame);
      return { before, empty, after: node.getBoundingClientRect().height };
    });
    assert.ok(reservation.empty > 0 && Math.abs(reservation.before - reservation.empty) < 1 && Math.abs(reservation.after - reservation.empty) < 1, `${mode}/${width} ad reservation`);
    if (mode === 'light' && width === 1440) {
      for (const label of ['Accessibility', 'Audio', 'Creator tools', 'Developer utilities']) {
        await page.goto(origin + '/');
        await page.locator('[data-home-tools] .home-tools__categories').getByRole('link', { name: label, exact: true }).click();
        await page.waitForFunction(expected => document.querySelector('.catalog-filters select')?.value === expected, label);
        assert.ok(await page.locator('.catalog-directory .catalog-card').count() > 0, `${label} has results`);
      }
    }
    await context.close();
  }
  console.log('Home polish passed at 320, 360, 375, 390, 412, 1280, and 1440px: mobile HomeTools/Experiences/Printables rails, desktop grids, zero overflow, CLS 0.0000, 44px actions, contrast, and reserved ads.');
} finally { await browser?.close(); await new Promise(resolve => server.httpServer.close(resolve)); }
