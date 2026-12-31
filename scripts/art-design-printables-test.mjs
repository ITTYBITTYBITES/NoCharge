// Independent verification for the Art & Design completion batch (A01-A05,
// A07-A09). Reads only the committed batch JSON and production-plan.json —
// never the generator — then re-verifies the published registry, topic hubs,
// and prerendered detail pages via SSR + build output.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const records = [
  ...JSON.parse(readFileSync(new URL('../src/content/art-design-batch-a.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('../src/content/art-design-batch-b.json', import.meta.url), 'utf8')),
];

const EXPECTED = { A01: 18, A02: 18, A03: 18, A04: 18, A05: 17, A07: 18, A08: 18, A09: 17 };
assert.equal(records.length, 142, 'Art & Design completion batch holds exactly 142 sheets');
assert.equal(new Set(records.map(r => r.slug)).size, 142, 'batch slugs are unique');
assert.equal(new Set(records.map(r => r.slotId)).size, 142, 'batch slot IDs are unique');
assert.equal(new Set(records.map(r => r.summary)).size, 142, 'batch summaries are unique');
assert.equal(new Set(records.map(r => r.instructions)).size, 142, 'batch instructions are unique');
assert.equal(new Set(records.map(r => JSON.stringify(r.activity))).size, 142, 'batch activities are unique');
assert.equal(plan.implementedNewActivities, 1148, 'plan counter: every original activity implemented');
assert.equal(plan.remainingNewActivities, 0, 'plan counter: nothing remaining');

const server = await createServer({ appType: 'custom', logLevel: 'error', server: { middlewareMode: true } });
try {
  const { artDesignPrintables } = await server.ssrLoadModule('/src/content/art-design-batch.ts');
  const { isPaperActivity } = await server.ssrLoadModule('/src/content/paperActivities.ts');
  const { getPublishedPrintableTopics } = await server.ssrLoadModule('/src/content/printableTopics.ts');
  const { PRINTABLE_LAYOUT_VARIANTS } = await server.ssrLoadModule('/src/content/schemas.ts');
  const site = await server.ssrLoadModule('/src/site.ts');

  assert.equal(artDesignPrintables.length, 142, 'mapper registers all batch sheets');
  const layouts = new Set(records.map(r => r.layout));
  assert.ok(records.every(r => PRINTABLE_LAYOUT_VARIANTS.includes(r.layout)), 'every layout is a registered variant');
  assert.ok(layouts.size >= 4, 'batch rows intentionally vary layout (template-only, no per-sheet branch)');

  const bySlug = new Map(artDesignPrintables.map(e => [e.slug, e]));
  const columnSets = new Set();
  const grids = new Set();
  for (const record of records) {
    const leaf = plan.categories.find(c => c.id === record.leafId);
    assert.ok(leaf, `${record.slotId} leaf ${record.leafId} exists in the plan`);
    assert.equal(leaf.publicationState, 'implemented', `${record.leafId} leaf is fully implemented`);
    assert.equal(leaf.liveMinimum, 20, `${record.leafId} leaf floor is 20 live sheets`);
    const planned = leaf.activities.find(a => a.id === record.slotId);
    assert.ok(planned, `${record.slotId} exists in the plan`);
    assert.equal(planned.status, 'implemented', `${record.slotId} plan slot flipped to implemented`);
    assert.equal(planned.slug, record.slug, `${record.slotId} uses the exact planned slug`);
    assert.equal(planned.title, record.title, `${record.slotId} uses the exact planned title`);
    assert.equal(planned.action, 'create-original', `${record.slotId} is an original slot`);

    const entry = bySlug.get(record.slug);
    assert.ok(entry, `${record.slug} is registered`);
    assert.equal(entry.title, record.title);
    assert.equal(entry.leafId, record.leafId, `${record.slug} is assigned to ${record.leafId}`);
    assert.equal(entry.category, 'Art & Design');
    assert.deepEqual(entry.paperSizes, ['letter', 'a4']);
    assert.equal(entry.orientation, 'portrait');
    assert.ok(record.summary.length >= 60, `${record.slug} summary is substantial`);
    assert.ok(record.instructions.length >= 80, `${record.slug} instructions are substantial`);
    assert.equal(record.prompts.length, 2, `${record.slug} carries exactly two prompts`);
    assert.equal(new Set(record.prompts).size, 2, `${record.slug} prompts are distinct`);
    for (const prompt of record.prompts) {
      assert.ok(prompt.length >= 25 && prompt.length <= 240, `${record.slug} prompt length`);
      assert.ok(!record.instructions.includes(prompt), `${record.slug} prompt adds a step instead of restating instructions`);
    }
    assert.ok(isPaperActivity(record.activity), `${record.slug} activity passes the publication shape gates`);
    assert.deepEqual(entry.sheetData.activity, record.activity, `${record.slug} renders the authored activity without alteration`);
    assert.ok(site.prerenderPaths.includes(`/printables/${record.slug}/`), `${record.slug} has a prerendered detail route`);
    assert.ok(site.indexablePaths.includes(`/printables/${record.slug}/`), `${record.slug} is indexable`);

    const a = record.activity;
    if (a.type === 'form') {
      assert.ok(a.sections.length >= 2, `${record.slug} form has at least two sections`);
      for (const section of a.sections) {
        assert.ok(section.columns.length >= 2 && section.columns.length <= 7, `${record.slug} form column count`);
        assert.ok(section.rows >= 1 && section.rows <= 10, `${record.slug} form row count`);
        columnSets.add(section.columns.join('|'));
        grids.add(JSON.stringify(section));
      }
    } else if (a.type === 'panels') {
      assert.ok(a.captions.length >= 3 && a.captions.length <= 6, `${record.slug} panel count`);
      assert.equal(new Set(a.captions).size, a.captions.length, `${record.slug} captions are unique (React keys)`);
      grids.add(JSON.stringify(a));
    } else {
      assert.equal(a.type, 'workspace', `${record.slug} activity type`);
      assert.ok(['square', 'coordinate', 'dots', 'ruled', 'cornell', 'handwriting'].includes(a.style), `${record.slug} workspace style`);
      grids.add(JSON.stringify(a));
    }
  }
  assert.ok(grids.size >= 30, 'batch activities are not one stamped template');
  for (const [leafId, count] of Object.entries(EXPECTED)) {
    assert.equal(artDesignPrintables.filter(e => e.leafId === leafId).length, count, `${leafId} batch sheet count`);
    const leaf = plan.categories.find(c => c.id === leafId);
    const topic = getPublishedPrintableTopics().find(t => t.id === leafId);
    assert.ok(topic, `${leafId} topic hub is published`);
    assert.equal(topic.entries.length, 20, `${leafId} hub publishes 20 sheets`);
    assert.deepEqual(
      new Set(topic.entries.map(e => e.slug)),
      new Set(leaf.activities.map(a => a.slug)),
      `${leafId} hub matches the plan slug set exactly`,
    );
  }
  // Prerendered HTML (requires `npm run build` first).
  for (const record of records) {
    const htmlPath = new URL(`../dist/printables/${record.slug}/index.html`, import.meta.url);
    assert.ok(existsSync(htmlPath), `dist output exists for ${record.slug} (run npm run build)`);
    const html = readFileSync(htmlPath, 'utf8');
    assert.ok(html.includes(`https://nocharge.net/printables/${record.slug}/`), `${record.slug} prerender carries its canonical URL`);
    assert.ok(html.includes('printable-worksheet'), `${record.slug} prerender renders the printable worksheet`);
  }
  console.log(`PASS art-design-printables-test: ${records.length} sheets across ${Object.keys(EXPECTED).length} leaves; hubs publish 20 each.`);
} finally {
  await server.close();
}
