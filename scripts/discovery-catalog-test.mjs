import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const r = await vite.ssrLoadModule('/src/content/registry.ts');
  const t = await vite.ssrLoadModule('/src/content/discoveryTaxonomy.ts');
  const f = await vite.ssrLoadModule('/src/content/gameDiscoveryFacts.ts');
  const arcade = r.getPublishedBySection('arcade');
  const facts = f.getToolGameFacts();
  assert.ok(arcade.length > 0, 'the published Arcade inventory is non-empty');
  assert.equal(facts.length, arcade.length, 'discovery facts cover every published Arcade game');
  assert.equal(new Set(facts.map(game => game.href)).size, facts.length, 'every Arcade discovery fact has a unique canonical route');
  assert.deepEqual(new Set(facts.filter(game => game.section === 'arcade').map(game => game.slug)), new Set(arcade.map(game => game.slug)));
  for (const game of facts) {
    assert.ok(r.getPublishedEntries().some(entry => entry.slug === game.slug));
    assert.ok(game.href.startsWith(`/${game.section}/`));
    assert.ok(!(game.roundMinutes === null && f.matchesGame(game, { minutes: '5' })));
    for (const players of ['solo', 'pass-and-play']) assert.equal(f.matchesGame(game, { players }), game.players === players);
    for (const pace of ['timed', 'untimed']) assert.equal(f.matchesGame(game, { pace }), game.pressure === pace);
    for (const progress of ['single-session', 'local-records', 'local-save']) assert.equal(f.matchesGame(game, { progress }), game.progress === progress);
    for (const input of ['keyboard', 'pointer', 'touch']) assert.equal(f.matchesGame(game, { input }), game.inputs.includes(input));
  }
  assert.deepEqual(facts.filter(game => game.pressure === 'timed').map(game => [game.slug, game.roundMinutes]).sort(), [['sum-sprint', 1], ['word-tile-rush', 1.5]]);
  assert.deepEqual(facts.filter(game => game.progress === 'local-records').map(game => game.slug).sort(), ['nonogram', 'twenty-forty-eight']);
  assert.ok(facts.every(game => game.section === 'arcade' && game.href.startsWith('/arcade/')));
  const experiences = r.getPublishedBySection('experiences');
  assert.ok(experiences.length > 0, 'the published Experience catalog is non-empty');
  assert.equal(new Set(experiences.map(entry => entry.slug)).size, experiences.length, 'published Experience slugs are unique');
  assert.deepEqual(f.getToolGameFacts(experiences), [], 'no Experience is eligible, including HTML5 demos');
  for (const entry of experiences) {
    assert.ok(!arcade.some(game => game.slug === entry.slug));
    assert.equal(r.getPublishedBySlug('arcade', entry.slug), undefined);
    assert.equal(r.getPublishedBySlug('experiences', entry.slug)?.id, entry.id);
  }
  assert.deepEqual(r.getFacets(undefined, 'arcade').sections.map(section => [section.id, section.count]), [['arcade', arcade.length]]);
  assert.deepEqual(r.getFacets(undefined, 'experiences').sections.map(section => [section.id, section.count]), [['experiences', experiences.length]]);
  assert.deepEqual(facts.filter(game => f.matchesGame(game, { minutes: '5', pace: 'untimed' })), []);
  assert.equal(facts.filter(game => f.matchesGame(game, { minutes: '1' })).length, 1);
  // Every rotating shortlist member is reachable, without duplicates in a spin.
  const seen = new Set();
  for (let offset = 0; offset < facts.length; offset++) {
    const shown = Array.from({ length: 3 }, (_, index) => facts[(offset + index) % facts.length].slug);
    assert.equal(new Set(shown).size, 3);
    shown.forEach(slug => seen.add(slug));
  }
  assert.equal(seen.size, facts.length, 'the rotating shortlist reaches every published Arcade game');
  const categories = arcade.map(game => game.category);
  for (const category of categories) {
    assert.ok(t.resolveCategory(t.categorySlug(category), categories), `old slug: ${category}`);
    assert.ok(t.resolveCategory(t.categorySlug(t.categoryLabel(category)), categories), `display slug: ${category}`);
  }
  for (const [old, label] of [['Spatial Puzzles', 'Spatial puzzle'], ['Word', 'Word puzzle'], ['Pass & Play', 'Pass & Play strategy']]) {
    assert.ok(t.categoryMatches(old, label));
    assert.ok(t.categoryMatches(label, old));
  }
  for (const [old, label] of [['Sudoku', 'sudoku'], ['level-design', 'level design'], ['words', 'word puzzle'], ['printables', 'printable'], ['spatial reasoning', 'spatial']]) {
    assert.ok(t.tagMatches([old], label));
    assert.ok(t.tagMatches([label], old));
  }
  const facets = r.getFacets();
  assert.equal(new Set(facets.categories.map(value => value.toLowerCase())).size, facets.categories.length);
  const grouped = t.groupedTags(r.getPublishedEntries().flatMap(entry => entry.tags));
  const all = grouped.flatMap(group => group.tags);
  assert.equal(new Set(all.map(value => value.toLowerCase())).size, all.length);
  for (const [label, tags] of [['Players & sharing', ['single player', 'pass and play']], ['Pacing', ['timed', 'untimed']], ['Progress & storage', ['local records', 'single session']]]) {
    for (const tag of tags) assert.ok(grouped.find(group => group.label === label).tags.includes(tag));
  }
  const sum = await readFile('src/modules/arcade/SumSprint.tsx', 'utf8');
  const rush = await readFile('src/modules/arcade/phase4c-engines.ts', 'utf8');
  assert.ok(sum.includes('useState(60)'));
  assert.ok(rush.includes('seconds: 90'));
  const html = await readFile('dist/discover/index.html', 'utf8');
  for (const label of ['Genres &amp; topics', 'Players &amp; sharing', 'Pacing', 'Progress &amp; storage']) assert.ok(html.includes(label), label);
  console.log(`PASS discovery taxonomy, legacy category/value compatibility, ${facts.length}-entry picker coverage and exact filter combinations`);
} finally { await vite.close(); }
