// Independent check of the Planning & Logs completion batch (O02-O05, O06-O08,
// O10). It reads the committed JSON and the production plan directly and does
// not import the generator, so a generator bug cannot hide itself. Run after
// `npm run build` (it inspects the prerendered sheet pages in dist/).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const batch = [
  ...JSON.parse(readFileSync(new URL('../src/content/planning-logs-batch-a.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('../src/content/planning-logs-batch-b.json', import.meta.url), 'utf8')),
];
const starters = JSON.parse(readFileSync(new URL('../src/content/empty-category-printables.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));

const EXPECTED_COUNTS = { O02: 18, O03: 18, O04: 18, O05: 17, O06: 18, O07: 18, O08: 18, O10: 18 };
const LIVE = new Set(['implemented', 'existing-live-reviewed']);

assert.equal(batch.length, 143, 'Planning & Logs batch holds 143 sheets');
for (const [leafId, count] of Object.entries(EXPECTED_COUNTS)) {
  assert.equal(batch.filter(r => r.leafId === leafId).length, count, `${leafId} batch sheet count`);
}
assert.equal(new Set(batch.map(r => r.slug)).size, batch.length, 'batch slugs are unique');
assert.ok(batch.every(r => !starters.some(s => s.slug === r.slug)), 'batch does not duplicate empty-category starter slugs');
assert.equal(new Set(batch.map(r => r.summary)).size, batch.length, 'batch summaries are unique');
assert.equal(new Set(batch.map(r => r.instructions)).size, batch.length, 'batch instructions are unique');
assert.ok(batch.every(r => !/use pencil so this sheet can change/iu.test(r.instructions)), 'no shared boilerplate pencil lead');

const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { isPaperActivity } = await vite.ssrLoadModule('/src/content/paperActivities.ts');
  const { planningLogsPrintables } = await vite.ssrLoadModule('/src/content/planning-logs-batch.ts');
  const { getPublishedPrintableTopics } = await vite.ssrLoadModule('/src/content/printableTopics.ts');
  const { PRINTABLE_LAYOUT_VARIANTS } = await vite.ssrLoadModule('/src/content/schemas.ts');

  assert.equal(planningLogsPrintables.length, batch.length, 'every authored record is registered');

  for (const record of batch) {
    assert.ok(isPaperActivity(record.activity), `${record.slug} activity passes isPaperActivity`);
    const leaf = plan.categories.find(c => c.id === record.leafId);
    assert.ok(leaf, `${record.leafId} exists in the plan`);
    const slot = leaf.activities.find(a => a.id === record.slotId);
    assert.ok(slot, `${record.slotId} is in the plan`);
    assert.equal(slot.slug, record.slug, `${record.slotId} keeps its plan slug`);
    assert.equal(slot.title, record.title, `${record.slotId} keeps its plan title`);
    assert.equal(slot.status, 'implemented', `${record.slotId} is marked implemented`);
    assert.ok(record.summary.length >= 60, `${record.slug} summary length`);
    assert.ok(record.instructions.length >= 80, `${record.slotId} instructions length`);
    assert.equal(record.prompts.length, 2, `${record.slug} prompt count`);
    assert.equal(new Set(record.prompts).size, record.prompts.length, `${record.slug} prompts are unique`);
    for (const prompt of record.prompts) {
      assert.ok(prompt.length >= 25 && prompt.length <= 240, `${record.slug} prompt length: ${prompt.slice(0, 40)}`);
      assert.ok(!record.instructions.includes(prompt), `${record.slug} prompt adds a step instead of restating instructions`);
      assert.ok(prompt.toLowerCase() !== record.title.toLowerCase(), `${record.slug} prompt is not a title echo`);
    }
    assert.ok(record.layout && PRINTABLE_LAYOUT_VARIANTS.includes(record.layout), `${record.slug} declares a registered layout variant`);
    const a = record.activity;
    assert.equal(a.type, 'form', `${record.slug} is a form worksheet`);
    assert.ok(a.sections.length >= 2, `${record.slug} keeps at least two authored grids`);
    assert.ok(a.sections.every(s => s.columns.length >= 2 && s.rows >= 1 && s.rows <= 10 && (!s.labels || s.labels.length === s.rows)), `${record.slug} grids keep label columns aligned with their rows`);

    const entry = planningLogsPrintables.find(e => e.slug === record.slug);
    assert.ok(entry, `${record.slug} is registered`);
    assert.equal(entry.leafId, record.leafId, `${record.slug} leaf`);
    assert.equal(entry.category, 'Planning & Logs', `${record.slug} category`);
    assert.equal(entry.answerKeyAvailable, false, `${record.slug} is open-ended with no answer-key toggle`);
    assert.deepEqual(entry.paperSizes, ['letter', 'a4'], `${record.slug} offers US Letter and A4`);
    assert.deepEqual(entry.sheetData.activity, record.activity, `${record.slug} activity reaches the registered sheet`);
    assert.deepEqual(entry.sheetData.prompts, record.prompts, `${record.slug} prompts reach the registered sheet`);
    assert.equal(entry.sheetData.layout, record.layout, `${record.slug} layout reaches the registered sheet`);
  }

  assert.ok(new Set(batch.map(r => r.layout)).size >= 4, 'the batch spreads across several layout variants');
  assert.equal(new Set(batch.map(r => JSON.stringify(r.activity.sections))).size, batch.length, 'no two batch sheets render the same grid');
  const columnSets = batch.flatMap(r => r.activity.sections.map(s => s.columns.join('|')));
  assert.ok(new Set(columnSets).size >= 30, 'batch grids use job-specific columns rather than one shared set');

  const topics = getPublishedPrintableTopics();
  for (const leafId of Object.keys(EXPECTED_COUNTS)) {
    const leaf = plan.categories.find(c => c.id === leafId);
    assert.equal(leaf.publicationState, 'implemented', `${leafId} publication state`);
    assert.ok(leaf.liveMinimum >= 20, `${leafId} declares a live minimum of at least twenty`);
    assert.equal(leaf.activities.filter(a => LIVE.has(a.status)).length, 20, `${leafId} plan carries 20 live slots`);
    const topic = topics.find(t => t.slug === leaf.slug);
    assert.ok(topic, `${leafId} topic hub is published`);
    assert.equal(topic.entries.length, 20, `${leafId} topic hub publishes 20 sheets`);
    assert.deepEqual(new Set(topic.entries.map(e => e.slug)), new Set(leaf.activities.map(a => a.slug)), `${leafId} topic hub matches the plan slugs`);
  }

  for (const record of batch) {
    const html = readFileSync(new URL(`../dist/printables/${record.slug}/index.html`, import.meta.url), 'utf8');
    assert.ok(html.includes(`https://nocharge.net/printables/${record.slug}/`), `${record.slug} prerendered canonical`);
    assert.ok(html.includes('printable-worksheet'), `${record.slug} prerendered as a worksheet`);
  }

  console.log(`Planning & Logs batch: ${batch.length} authored sheets across ${Object.keys(EXPECTED_COUNTS).length} leaves; every leaf publishes its full 20-sheet plan run.`);
} finally {
  await vite.close();
}
