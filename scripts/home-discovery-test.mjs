import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const recent = await server.ssrLoadModule('/src/lib/recentPlay.ts');
  const discovery = await server.ssrLoadModule('/src/content/homeDiscovery.ts');
  const registry = await server.ssrLoadModule('/src/content/registry.ts');
  const arcade = await server.ssrLoadModule('/src/content/arcadeDiscovery.ts');
  const games = registry.getPublishedBySection('arcade');
  assert.ok(games.length > 0, 'the published Arcade catalog is non-empty');
  assert.equal(new Set(games.map(game => game.slug)).size, games.length, 'published Arcade slugs are unique');
  const latest = [...games].sort(arcade.compareArcadeNewest);
  assert.deepEqual(latest.slice(0,2).map(e=>e.slug),['mancala','slitherlink']);
  const older={...latest[0],publishedAt:'2020-01-01',updatedAt:'2099-01-01'};
  assert.ok(arcade.compareArcadeNewest(older,latest[1])>0,'An edit is not a new release');
  assert.equal(arcade.arcadePlayMode(games.find(e=>e.slug==='four-in-a-row')),'2-Player Pass & Play');
  assert.equal(arcade.arcadePlayMode(latest[1]),'Single Player');
  const values = new Map([['brc_act1_state', '{"keep":true}'], ['nocharge-locale', 'hi']]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  assert.deepEqual(recent.readRecentPlay(), [], 'SSR never accesses browser data');
  for (let n = 0; n < 10; n++) recent.recordRecentPlay(`arcade-test-${n}`, storage);
  assert.equal(recent.readRecentPlay(storage).length, 6);
  assert.equal(recent.readRecentPlay(storage)[0], 'arcade-test-9');
  recent.recordRecentPlay('arcade-test-4', storage);
  assert.equal(recent.readRecentPlay(storage)[0], 'arcade-test-4');
  assert.equal(new Set(recent.readRecentPlay(storage)).size, 6);
  assert.equal(recent.recordRecentPlay('https://example.invalid/', storage), false);
  assert.equal(recent.recordRecentPlay('<script>', storage), false);
  assert.deepEqual(Object.keys(JSON.parse(values.get(recent.RECENT_PLAY_KEY))).sort(), ['ids', 'version'], 'no timestamps or save contents');
  for (const raw of ['{', 'null', '[]', '{"version":2,"ids":[]}', 'x'.repeat(5000)]) {
    values.set(recent.RECENT_PLAY_KEY, raw);
    assert.deepEqual(recent.readRecentPlay(storage), []);
  }
  values.set(recent.RECENT_PLAY_KEY, JSON.stringify({ version: 1, ids: ['arcade-pattern-pairs', 'arcade-pattern-pairs', null, 2, '../privacy/', '<script>'] }));
  assert.deepEqual(recent.readRecentPlay(storage), ['arcade-pattern-pairs']);
  assert.equal(recent.clearRecentPlay(storage), true);
  assert.equal(values.get('brc_act1_state'), '{"keep":true}');
  assert.equal(values.get('nocharge-locale'), 'hi');
  for (let n = 0; n < 10; n++) recent.recordRecentPlay(`experience-test-${n}`, storage);
  assert.equal(recent.readRecentPlay(storage, 'experiences').length, 6);
  recent.recordRecentPlay('arcade-pattern-pairs', storage);
  assert.equal(recent.readRecentPlay(storage).length, 1);
  assert.equal(recent.readRecentPlay(storage, 'experiences').length, 6, 'independent caps');
  recent.clearRecentPlay(storage);
  assert.equal(recent.readRecentPlay(storage, 'experiences').length, 6, 'isolated clear');
  const denied = { getItem() { throw Error('denied'); }, setItem() { throw Error('denied'); }, removeItem() { throw Error('denied'); } };
  assert.deepEqual(recent.readRecentPlay(denied), []);
  assert.equal(recent.recordRecentPlay('arcade-pattern-pairs', denied), false);
  assert.equal(recent.clearRecentPlay(denied), false);
  assert.equal(discovery.HOME_FEATURED_STUDIO.slug, 'color-studio', 'the homepage spotlight features Color Studio');
  assert.equal(discovery.HOME_FEATURED_STUDIO.href, '/studio/', 'the spotlight card points at the Color Studio hub');
  assert.ok(discovery.HOME_FEATURED_STUDIO.summary.includes('Wax Crayon') && discovery.HOME_FEATURED_STUDIO.summary.includes('Colored Pencil'), 'spotlight copy names the mediums');
  assert.ok(discovery.getHomeExperienceCards().some(entry => entry.slug === 'shattered-foil'), 'Shattered Foil keeps its homepage Experiences shelf card');
  assert.deepEqual([...discovery.HOME_EXPERIENCE_CARD_EXCLUSIONS], ['yearglass-sanctuary', 'barn-road-chronicles']);
  assert.deepEqual(discovery.getHomeExperienceCards().map(entry => entry.slug).filter(slug => discovery.HOME_EXPERIENCE_CARD_EXCLUSIONS.includes(slug)), [], 'the withdrawn cards are absent from the homepage experience shelf');
  assert.equal(discovery.getHomeExperienceCards().length, registry.getPublishedBySection('experiences').length - 2, 'only the two withdrawn cards leave the homepage shelf');
  const resolved = discovery.getRecentlyPlayedArcadeEntries(['experience-unknown', 'guide-a-local-first-workflow-for-browser-tools', 'experience-coosjoint', 'experience-shattered-foil', 'arcade-pattern-pairs', 'arcade-pattern-pairs']);
  assert.deepEqual(resolved.map(entry => entry.id), ['arcade-pattern-pairs'], 'only unique published Arcade entries can become return links; Experiences are excluded');
  const home = await readFile('dist/index.html', 'utf8');
  assert.ok(!home.includes('New in the Arcade'), 'new-release shelf moved off homepage');

  assert.ok(home.includes('data-home-printables'), 'homepage contains dedicated static printables showcase');
  for (const slug of ['count-and-compare-small-collections', 'acorn-4x4-sudoku', 'logic-grids-three-friends-and-three-snacks']) {
    const sheet = registry.getPublishedBySection('printables').find(entry => entry.slug === slug);
    assert.ok(sheet?.sheetData && sheet.paperSizes.includes('letter') && sheet.paperSizes.includes('a4'), `${slug} is a real published sheet for both sizes`);
    assert.ok(home.includes(`data-printable-slug="${slug}"`) && home.includes(`href="/printables/${slug}/"`));
  }
  assert.ok(home.includes('US Letter / A4') && home.includes('Explore all Printables'));
  assert.ok(home.includes('Count: ● ● ● ● ●'), 'preview includes an authored worksheet prompt');
  assert.ok(home.includes('home-printable__sudoku') && home.includes('home-printable__logic'));
  assert.ok(home.includes('data-editorial-features'));
  assert.ok(home.includes(`data-entry-slug="${discovery.HOME_FEATURED_STUDIO.slug}"`), 'spotlight is the Color Studio card');
  assert.ok(home.includes('href="/studio/"'), 'spotlight links to Color Studio');
  assert.ok(home.includes('href="/experiences/shattered-foil/"'), 'Shattered Foil remains linked from the homepage Experiences shelf');
  // Homepage cleanup: the two withdrawn cards no longer render on `/`, while the
  // primary featured card above them and the December rail below them stay.
  for (const slug of discovery.HOME_EXPERIENCE_CARD_EXCLUSIONS) {
    assert.ok(!home.includes(`href="/experiences/${slug}/"`), `${slug} card is gone from the homepage`);
    const published = registry.getPublishedBySection('experiences').find(entry => entry.slug === slug);
    assert.equal(published?.status, 'published', `${slug} stays published for its own /experiences/ route`);
    const route = await readFile(`dist/experiences/${slug}/index.html`, 'utf8');
    assert.ok(route.includes('href="/experiences/') || route.includes('<h1'), `${slug} still prerenders its own page`);
  }
  assert.ok(home.includes('Explore experience'), 'the featured Color Studio card keeps its action');
  assert.ok(home.includes('December, quietly'), 'the December section below the cards is intact');
  assert.ok(home.includes('data-holiday-surface="home"'), 'the December rail keeps its homepage surface');
  assert.ok(!home.includes('class="home-spotlight__supporting"'), 'the removed supporting shelf leaves no empty column');
  assert.ok(!home.includes('data-recently-played'), 'private history never enters prerendered HTML');
  const arcadeHtml = await readFile('dist/arcade/index.html', 'utf8');
  assert.ok(!arcadeHtml.includes('New in the Arcade'), 'new-release shelf removed from Arcade');
  for(const entry of latest.slice(0,2)) assert.ok(arcadeHtml.includes(`href="/arcade/${entry.slug}/"`));
  assert.ok(!arcadeHtml.includes('flagship-games'));
  assert.ok(!arcadeHtml.includes('data-recently-played'), 'Arcade private history is also absent from prerendered HTML');
  assert.deepEqual(discovery.getRecentlyPlayedArcadeEntries(['experience-shattered-foil','experience-yearglass-sanctuary']), [], 'experience-only history yields no section');
  const privacy = await readFile('dist/privacy/index.html', 'utf8');
  assert.ok(privacy.includes(recent.RECENT_PLAY_KEY));
  console.log('Home discovery checks passed: published features, SSR privacy, six-item MRU/deduplication, malformed/blocked storage, canonical-only resolution and isolated clearing.');
} finally { await server.close(); }
