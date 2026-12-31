import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url)));
const unique = (values, label) => assert.equal(new Set(values).size, values.length, `${label} must be unique`);
assert.equal(plan.categories.length, 60);
assert.equal(plan.collections.length, 6);
assert.equal(plan.categories.filter(c => c.teacherFocused).length, 10);
unique(plan.categories.map(c => c.id), 'category IDs');
unique(plan.categories.map(c => c.slug), 'category slugs');
const activities = plan.categories.flatMap(c => c.activities);
// Every leaf needs at least its slot minimum (20 unless it declares targetActivities). Extra slots are allowed
// without renumbering existing IDs; the plan total follows them. Every leaf declares liveMinimum, the number of
// slots that must be implemented or reviewed as live sheets: a complete leaf's slot target, or a partial leaf's
// current live floor (which can only move up as batches land).
const LIVE_STATUSES = new Set(['implemented', 'existing-live-reviewed']);
const expectedPublicationState = (category) => {
  const live = category.activities.filter(a => LIVE_STATUSES.has(a.status)).length;
  if (category.teacherFocused || live === category.activities.length) return 'implemented';
  return live > 0 ? 'partial-routed' : 'planned-not-routed';
};
const slotTarget = (category) => category.targetActivities ?? 20;
assert.equal(plan.categories.find(c => c.id === 'P03').targetActivities, 30, 'Mazes keeps its seasonal-batch minimum of 30');
assert.equal(activities.length, plan.targetActivities, 'the plan total matches the sum of its leaves');
unique(activities.map(a => a.id), 'activity IDs');
unique(activities.map(a => a.canonicalPath), 'activity paths');
const sources = new Set(plan.sources.map(s => s.id));
for (const collection of plan.collections) assert.equal(plan.categories.filter(c => c.collection === collection.id).length, 10);
for (const category of plan.categories) {
  assert.ok(category.activities.length >= slotTarget(category), `${category.id} has at least ${slotTarget(category)} slots`);
  if (category.liveMinimum !== undefined) {
    const live = category.activities.filter(a => a.status === 'implemented' || a.status === 'existing-live-reviewed').length;
    assert.ok(live >= category.liveMinimum, `${category.id} has at least ${category.liveMinimum} live sheets (found ${live})`);
  }
  assert.ok(plan.collections.some(c => c.id === category.collection));
  assert.ok(category.evidence.every(id => sources.has(id)));
  assert.equal(category.publicationState, expectedPublicationState(category), `${category.id} publication state reflects its live sheets`);
  assert.equal(category.monthlySearchVolume, null);
  for (const activity of category.activities) {
    for (const key of ['title', 'brief', 'format', 'answerPolicy', 'acceptance', 'status']) assert.ok(activity[key]?.length, `${activity.id}: ${key}`);
    assert.match(activity.canonicalPath, /^\/printables\/[a-z0-9-]+\/$/);
  }
}
assert.equal(plan.existingContentMap.length, 63);
unique(plan.existingContentMap.map(e => e.canonicalPath), 'legacy paths');
for (const entry of plan.existingContentMap) {
  const slots = activities.filter(a => a.canonicalPath === entry.canonicalPath);
  assert.equal(slots.length, entry.targetCategoryId ? 1 : 0);
  if (entry.targetCategoryId) assert.ok(plan.categories.find(c => c.id === entry.targetCategoryId).activities.includes(slots[0]));
}
assert.equal(activities.filter(a => a.action === 'retain-and-review').length, 62);
assert.equal(activities.filter(a => a.action === 'create-original').length, 1148);
const implementedNewActivities = activities.filter(a => a.action === 'create-original' && a.status === 'implemented').length;
assert.equal(plan.implementedNewActivities, implementedNewActivities, 'the plan summary matches its implemented original activities');
assert.equal(plan.remainingNewActivities, 1148 - implementedNewActivities, 'the plan summary matches its remaining original activity briefs');
assert.equal(plan.existingContentMap.filter(e => !e.targetCategoryId)[0].slug, 'pixel-sail-color-by-number');
if (process.argv.includes('--write-docs')) {
  let md = `# Activity brief directory\n\nGenerated from \`production-plan.json\` with \`node scripts/validate-printables-plan.mjs --write-docs\`.\n\n1,210 target slots: 62 existing-review slots and 1,148 original activities. ${implementedNewActivities} new activities are implemented; the 74 empty-category starters, teacher batch, P03 maze batch, and the P02 nonogram and W01 word-search batches are included. P03-01 is reviewed and retained; P03-02–30 are original mazes with verified answer paths; P03-21–30 are the Christmas-themed maze batch; the 143 Planning & Logs O02-O05, O06-O08 and O10 slots and the 142 Art & Design A01-A05, A07-A09 slots are the final completion batches. ${1148 - implementedNewActivities} original activities remain as briefs, not finished worksheets. Exactly ten teacher-focused leaves (E01–E10) sit within the 60.\n\n## Research references\n\n`;
  for (const s of plan.sources) md += `- **${s.id}** [${s.title}](${s.url}) — ${s.observation}\n`;
  for (const collection of plan.collections) {
    md += `\n## ${collection.name}\n\n`;
    for (const c of plan.categories.filter(c => c.collection === collection.id)) {
      md += `### ${c.id} — ${c.name}${c.teacherFocused ? ' (teacher-focused)' : ''}\n\nProposed hub: \`${c.path}\` (${c.publicationState}). Audiences: ${c.audiences.join(', ')}. Production priority: ${c.priority}; not a measured SEO rank. Evidence: ${c.evidence.join(', ')} (family observation plus editorial inference).\n\n**Leaf contract:** ${c.objective}\n\n`;
      for (const a of c.activities) md += `#### ${a.id} — ${a.title}\n\n- **Action / status:** ${a.action}; ${a.status}.\n- **Canonical path:** \`${a.canonicalPath}\`.\n- **Audience:** ${c.audiences.join(', ')}.\n- **Task:** ${a.brief}\n- **Format/instructions contract:** ${a.format}. ${c.objective}\n- **Answer guide:** ${a.answerPolicy}.\n- **Acceptance:** ${a.acceptance} All production and print gates in IA-AND-WIREFRAMES.md also apply.\n\n`;
    }
  }
  md += '## Existing URL compatibility ledger\n\n| Existing URL | Target leaf | Decision |\n|---|---|---|\n';
  for (const e of plan.existingContentMap) md += `| ${e.canonicalPath} | ${e.targetCategoryId ?? 'Outside non-coloring rollout'} | ${e.decision} |\n`;
  writeFileSync(new URL('../docs/printables/ACTIVITY-BRIEFS.md', import.meta.url), md);
}
console.log(`Printables plan valid: 6 collections, 60 leaves, 1210 slots, 62 reused + 1148 original slots (${plan.implementedNewActivities} implemented); 63 legacy URLs preserved.`);
