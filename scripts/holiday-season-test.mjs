/**
 * Static contract for the December season: the December 1 - January 1 range,
 * the evergreen/cream/berry palette, the CSS-only accents, and the curated
 * holiday surfaces. Everything here runs against `dist/` (no browser), so it
 * guards markup, palette contrast, and the seasonal CSS budget in every CI run.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFile(path.join(root, relative), 'utf8');

const [home, guidesHub, printablesHub, collection, stylesheet, palettes, sitemap] = await Promise.all([
  read('dist/index.html'),
  read('dist/guides/index.html'),
  read('dist/printables/index.html'),
  read('dist/printables/holiday/index.html'),
  read('dist/assets/index.css').catch(async () => {
    // Hashed asset names: fall back to the first emitted index stylesheet.
    const { readdir } = await import('node:fs/promises');
    const assets = await readdir(path.join(root, 'dist/assets'));
    const name = assets.find((candidate) => /^index-.*\.css$/u.test(candidate));
    assert.ok(name, 'the build emits an index stylesheet');
    return readFile(path.join(root, 'dist/assets', name), 'utf8');
  }),
  read('src/theme/event-palettes.css'),
  read('dist/sitemap.xml'),
]);

/* ---------------------------------------------------------------- calendar */

const calendarJson = home.match(/<script id="nocharge-holiday-calendar" type="application\/json">([^<]+)<\/script>/u);
assert.ok(calendarJson, 'the home document ships the holiday registry for the pre-paint resolver');
const events = JSON.parse(calendarJson[1]);
assert.equal(events.length, 17, 'the registry ships seventeen recurring events');

const season = events.find((event) => event.id === 'holiday-season');
assert.ok(season, 'the December 1 - January 1 range is registered');
assert.equal(season.windowType, 'range', 'the December season is an inclusive range');
assert.equal(season.priority, 5, 'the December season stays a low-priority background window');
assert.deepEqual(
  [season.dateRule.start.month, season.dateRule.start.day, season.dateRule.end.month, season.dateRule.end.day],
  [12, 1, 1, 1],
  'the December season spans December 1 through January 1 and crosses the year boundary',
);
const christmas = events.find((event) => event.id === 'christmas-day');
assert.equal(christmas.priority, 100, 'Christmas Day keeps its 100 priority');
assert.equal(christmas.windowType, 'day', 'Christmas Day stays a single-day window');
const winter = events.find((event) => event.id === 'winter-holiday-season');
assert.equal(winter.priority, 10, 'the Dec 20-26 peak keeps a higher priority than the long December range');

/* ------------------------------------------------------------------ palette */

const HEX = /^#([0-9a-f]{6})$/iu;
function channelLuminance(value) {
  const channel = parseInt(value, 16) / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  assert.match(hex, HEX, `palette colours are six-digit hex (${hex})`);
  const value = hex.slice(1);
  return 0.2126 * channelLuminance(value.slice(0, 2))
    + 0.7152 * channelLuminance(value.slice(2, 4))
    + 0.0722 * channelLuminance(value.slice(4, 6));
}
function contrast(foreground, background) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((left, right) => right - left);
  return (light + 0.05) / (dark + 0.05);
}

const seasonalEvents = ['christmas-day', 'winter-holiday-season', 'holiday-season'];
const paletteChecks = [];
for (const mode of ['light', 'dark']) {
  for (const id of seasonalEvents) {
    const block = palettes.match(new RegExp(
      `:root\\[data-theme="${mode}"\\]\\[data-event="${id}"\\]\\s*\\{([^}]*)\\}`,
      'u',
    ));
    assert.ok(block, `${id} defines a ${mode} palette`);
    const tokens = Object.fromEntries([...block[1].matchAll(/--event-([a-z-]+):\s*(#[0-9a-f]{6})/giu)]
      .map(([, name, value]) => [name, value]));
    for (const token of ['accent', 'surface', 'border', 'text', 'berry']) {
      assert.ok(tokens[token], `${id} ${mode} defines --event-${token}`);
    }
    const accentRatio = contrast(tokens.accent, tokens.surface);
    const textRatio = contrast(tokens.text, tokens.surface);
    assert.ok(accentRatio >= 4.5, `${id} ${mode} accent on surface reaches 4.5:1 (got ${accentRatio.toFixed(2)})`);
    assert.ok(textRatio >= 4.5, `${id} ${mode} body text on surface reaches 4.5:1 (got ${textRatio.toFixed(2)})`);
    paletteChecks.push(`${id}/${mode} accent ${accentRatio.toFixed(2)}:1, text ${textRatio.toFixed(2)}:1`);
  }
}
assert.equal((palettes.match(/--event-berry/g) ?? []).length >= 8, true, 'the berry token is defined for every surface that reads it');

/* ----------------------------------------------------------------- accents */

assert.match(stylesheet, /\[data-holiday-surface\]\{display:none\}/u, 'seasonal surfaces are hidden by default');
for (const id of seasonalEvents) {
  assert.match(
    stylesheet,
    new RegExp(`:root\\[data-event=["']?${id}["']?\\] \\[data-holiday-surface\\]`, 'u'),
    `${id} reveals the seasonal surfaces`,
  );
  assert.match(
    stylesheet,
    new RegExp(`:root\\[data-event=["']?${id}["']?\\] \\.home-hero__visual`, 'u'),
    `${id} paints the hero accent`,
  );
}

const heroLayer = stylesheet.match(/\{[^{}]*background-image:radial-gradient[^{}]*seasonal-snow-drift[^{}]*\}/u)?.[0];
assert.ok(heroLayer, 'the hero snow layer resolves to a single animated rule');
assert.equal((heroLayer.match(/radial-gradient\(/gu) ?? []).length, 3, 'the hero snow keeps exactly three gradient layers');
assert.match(heroLayer, /animation:\s*seasonal-snow-drift 24s linear infinite/u, 'the snow drift stays at 24s linear');
assert.match(stylesheet, /@media\s*\(prefers-reduced-motion:\s*reduce\)/u, 'reduced motion has an explicit block');
assert.match(
  stylesheet,
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\{[^@]*?home-hero__visual:after\{animation:none\}/u,
  'reduced motion stops the snow drift',
);
assert.match(stylesheet, /@media\s*print\{[^@]*?home-hero__visual:after\{content:none\}/u, 'print strips the snow layer');
assert.match(stylesheet, /@media\s*print\{[^@]*?\[data-holiday-surface\]\{display:none!important\}/u, 'print strips the seasonal surfaces alongside ads');

/* ---------------------------------------------------------- surface isolation */

for (const [name, html] of [['home', home], ['guides hub', guidesHub], ['printables hub', printablesHub]]) {
  const markers = html.match(/data-holiday-surface="/gu) ?? [];
  assert.equal(markers.length, 1, `${name} mounts exactly one seasonal surface`);
}
for (const [name, html] of [['home', home], ['guides hub', guidesHub], ['printables hub', printablesHub], ['collection', collection]]) {
  assert.equal(
    /data-holiday-surface[^>]*>(?:(?!<\/section>)[\s\S])*?class="(?:interactive-module|arcade-game-stage|printable-sheet|tool-embed-page)/u.test(html),
    false,
    `${name} never nests a seasonal surface inside a play or print surface`,
  );
}
assert.equal(/data-holiday-surface/u.test(collection), false, 'the collection page carries no gated seasonal banner');

/* -------------------------------------------------------------- home content */

const railBlock = home.match(/<section class="holiday-rail[\s\S]*?<\/section>/u)?.[0];
assert.ok(railBlock, 'the home page renders the seasonal rail');
assert.match(railBlock, /Quiet things to do on a slow December evening\./u, 'the rail keeps its titled promise');
assert.match(railBlock, /href="\/printables\/mazes-[^"]+\/"/u, 'the rail links a published maze');
assert.match(railBlock, /href="\/printables\/[a-z]+-4x4-sudoku\/"/u, 'the rail links a published sudoku');
assert.match(railBlock, /href="\/arcade\/[^"]+\/"/u, 'the rail links a pass-and-play game');
assert.match(railBlock, /href="\/tools\/visual-timer\/"/u, 'the rail links the timed writing prompt timer');
assert.match(railBlock, /href="\/printables\/holiday\/"/u, 'the rail links the winter collection');
assert.match(railBlock, /aria-hidden="true">❄/u, 'the rail uses a decorative snow marker');
assert.match(railBlock, /aria-hidden="true">✳/u, 'the rail uses the decorative star marker pattern');

/* --------------------------------------------------------------- hub cards */

const guidesCard = guidesHub.match(/<aside class="holiday-card"[\s\S]*?<\/aside>/u)?.[0];
assert.ok(guidesCard, 'the guides hub renders the seasonal card');
assert.match(guidesCard, /Plan a screen-light holiday afternoon\./u, 'the guides card keeps its title');
assert.match(guidesCard, /href="\/guides\/game-night-kit\/"/u, 'the guides card reuses the Game Night Kit');

const printablesCard = printablesHub.match(/<aside class="holiday-card holiday-card--printables"[\s\S]*?<\/aside>/u)?.[0];
assert.ok(printablesCard, 'the printables hub renders the seasonal teaser');
assert.match(printablesCard, /href="\/printables\/holiday\/"/u, 'the printables teaser links the collection');

/* --------------------------------------------------------------- collection */

assert.match(collection, /data-printable-collection="holiday"/u, 'the collection page identifies itself for QA');
assert.match(collection, /<h1[^>]*>[\s\S]*?Winter &amp; holiday sheets\./u, 'the collection page has its own heading');
assert.match(collection, /rel="canonical" href="https:\/\/nocharge\.net\/printables\/holiday\/"/u, 'the collection page is canonical');
assert.match(collection, /name="robots" content="index,follow"/u, 'the collection page is indexable');
assert.ok(sitemap.includes('<loc>https://nocharge.net/printables/holiday/</loc>'), 'the collection page is in the sitemap');

const { getHolidayCollectionEntries } = await import('../src/content/holidayCollection.ts').catch(async () => {
  const { createServer } = await import('vite');
  const vite = await createServer({ configFile: path.join(root, 'vite.config.ts'), root, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
  try {
    return await vite.ssrLoadModule('/src/content/holidayCollection.ts');
  } finally {
    await vite.close();
  }
});
const curated = getHolidayCollectionEntries();
assert.equal(curated.length, 26, 'twenty-six published sheets are curated for December (twelve existing, ten Christmas mazes, and four Christmas sudoku sheets)');
for (const entry of curated) {
  const route = `/printables/${entry.slug}/`;
  assert.ok(collection.includes(`href="${route}"`), `the collection lists ${route}`);
  assert.ok(sitemap.includes(`<loc>https://nocharge.net${route}</loc>`), `${route} is a published, indexed sheet`);
  assert.ok(!entry.summary.toLowerCase().includes('coming soon'), `${route} is a finished published sheet`);
}
const unique = new Set(curated.map((entry) => entry.slug));
assert.equal(unique.size, curated.length, 'the collection lists each sheet once');

/* ---------------------------------------------------------- responsive budget */

const holidayCss = stylesheet.slice(stylesheet.indexOf('.holiday-rail'), stylesheet.indexOf('.holiday-card--printables'));
assert.ok(holidayCss.length > 0, 'the seasonal surface rules are present in the built stylesheet');
for (const [, value] of holidayCss.matchAll(/width:\s*(\d+)px/gu)) {
  assert.ok(Number(value) <= 320, `seasonal surfaces never hard-code a width wider than a 320px viewport (found ${value}px)`);
}
assert.equal(/position:\s*fixed/u.test(holidayCss), false, 'seasonal surfaces never create a fixed overlay');
assert.equal(/100vw/u.test(holidayCss), false, 'seasonal surfaces never size against 100vw (scrollbar-safe)');

console.log(`Holiday season checks passed: 17 events, December 1 - January 1 range, ${seasonalEvents.length * 2} palette combinations (${paletteChecks.join('; ')}), three-layer 24s hero snow with reduced-motion and print opt-outs, and a 22-sheet curated collection.`);
