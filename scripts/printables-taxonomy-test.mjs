import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url)));
const server = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { plannedPrintableLeaves, getProposedPrintableLeaf } = await server.ssrLoadModule('/src/content/printableTaxonomy.ts');
  const { getPublishedBySection } = await server.ssrLoadModule('/src/content/registry.ts');
  const { getPrintableCategories } = await server.ssrLoadModule('/src/content/printableDiscovery.ts');
  assert.deepEqual(plannedPrintableLeaves, plan.categories.map(({ id, collection, slug, name, audiences, teacherFocused }) => ({ id, collection, slug, name, audiences, teacherFocused })));
  const published = getPublishedBySection('printables');
  assert.equal(published.length, 381, 'Teacher batch, empty-category activities, logic-grid expansion and P03 maze batch (29 maze slots)');
  assert.equal(getPrintableCategories().length, 6, 'Legacy discovery must remain intact');
  for (const entry of published.filter(entry => !entry.leafId)) {
    const mapping = plan.existingContentMap.find(e => e.slug === entry.slug);
    assert.ok(mapping, `Missing legacy mapping: ${entry.slug}`);
    assert.equal(mapping.title, entry.title);
    assert.equal(mapping.category, entry.category);
    assert.equal(mapping.sheetType, entry.sheetType);
    assert.equal(getProposedPrintableLeaf(entry.slug)?.id ?? null, mapping.targetCategoryId);
  }
  const { getAvailablePrintableTopics, getPublishedPrintableTopics } = await server.ssrLoadModule('/src/content/printableTopics.ts');
  const topics = getAvailablePrintableTopics();
  assert.equal(topics.flatMap(topic => topic.entries).length, 380);
  assert.equal(getPublishedPrintableTopics().length, 60);
  assert.ok(getPublishedPrintableTopics().filter(topic => topic.teacherFocused).every(topic => topic.entries.length === 20));
  assert.equal(topics.length, 60, 'All planned non-coloring topics now have published activities');
  assert.ok(topics.every(topic => topic.entries.length > 0));
  assert.equal(new Set(topics.flatMap(topic => topic.entries.map(entry => entry.id))).size, 380);
  assert.equal(getAvailablePrintableTopics('Nonexistent collection').length, 0);
  for (const category of getPrintableCategories()) {
    assert.ok(getAvailablePrintableTopics(category.name).every(topic => topic.entries.every(entry => entry.category === category.name)));
  }
  assert.equal(getProposedPrintableLeaf('unknown-leaf'), undefined);
  assert.equal(getProposedPrintableLeaf('__proto__'), undefined);
  assert.equal(getProposedPrintableLeaf('pixel-sail-color-by-number'), undefined);
  console.log('Taxonomy matches plan; 63 legacy records preserved; ten complete teacher hubs contain 200 activities.');
} finally {
  await server.close();
}
