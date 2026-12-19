import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const { arcadePlayMode } = await vite.ssrLoadModule('/src/content/arcadeDiscovery.ts');
  const games = registry.getPublishedBySection('arcade');
  assert.ok(games.length > 0, 'the published Arcade inventory is non-empty');
  assert.equal(new Set(games.map(game => game.slug)).size, games.length, 'published Arcade slugs are unique');
  const timed = new Set(['sum-sprint', 'word-tile-rush']);
  const records = new Set(['twenty-forty-eight', 'nonogram']);
  for (const game of games) {
    assert.ok(game.tags.includes(timed.has(game.slug) ? 'timed' : 'untimed'), `${game.slug}: verified countdown metadata`);
    assert.ok(!game.tags.includes(timed.has(game.slug) ? 'untimed' : 'timed'), `${game.slug}: no contradictory pace`);
    assert.ok(game.tags.includes(records.has(game.slug) ? 'local records' : 'single session'), `${game.slug}: records are not saved boards`);
    const shared = arcadePlayMode(game) === '2-Player Pass & Play';
    assert.ok(game.tags.includes(shared ? 'pass and play' : 'single player'), `${game.slug}: player facet includes every matching game`);
  }
  const { searchSite } = await vite.ssrLoadModule('/src/search/index.ts');
  for (const game of games) {
    const query = `arcade ${timed.has(game.slug) ? 'timed' : 'untimed'} ${records.has(game.slug) ? 'local records' : 'single session'}`;
    assert.ok(searchSite(query).some(result => result.id === game.id), `${game.slug}: discovery terms reach site search`);
  }
  const rules = (await readFile('public/_redirects', 'utf8')).split('\n').filter(line => line && !line.startsWith('#')).map(line => line.split(/\s+/));
  assert.equal(new Set(rules.map(r => r[0])).size, rules.length);
  for (const [from, to, status] of rules) {
    assert.equal(status, '301');
    assert.ok(to.startsWith('https://nocharge.net/') && to.endsWith('/'));
    const target = new URL(to).pathname;
    assert.ok(!rules.some(r => r[0] === target), `${from}: no redirect chain`);
    const html = await readFile(`dist${target}index.html`, 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="${to}"`), `${from}: live canonical replacement`);
    assert.ok(!/<meta name="robots" content="noindex/.test(html), `${from}: replacement is indexable`);
  }
  assert.ok(rules.some(([from,to]) => from === '/guides/last-token/' && to === 'https://nocharge.net/arcade/last-token/'));
  const sitemap = await readFile('dist/sitemap.xml', 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const titles = new Set();
  const descriptions = new Set();
  for (const url of urls) {
    assert.ok(url.startsWith('https://nocharge.net/') && url.endsWith('/'), url);
    assert.ok(!rules.some(r => `https://nocharge.net${r[0]}` === url), `${url}: no alias in sitemap`);
    const html = await readFile(`dist${new URL(url).pathname}index.html`, 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="${url}"`), `${url}: exact canonical`);
    const head = html.slice(0, html.indexOf('</head>'));
    const pageTitles = [...head.matchAll(/<title>([^<]+)<\/title>/g)];
    const pageDescriptions = [...head.matchAll(/<meta name="description" content="([^"]+)"/g)];
    assert.equal(pageTitles.length, 1, `${url}: exactly one baked-in title`);
    assert.equal(pageDescriptions.length, 1, `${url}: exactly one baked-in description`);
    assert.equal([...head.matchAll(/<link rel="canonical" /g)].length, 1);
    assert.ok(!titles.has(pageTitles[0][1]), `${url}: unique title, including locale variants`);
    assert.ok(!descriptions.has(pageDescriptions[0][1]), `${url}: unique description, including locale variants`);
    titles.add(pageTitles[0][1]);
    descriptions.add(pageDescriptions[0][1]);
  }
  const arcade = await readFile('dist/arcade/index.html', 'utf8');
  for (const term of ['single player', 'timed', 'untimed', 'single session', 'local records', 'sharing one device', 'Search all games and tools']) assert.ok(arcade.includes(term), `prerendered discovery: ${term}`);
  const about = await readFile('dist/about/index.html', 'utf8');
  assert.ok(!/IN THE MAKING|Coming soon|<span[^>]*>Planned</.test(about));
  const sectionPaths = ['arcade', 'experiences', 'tools', 'guides', 'printables', 'discover'];
  assert.ok(about.includes('Six places to start.'));
  assert.ok(about.includes('NoCharge brings together browser games, interactive experiences, practical tools, and printable sheets—all easy to reach with clear instructions, accessible controls, and minimal setup. Accessibility is something we keep improving as the site grows, rather than treating it as a finished checkbox.'));
  assert.deepEqual([...about.matchAll(/<h3><a[^>]*href="([^"]+)"/g)].map(match => match[1]), sectionPaths.map(section => `/${section}/`), 'About lists all six homepage destinations in order');
  assert.ok(!about.includes('NoCharge is operated by ITTYBITTYBITES'));
  const home = await readFile('dist/index.html', 'utf8');
  const counter = home.match(/class="section-index">([\s\S]*?)<\/span>/)?.[1].replace(/<!--[\s\S]*?-->|<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(counter, '01 / 06', 'homepage counter matches all six rendered destinations');
  const experience = await readFile('dist/experiences/index.html', 'utf8');
  assert.ok(experience.includes('ITTYBITTYBITES'), 'preserve appropriate app studio attribution');
  const lastToken = await readFile('dist/arcade/last-token/index.html', 'utf8');
  assert.ok(!lastToken.includes('Player {player}'));
  console.log(`Foundations passed: ${games.length} game metadata records, ${rules.length} exact 301 rules, ${urls.length} sitemap canonicals, About and Last Token HTML.`);
} finally { await vite.close(); }
