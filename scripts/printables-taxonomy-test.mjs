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
  assert.ok(published.length > 0, 'the published printable registry is non-empty');
  assert.equal(new Set(published.map(entry => entry.slug)).size, published.length, 'published printable slugs are unique');
  assert.equal(getPrintableCategories().reduce((total, category) => total + category.entries.length, 0), published.length, 'printable categories account for every published sheet');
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
  const publishedTopics = getPublishedPrintableTopics();
  const topicEntries = topics.flatMap(topic => topic.entries);
  assert.ok(topics.length > 0, 'the printable topic directory retains published leaves');
  assert.equal(topics.length, plannedPrintableLeaves.length, 'every planned non-coloring leaf has a published topic hub');
  assert.equal(publishedTopics.length, topics.length, 'every available topic hub contains published activities');
  assert.ok(topicEntries.length > 0, 'published topic hubs contain sheets');
  assert.ok(topics.every(topic => topic.entries.length > 0));
  assert.equal(new Set(topicEntries.map(entry => entry.id)).size, topicEntries.length, 'topic sheet IDs are unique across hubs');
  const plannedTeacherLeaves = new Map(plan.categories.filter(category => category.teacherFocused).map(category => [category.slug, category.targetActivities ?? 20]));
  const teacherTopics = publishedTopics.filter(topic => topic.teacherFocused);
  for (const topic of teacherTopics) {
    assert.ok(topic.entries.length >= plannedTeacherLeaves.get(topic.slug), `${topic.slug} meets its planned teacher-hub minimum`);
  }
  for (const category of plan.categories.filter(c => c.liveMinimum !== undefined)) {
    const topic = publishedTopics.find(t => t.slug === category.slug);
    assert.ok(topic && topic.entries.length >= category.liveMinimum, `${category.slug} publishes its ${category.liveMinimum} live sheets`);
  }
  const teacherActivityCount = teacherTopics.reduce((total, topic) => total + topic.entries.length, 0);
  assert.equal(getAvailablePrintableTopics('Nonexistent collection').length, 0);
  for (const category of getPrintableCategories()) {
    assert.ok(getAvailablePrintableTopics(category.name).every(topic => topic.entries.every(entry => entry.category === category.name)));
  }
  assert.equal(getProposedPrintableLeaf('unknown-leaf'), undefined);
  assert.equal(getProposedPrintableLeaf('__proto__'), undefined);
  assert.equal(getProposedPrintableLeaf('pixel-sail-color-by-number'), undefined);
  console.log(`Taxonomy matches plan; ${plan.existingContentMap.length} legacy records preserved; ${teacherTopics.length} teacher hubs contain ${teacherActivityCount} activities.`);
} finally {
  await server.close();
}
