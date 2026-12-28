// Independent check of the A06, T03, T04 and W08 leaf expansion. It reads the committed JSON and the
// production plan directly and does not import the generator, so a generator bug cannot hide itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const batch = JSON.parse(readFileSync(new URL('../src/content/leaf-expansion-batch.json', import.meta.url), 'utf8'));
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const FAMILIES = ['A06', 'T03', 'T04', 'W08'];
const LIVE = new Set(['implemented', 'existing-live-reviewed']);

assert.equal(batch.length, 76, 'batch holds 19 new sheets per leaf');

// Validate every payload with the production paper-activity validator, so a shape the renderer cannot draw fails here.
const viteServer = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
let isPaperActivity;
try {
  ({ isPaperActivity } = await viteServer.ssrLoadModule('/src/content/paperActivities.ts'));
} finally {
  await viteServer.close();
}
for (const sheet of batch) {
  assert.ok(isPaperActivity(sheet.activity), `${sheet.slug} activity passes isPaperActivity`);
  if (sheet.vocabulary !== undefined) {
    assert.ok(Array.isArray(sheet.vocabulary) && sheet.vocabulary.length >= 1 && sheet.vocabulary.length <= 12, `${sheet.slug} vocabulary count`);
    for (const entry of sheet.vocabulary) {
      assert.ok(typeof entry.term === 'string' && entry.term.trim().length > 0 && entry.term.length <= 40, `${sheet.slug} vocabulary term`);
      assert.ok(typeof entry.definition === 'string' && entry.definition.trim().length >= 20 && entry.definition.length <= 240, `${sheet.slug} vocabulary definition`);
    }
  }
}

for (const family of FAMILIES) {
  const leaf = plan.categories.find(category => category.id === family);
  assert.ok(leaf, `${family} exists in the plan`);
  assert.ok(leaf.liveMinimum >= 20, `${family} requires at least 20 live sheets`);
  const live = leaf.activities.filter(activity => LIVE.has(activity.status));
  assert.ok(live.length >= 20, `${family} has ${live.length} live plan entries`);
  assert.equal(leaf.publicationState, 'partial-not-routed', `${family} publication state`);

  const mine = batch.filter(record => record.slotId.startsWith(`${family}-`));
  assert.equal(mine.length, 19, `${family} has 19 authored sheets`);

  for (const sheet of mine) {
    const slot = leaf.activities.find(activity => activity.id === sheet.slotId);
    assert.ok(slot, `${sheet.slotId} is in the plan`);
    assert.equal(slot.slug, sheet.slug, `${sheet.slotId} keeps its plan slug`);
    assert.equal(slot.status, 'implemented', `${sheet.slotId} is marked implemented`);
    assert.ok(sheet.summary.length >= 60, `${sheet.slug} summary length`);
    assert.ok(sheet.instructions.length >= 80, `${sheet.slug} instructions length`);
    assert.ok(sheet.prompts.length >= 3 && sheet.prompts.length <= 6, `${sheet.slug} prompt count`);
    assert.equal(new Set(sheet.prompts).size, sheet.prompts.length, `${sheet.slug} prompts are unique`);
    for (const prompt of sheet.prompts) {
      assert.ok(prompt.length >= 25 && prompt.length <= 240, `${sheet.slug} prompt length: ${prompt.slice(0, 40)}`);
      assert.ok(prompt.toLowerCase() !== sheet.title.toLowerCase(), `${sheet.slug} prompt is not a title echo`);
      assert.ok(!/write your idea here/i.test(prompt), `${sheet.slug} has no filler prompt`);
    }
    const a = sheet.activity;
    if (family === 'T03') {
      assert.equal(a.type, 'fleet-grid', `${sheet.slug} fleet activity`);
      assert.ok(a.size >= 5 && a.size <= 10, `${sheet.slug} board size`);
      assert.ok([1, 2].includes(a.boards), `${sheet.slug} board count`);
      assert.ok(a.ships.length >= 1 && a.ships.length <= 6, `${sheet.slug} ship count`);
      assert.equal(new Set(a.ships.map(ship => ship.name)).size, a.ships.length, `${sheet.slug} ship names are unique`);
      for (const ship of a.ships) assert.ok(ship.length >= 2 && ship.length <= a.size, `${sheet.slug} ship ${ship.name} fits the board`);
      const cells = a.ships.reduce((sum, ship) => sum + ship.length, 0);
      assert.ok(cells <= Math.floor(a.size * a.size / 2), `${sheet.slug} fleet covers at most half the grid`);
      assert.ok(a.trackerRows >= 0 && a.trackerRows <= 24, `${sheet.slug} tracker rows`);
      assert.ok(a.legend.length >= 1 && a.legend.length <= 6, `${sheet.slug} legend`);
      assert.equal(sheet.sheetType, 'battleship', `${sheet.slug} sheet type`);
    } else if (family === 'T04') {
      assert.equal(a.type, 'letter-bank', `${sheet.slug} letter bank`);
      const sum = a.blankGroups.reduce((total, n) => total + n, 0);
      assert.ok(sum <= 24 && a.blankGroups.every(n => n >= 1 && n <= 12), `${sheet.slug} blank groups`);
      assert.ok(a.missMarkers >= 3 && a.missMarkers <= 10, `${sheet.slug} miss markers`);
      assert.ok(a.rounds >= 1 && a.rounds <= 8, `${sheet.slug} rounds`);
      const keeper = sheet.prompts.find(prompt => prompt.startsWith('Keeper examples (pick one): '));
      assert.ok(keeper, `${sheet.slug} lists keeper examples`);
      const words = keeper.replace('Keeper examples (pick one): ', '').replace(/\.$/, '').split(', ');
      assert.ok(words.length >= 3, `${sheet.slug} has at least three examples`);
      for (const word of words) {
        const lengths = word.split(' ').map(part => part.length);
        assert.deepEqual(lengths, a.blankGroups, `${sheet.slug}: "${word}" fits the blank groups`);
      }
      assert.equal(sheet.sheetType, 'hangman', `${sheet.slug} sheet type`);
    } else if (family === 'A06') {
      if (a.type === 'panels') {
        assert.ok([1, 2, 3].includes(a.columns), `${sheet.slug} panel columns`);
        assert.ok(a.captions.length >= 3 && a.captions.length <= 6, `${sheet.slug} panel count`);
      } else {
        assert.equal(a.type, 'workspace', `${sheet.slug} drawing activity`);
        assert.ok(['square', 'dots', 'ruled', 'handwriting', 'cornell', 'coordinate'].includes(a.style), `${sheet.slug} workspace style`);
      }
      assert.equal(sheet.sheetType, 'worksheet', `${sheet.slug} sheet type`);
    } else if (family === 'W08') {
      if (a.type === 'form') {
        assert.ok(a.sections.length >= 1 && a.sections.length <= 4, `${sheet.slug} sections`);
        for (const section of a.sections) {
          assert.ok(section.columns.length >= 1 && section.columns.length <= 7, `${sheet.slug} columns`);
          assert.ok(section.rows >= 1 && section.rows <= 10, `${sheet.slug} rows`);
          if (section.labels) assert.equal(section.labels.length, section.rows, `${sheet.slug} labels match rows`);
        }
      } else {
        assert.equal(a.type, 'workspace', `${sheet.slug} poetry activity`);
      }
      assert.ok(Array.isArray(sheet.vocabulary) && sheet.vocabulary.length >= 1, `${sheet.slug} has a syllable or rhyme guide`);
      assert.equal(sheet.sheetType, 'worksheet', `${sheet.slug} sheet type`);
    }
  }
}

// Across each family, identical prompt text may appear on no more than two sheets.
for (const family of FAMILIES) {
  const counts = new Map();
  for (const sheet of batch.filter(record => record.slotId.startsWith(`${family}-`))) {
    for (const prompt of sheet.prompts) counts.set(prompt, (counts.get(prompt) ?? 0) + 1);
  }
  const repeated = [...counts].filter(([, count]) => count > 2);
  assert.equal(repeated.length, 0, `${family} repeats prompt text across sheets: ${repeated.map(([p]) => p.slice(0, 40)).join(' | ')}`);
}

console.log(`leaf expansion test passed: ${batch.length} sheets across ${FAMILIES.join(', ')}; each leaf has 20 live plan entries`);
