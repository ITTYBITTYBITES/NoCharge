import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const taxonomy = await vite.ssrLoadModule('/src/content/discoveryTaxonomy.ts');
  const { resolveFacet, tagFilterHref } = await vite.ssrLoadModule('/src/content/directoryFilters.ts');
  const { arcadePlayMode } = await vite.ssrLoadModule('/src/content/arcadeDiscovery.ts');
  const sections = ['arcade', 'printables', 'tools', 'guides', 'experiences'];
  let checked = 0;
  for (const section of sections) {
    const entries = registry.getPublishedBySection(section);
    const tags = taxonomy.uniqueLabels(entries.flatMap(entry => [...entry.tags]), taxonomy.tagLabel);
    const categories = taxonomy.uniqueLabels(entries.map(entry => entry.category), taxonomy.categoryLabel);
    const slugOwners = new Map();
    for (const label of tags) {
      const slug = taxonomy.categorySlug(label);
      if (slug) { assert.ok(!slugOwners.has(slug), `${section}: ambiguous tag slug ${slug}`); slugOwners.set(slug, label); }
      assert.equal(resolveFacet(label, tags, 'tag'), label);
      assert.ok(entries.some(entry => taxonomy.tagMatches(entry.tags, label)), `${section}: no matches for ${label}`);
    }
    for (const label of categories) assert.equal(resolveFacet(label, categories, 'category'), label);
    assert.equal(resolveFacet('made-up-secret-value', tags, 'tag'), 'all');
    for (const entry of entries) {
      for (const tag of taxonomy.uniqueLabels(entry.tags.slice(0, 3), taxonomy.tagLabel)) {
        const href = tagFilterHref(section, tag);
        const parsed = new URL(href, 'https://nocharge.test');
        if (section === 'printables' && ['a4', 'us letter'].includes(tag.toLowerCase())) {
          assert.equal(parsed.pathname, '/guides/printing-browser-sheets-on-letter-and-a4/');
          assert.ok(registry.getPublishedBySlug('guides', 'printing-browser-sheets-on-letter-and-a4'));
        } else {
          assert.equal(parsed.pathname, `/${section}/`);
          const resolved = resolveFacet(parsed.searchParams.get('tag'), tags, 'tag');
          assert.notEqual(resolved, 'all', `${entry.slug} tag ${tag} resolves`);
          assert.ok(entries.some(candidate => taxonomy.tagMatches(candidate.tags, resolved)), `${href} is nonempty`);
          assert.ok(taxonomy.tagMatches(entry.tags, resolved), `${entry.slug} belongs to ${href}`);
        }
        checked++;
      }
    }
  }
  assert.equal(resolveFacet('puzzles', ['puzzle'], 'tag'), 'puzzle');
  assert.equal(resolveFacet('puzzle', ['puzzle'], 'tag'), 'puzzle');
  assert.ok(registry.getPublishedBySection('arcade').some(entry => arcadePlayMode(entry) === '2-Player Pass & Play'));
  const html = await readFile('dist/index.html', 'utf8');
  assert.match(html, /class="catalog-card__tags"/u);
  assert.match(html, /class="catalog-card__tags"[^>]*>\s*<a /u, 'SSR emits real links');
  assert.ok(!/<a\b[^>]*>(?:(?!<\/a>)[^])*?<a\b/u.test(html.match(/<article class="catalog-card[^]*?<\/article>/u)?.[0] ?? ''), 'card anchors are siblings');
  console.log(`PASS ${checked} published card tag destinations, aliases, categories, and SSR sibling links`);
} finally { await vite.close(); }
