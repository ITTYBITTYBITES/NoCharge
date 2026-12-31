// Generates src/content/art-design-batch-a.json (A01-A04) and
// art-design-batch-b.json (A05, A07, A08, A09) — sharded so each manualChunk
// in vite.config.ts stays inside the 500 kB bundle budget: the Art & Design
// completion batch from docs/printables/production-plan.json.
//
// Slots are selected by plan slot number (A01-03..20, A02-03..20, A03-03..20,
// A04-03..20, A05-03..19, A07-03..20, A08-03..20, A09-03..19 = 142 sheets), so
// re-running after the plan flips those activities to `implemented` still
// reproduces the identical file. Slugs and titles always come from the plan;
// summaries, instructions, prompts, and layout/activity variants are authored
// per leaf format below and rotated deterministically by slot index.
//
// Usage: node scripts/generate-art-design-batch.mjs [--check]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const outPaths = {
  a: new URL('../src/content/art-design-batch-a.json', import.meta.url),
  b: new URL('../src/content/art-design-batch-b.json', import.meta.url),
};
const A_LEAVES = new Set(['A01', 'A02', 'A03', 'A04']);

const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const fill = (template, brief) => template.replaceAll('{brief}', lc(brief)).replaceAll('{Brief}', brief);
const LAYOUTS = ['matrix', 'timeline', 'itinerary', 'table', 'agenda', 'checklist', 'ledger', 'inventory'];

const workspace = (style, caption, sample) => sample
  ? { type: 'workspace', style, caption, sample }
  : { type: 'workspace', style, caption };

const graphStyle = (brief) => /first-quadrant|coordinate|polar|logarithmic|three-axis|plotting/i.test(brief) ? 'coordinate' : 'square';
const linedStyle = (brief) => /lecture|observation|claim|interview|vocabulary|margin|source/i.test(brief) ? 'cornell' : 'ruled';

function handwritingSample(brief) {
  const b = brief.toLowerCase();
  if (b.includes('tall letters')) return 'b b b|d d d|l l l|k k k';
  if (b.includes('descending letters')) return 'g g g|y y y|p p p|q q q';
  if (b.includes('uppercase straight')) return 'E E E|F F F|H H H|I I I';
  if (b.includes('uppercase curved')) return 'C C C|O O O|S S S|G G G';
  if (b.includes('size comparison')) return 'a A a A|e E e E|m M m M|s S s S';
  if (b.includes('word spacing')) return 'the cat sat|a dog ran|we can go|I see it';
  if (b.includes('baseline')) return 'm m m m|n n n n|u u u u|w w w w';
  if (b.includes('short sentence')) return 'The cat sat.|Jo can run.|We go home.|I like it.';
  if (b.includes('personal word list')) return 'hope|kind|slow|bright';
  if (b.includes('punctuation')) return 'Stop. Go?|Yes, wait.|Look - there.|Now!';
  if (b.includes('cursive joining introduction')) return 'a n|o n|i m|u m';
  if (b.includes('small letter joins')) return 'am an|em en|im in|om on';
  if (b.includes('tall letter joins')) return 'al an|el en|il in|ol on';
  if (b.includes('descending joins')) return 'ag ag|eg eg|ig ig|og og';
  if (b.includes('short word copying')) return 'cat|dog|sun|run';
  if (b.includes('compare two')) return 'print a / joined a|print g / joined g|print t / joined t';
  if (b.includes('self-check')) return 'line one|line two|line three|line four';
  if (b.includes('short note')) return 'Thank you.|See you soon.|With care,|Sam';
  return 'a a a|e e e|m m m|s s s';
}

function panelsActivity(presets, brief, slot) {
  const preset = presets[slot % presets.length];
  return {
    type: 'panels',
    captions: preset.captions.map((caption, index) => index === 0 ? `${brief}: ${lc(caption)}` : caption),
    columns: preset.captions.length === 3 ? 1 : 2,
  };
}

// --- Per-leaf authoring -----------------------------------------------------
// summaries/instructions: 3 rotated templates each (brief is interpolated, so
// every sheet's text is unique). prompts: 6 rotated pairs that add a step
// rather than restating the instructions. activities: workspace/panel/form
// builders rotated by slot index; captions carry the brief, so no two sheets
// render the identical activity.

const LEAF_CONFIG = {
  A01: {
    summaries: [
      'A relative-unit graph workspace for {brief}, with numbered margins for describing positions and checking equal steps.',
      'Coordinate and grid practice for {brief}: sketch lightly, label the axes or margins, and verify any real measurement with a ruler.',
      'A reusable graph-paper surface for {brief} that keeps construction honest without claiming printed cells are calibrated.',
    ],
    instructions: [
      'Use the numbered margins to describe positions or sketch a shape for {brief}. Treat every printed step as one relative unit, not a physical measurement; if you measure a drawing, choose your own scale and verify it with a real ruler. Sketch lightly first, label axes or margins once the shape reads clearly, and leave room to correct one point instead of redrawing the whole page.',
      'For {brief}, start from a reference point and keep equal steps consistent across the grid. Add coordinates or margin numbers only after the shape is recognizable, then check one position by counting steps from the origin or margin. Printed cells do not claim a physical measurement, and no curriculum or grade-level claim is made.',
      'Work on {brief} in pencil: plot or sketch the main structure first, darken final lines last, and write the unit or scale you chose in the margin. If a line drifts, mark the reference point that went wrong and repair from there. Print at a readable size; verify real-world measurements with a ruler.',
    ],
    promptPairs: [
      ['Name the unit for this page before you draw anything.', 'Mark one point you can describe in coordinates.'],
      ['Sketch in pencil first; darken only the final lines.', 'Write what each axis or margin means.'],
      ['Check equal steps before trusting a shape.', 'Circle the cell or point you used as a reference.'],
      ['Add labels after the drawing reads clearly.', 'Note one measurement you verified with a ruler.'],
      ['Leave a margin for corrections instead of erasing hard.', 'Describe the same shape in words and coordinates.'],
      ['Test the page at arm\'s length for clutter.', 'Write one change you would make on a redraw.'],
    ],
    captions: [
      '{Brief} — use the numbered grid as a relative-unit workspace.',
      '{Brief} — sketch lightly first; add labels only after the shape reads clearly.',
      '{Brief} — keep one consistent scale across the whole page.',
    ],
    activity(brief, slot) { return workspace(graphStyle(brief), fill(this.captions[slot % this.captions.length], brief)); },
  },
  A02: {
    summaries: [
      'An open dot-grid workspace for {brief}, where spacing is a relative unit for sketching, planning, and revision.',
      'Sketch {brief} from dot to dot: thumbnails first, legends second, and one deliberate revision before the page is finished.',
      'A flexible dot paper surface for {brief} that supports diagrams, thumbnails, maps, and notes without forcing a rigid grid.',
    ],
    instructions: [
      'Choose a starting dot and keep a consistent relative spacing while you work on {brief}. Dot spacing is not a calibrated measurement. Begin with a light thumbnail, add a legend or project notes only for symbols you actually use, and finish by revising one detail instead of decorating the whole page.',
      'For {brief}, connect dots to test proportion before adding curves or labels. Keep one area blank for corrections, number the steps in drawing order, and compare a second thumbnails beside the first if the page allows. Add headings last so the sketch, not the title, carries the idea.',
      'Use this dot workspace for {brief} by starting small: one thumbnail, one decision, one revision. Invent symbols sparingly and define each in a tiny legend. If measuring a real object, choose your own scale and check it with a ruler; the dots alone make no measurement claim.',
    ],
    promptPairs: [
      ['Choose one starting dot and say why.', 'Connect three dots before adding curves.'],
      ['Keep a legend for every symbol you invent.', 'Leave one blank area to catch mistakes early.'],
      ['Sketch the smallest thumbnail first.', 'Number the steps in the order you drew them.'],
      ['Compare two versions side by side.', 'Write what changed between drafts.'],
      ['Use the dots to test spacing, not decoration.', 'Mark the point where your eye lands first.'],
      ['Add headings only after the sketch works.', 'Note one revision you can finish in two minutes.'],
    ],
    captions: [
      '{Brief} — connect or sketch from dot to dot; spacing is a relative unit.',
      '{Brief} — start with a light thumbnail before committing to darker lines.',
      '{Brief} — add a small legend for any symbols you invent.',
    ],
    activity(brief, slot) { return workspace('dots', fill(this.captions[slot % this.captions.length], brief)); },
  },
  A03: {
    summaries: [
      'A ruled note workspace for {brief}, with headings first and scannable lines for facts, questions, and next actions.',
      'Organize {brief} on ruled lines: capture the main material, park questions in the margin, and end with a one-line summary.',
      'A practical lined sheet for {brief} that separates observation, evidence, and follow-up before the details blur together.',
    ],
    instructions: [
      'Write a topic and date if useful, then shape this page around {brief}. Capture ideas in the main ruled area, park questions or decisions where they can be found again, and finish with a one-line summary or next action. Leave private details off shared copies, and print at a readable size.',
      'For {brief}, put headings down before notes so the page stays scannable later. Keep quotes brief and attributed, put your own response beside them, and mark anything unverified with a check action. If a cue-and-summary layout helps, questions belong at the left and explanation in the main area.',
      'Use these ruled lines for {brief} by separating fact, response, and follow-up as you write. Number steps that must happen in order, star the one item to revisit first, and close by writing the smallest useful next action. No curriculum, grade-level, or clinical claim is made.',
    ],
    promptPairs: [
      ['Write the heading before the first note.', 'Turn one note into a question.'],
      ['Keep private details off any shared copy.', 'Underline the sentence you must not lose.'],
      ['Put decisions in the margin, facts on the lines.', 'Add a next action with a date.'],
      ['Quote briefly, then respond in your own words.', 'Mark anything you still need to verify.'],
      ['Leave white space where a sketch belongs.', 'Summarize the page in one line at the end.'],
      ['Number steps you must do in order.', 'Star the item to follow up first.'],
    ],
    captions: [
      '{Brief} — ruled workspace for notes that need to stay scannable later.',
      '{Brief} — leave the margin for questions, decisions, or follow-ups.',
      '{Brief} — write headings first, then fill the ruled space beneath them.',
    ],
    activity(brief, slot) { return workspace(linedStyle(brief), fill(this.captions[slot % this.captions.length], brief)); },
  },
  A04: {
    summaries: [
      'A guided handwriting practice sheet for {brief}, with light models to trace and open guide rows for independent copies.',
      'Practice {brief} between top and baseline guides: trace the model lightly, copy it, then hide the model and try again.',
      'A calm handwriting workspace for {brief} that prioritizes comfort, clear starting points, and legible spacing over speed.',
    ],
    instructions: [
      'Use a comfortable grip and a movement range that feels easy for {brief}; stop if writing hurts. Solid lines mark the top and baseline; the dashed line is a midpoint. Trace the light models slowly, then copy in the open space. Letter shapes and teaching methods vary, and no curriculum, grade-level, or clinical claim is made.',
      'For {brief}, follow any start arrow or model direction before adding speed. Keep letters sitting on the baseline, leave finger-space between words, and check size before neatness. If a letterform feels awkward, compare one clear model, copy it once, and move on rather than drilling until tired.',
      'Work through {brief} in short rows: trace, copy, hide, and rewrite from memory. Rest your hand whenever grip tightens, and circle the clearest attempt instead of erasing every imperfect letter. Joined forms here are an introduction only; schools and families may teach different shapes.',
    ],
    promptPairs: [
      ['Trace once slowly, then copy without looking at the model.', 'Say the letter name quietly as you form it.'],
      ['Check size before speed on every line.', 'Leave a finger-space between words.'],
      ['Copy the model, then hide it and write again.', 'Circle the clearest letter on the page.'],
      ['Sit every letter on the baseline.', 'Compare two attempts and pick the clearer one.'],
      ['Rest your hand before grip tightens.', 'Rewrite the hardest letter once, slowly.'],
      ['Read your line back without guessing.', 'Note one letter shape you want to practice again.'],
    ],
    captions: [
      '{Brief} — trace the light models, then copy between the guides.',
      '{Brief} — start at the model, move slowly, and sit letters on the baseline.',
      '{Brief} — comfort first: short rows, clear spacing, then one hidden-model try.',
    ],
    activity(brief, slot) { return workspace('handwriting', fill(this.captions[slot % this.captions.length], brief), handwritingSample(brief)); },
  },
  A05: {
    summaries: [
      'A symmetry construction sheet for {brief}, built from one deliberate guide line, turn, or repeat unit at a time.',
      'Design {brief} on a pencil grid: establish the transformation first, build one unit, then check the repeat before filling the page.',
      'A pattern practice workspace for {brief} where mirrors, turns, and translations are tested cell by cell before decoration begins.',
    ],
    instructions: [
      'Mark the mirror line, centre, or repeat direction for {brief} before filling any cell. Build one motif or unit in pencil, transform it deliberately, and check equal distances from the guide before continuing. If the repeat breaks, circle the first wrong cell and repair from the guide instead of copying the error.',
      'For {brief}, draw the guide lightly and place a small test unit first. Reflect, rotate, or translate that unit step by step, checking corners and edges after each move. Keep filled and empty cells intentional, add a tiny legend for symbols, and finish by naming the transformation you used.',
      'Use this grid for {brief} by separating construction from decoration: guides and one test unit first, full repeat second. Cover all but one unit to test whether the pattern still reads, then uncover and fix a single broken repeat. There is no single correct motif; clarity of the rule matters more than prettiness.',
    ],
    promptPairs: [
      ['Mark the guide line before filling any cell.', 'Name the transformation you used in the margin.'],
      ['Build one unit, then transform it on purpose.', 'Check opposite corners for the same relationship.'],
      ['Test the repeat by covering all but one unit.', 'Circle the first cell where the pattern breaks.'],
      ['Keep filled and empty cells intentional.', 'Write the rule in one short sentence.'],
      ['Compare the motif before and after one turn.', 'Fix one broken cell and explain the repair.'],
      ['Finish the guide before adding decoration.', 'Mark the unit a viewer should notice first.'],
    ],
    captions: [
      '{Brief} — build one half or one unit first, then transform it deliberately.',
      '{Brief} — mark the mirror, centre, or repeat guide before filling cells.',
      '{Brief} — check the finished repeat against the guide from all four sides.',
    ],
    activity(brief, slot) { return workspace('square', fill(this.captions[slot % this.captions.length], brief)); },
  },
  A07: {
    summaries: [
      'A storyboard planning sheet for {brief}, with numbered frames for one clear action and only the sound or dialogue needed to follow it.',
      'Plan {brief} as a readable sequence: establish the goal, show the change, and make the final frame follow from what came before.',
      'A shot-planning storyboard for {brief} that keeps camera intent, continuity, and story beats visible before production begins.',
    ],
    instructions: [
      'Plan an original short scene for {brief}. Keep characters and locations fictional if sharing the page. Sketch one clear action per panel, then add only the dialogue or sound needed to follow the sequence. Stick figures are fine. Read panels in numbered order and check that the final panel follows from what came before.',
      'For {brief}, decide the viewer goal and the visible change before drawing frame one. Use simple silhouettes first, add camera distance or angle only where it changes meaning, and keep props in consistent places between frames. End by reading only the thumbnails: if the story fails without words, clarify the action drawings.',
      'Storyboard {brief} by beats, not decoration: place, goal, obstacle, choice, consequence. Note camera width or angle in the caption area when it matters, pair each action with at most one sound cue, and check continuity of costumes, props, and entrances. Revise one unclear transition before calling the sequence ready.',
    ],
    promptPairs: [
      ['Give the subject one visible goal in frame one.', 'Sketch silhouettes before faces or costume detail.'],
      ['Use arrows for movement, not long explanations.', 'Keep dialogue shorter than the drawing.'],
      ['Check that props stay in the same place between frames.', 'Read only the thumbnails and test the story.'],
      ['Mark camera distance only where it changes meaning.', 'Circle the frame where the change becomes visible.'],
      ['Pair each action with at most one sound cue.', 'Note any entrance or exit that needs continuity.'],
      ['End on a changed detail, not a repeated pose.', 'Revise one unclear transition before finishing.'],
    ],
    panelPresets: [
      { captions: ['Establish place and goal', 'Introduce subject and obstacle', 'Show the choice or action', 'Show the consequence'] },
      { captions: ['Wide establishing frame', 'Medium shot: subject acts', 'Close-up: key detail', 'Insert: evidence or object', 'Reaction shot', 'Final frame: what changed'] },
      { captions: ['Opening frame: place and goal', 'Rising action frame', 'Turning point', 'Aftermath frame'] },
      { captions: ['Beginning: establish', 'Middle: obstacle and choice', 'End: consequence'] },
    ],
    activity(brief, slot) { return brief.includes('Eight-shot')
      ? { type: 'form', sections: [
          { heading: brief, columns: ['Shot', 'Action / sound', 'Camera'], rows: 8 },
          { heading: 'Continuity check', columns: ['Check', 'Pass?', 'Fix'], rows: 3 },
        ] }
      : panelsActivity(this.panelPresets, brief, slot); },
  },
  A08: {
    summaries: [
      'A one-page comic template for {brief}, with numbered drawing space and room for only the words the action cannot carry.',
      'Plan {brief} panel by panel: clear goal, visible turn, readable expressions, and a final panel that pays off the first.',
      'A comic strip workspace for {brief} that keeps balloons short, panel order obvious, and the joke or reveal entirely original.',
    ],
    instructions: [
      'Plan an original short comic for {brief}. Keep characters and locations fictional if sharing the page. Sketch one clear action per panel, then add only the dialogue or sound needed to follow the sequence. Stick figures are fine. Read panels in numbered order and check that the final panel follows from what came before.',
      'For {brief}, thumbnail the whole strip before lettering: who wants what, what changes, and how the last panel answers the first. Keep speech balloons shorter than the action they describe, draw expressions large enough to read, and revise any balloon that crowds the art into a caption, sound effect, or clearer picture.',
      'Use this comic page for {brief} by numbering panels first and writing dialogue last. Test the strip silently: if a reader cannot follow cause and effect without words, strengthen the pictures. Keep humour aimed at situations, not at mocking a real group, and end on a visible result rather than a repeated pose.',
    ],
    promptPairs: [
      ['Let the last panel change the first panel\'s meaning.', 'Keep balloons shorter than the action they describe.'],
      ['Draw expressions big enough to read at arm\'s length.', 'Number panels before adding lettering.'],
      ['Test the joke without mocking a real group.', 'Revise one crowded balloon into action or caption.'],
      ['Show the misunderstanding in pictures first.', 'Read the strip silently once before finishing.'],
      ['Give the object or narrator one consistent voice.', 'Circle any panel whose order could be swapped.'],
      ['End on a visible result, not a repeated pose.', 'Plan the recurring character\'s silhouette first.'],
    ],
    panelPresets: [
      { captions: ['Opening goal', 'First attempt', 'Helpful turn', 'Small setback', 'Clever solution', 'Visible result'] },
      { captions: ['Cause: action begins', 'Reaction', 'Complication', 'Result'] },
      { captions: ['Meet the speaker', 'First line', 'Reply', 'Pause or reaction', 'Final line', 'Changed expression'] },
      { captions: ['Setup', 'Turn', 'Payoff'] },
    ],
    activity(brief, slot) { return panelsActivity(this.panelPresets, brief, slot); },
  },
  A09: {
    summaries: [
      'A fictional map-design workspace for {brief}, with zones first, a traced route second, and a symbol legend kept beside the drawing.',
      'Plan {brief} as a readable pencil map: entrances, landmarks, and one continuous route checked before decorative detail is added.',
      'A spatial planning sheet for {brief} that turns a place or invented setting into zones, symbols, and a route a reader can follow.',
    ],
    instructions: [
      'Draw zones for {brief} first, routes second, and labels last. Keep one symbol meaning one thing, record it in a legend as you invent it, and trace one complete route with a fingertip before adding decoration. Keep the place fictional or generalized if sharing the page, and do not record private addresses or identifying details. This is a design exercise, not a navigation aid.',
      'For {brief}, mark entrances and landmarks before interior detail, then connect them with one clear route. Add a scale note only after choosing your own unit and checking it against the drawing; printed grid cells make no real-world measurement claim. Finish by following the route as a first-time reader and fixing any symbol the legend does not explain.',
      'Use this map grid for {brief} by planning spaces as shapes, not lists. Leave breathing room around labels, keep the legend visible while drawing, and test accessibility honestly: could every labelled destination be reached by the route shown? Revise one unclear junction before adding final labels.',
    ],
    promptPairs: [
      ['Draw zones before routes or decoration.', 'Keep one symbol meaning one thing only.'],
      ['Trace the main route with a fingertip.', 'Add orientation only if the page needs it.'],
      ['Label entrances before interior details.', 'Check the legend against every symbol used.'],
      ['Mark the start and destination clearly.', 'Test whether every destination is reachable.'],
      ['Leave breathing room around labels.', 'Write the scale unit you chose, if any.'],
      ['Fix one unclear junction before final labels.', 'Read the map as a first-time visitor.'],
    ],
    captions: [
      '{Brief} — draw zones first, routes second, labels last.',
      '{Brief} — keep a symbol legend beside the map as you draw.',
      '{Brief} — trace one complete route before adding decorative detail.',
    ],
    activity(brief, slot) { return workspace('square', fill(this.captions[slot % this.captions.length], brief)); },
  },
};

// Slot ranges that this batch implements (plan numbering is stable; A05-20
// and A09-20 are retained existing sheets, not part of the batch).
const SLOT_RANGES = { A01: [3, 20], A02: [3, 20], A03: [3, 20], A04: [3, 20], A05: [3, 19], A07: [3, 20], A08: [3, 20], A09: [3, 19] };
const EXPECTED_COUNTS = { A01: 18, A02: 18, A03: 18, A04: 18, A05: 17, A07: 18, A08: 18, A09: 17 };

const records = [];
let globalIndex = 0;
for (const [leafId, [from, to]] of Object.entries(SLOT_RANGES)) {
  const category = plan.categories.find(c => c.id === leafId);
  assert.ok(category, `${leafId} exists in the plan`);
  const config = LEAF_CONFIG[leafId];
  for (let slot = from; slot <= to; slot++) {
    const activity = category.activities.find(a => a.id === `${leafId}-${String(slot).padStart(2, '0')}`);
    assert.ok(activity, `${leafId}-${slot} exists in the plan`);
    assert.equal(activity.action, 'create-original', `${activity.id} is an original activity`);
    const brief = activity.brief;
    const summary = fill(config.summaries[slot % config.summaries.length], brief);
    const instructions = fill(config.instructions[slot % config.instructions.length], brief);
    const prompts = config.promptPairs[slot % config.promptPairs.length];
    const sheetActivity = config.activity(brief, slot);
    records.push({
      leafId,
      slotId: activity.id,
      slug: activity.slug,
      title: activity.title,
      summary,
      instructions,
      prompts: [...prompts],
      activity: sheetActivity,
      layout: LAYOUTS[globalIndex % LAYOUTS.length],
    });
    globalIndex++;
  }
}

assert.equal(records.length, 142, 'Art & Design batch holds 142 sheets');
for (const [leafId, count] of Object.entries(EXPECTED_COUNTS)) {
  assert.equal(records.filter(r => r.leafId === leafId).length, count, `${leafId} batch sheet count`);
}
assert.equal(new Set(records.map(r => r.slug)).size, records.length, 'batch slugs are unique');
assert.equal(new Set(records.map(r => r.summary)).size, records.length, 'batch summaries are unique');
assert.equal(new Set(records.map(r => JSON.stringify(r.activity))).size, records.length, 'batch activities are unique');
assert.equal(new Set(records.map(r => r.instructions)).size, records.length, 'batch instructions are unique');
for (const r of records) {
  assert.ok(r.summary.length >= 60, `${r.slug} summary length`);
  assert.ok(r.instructions.length >= 80, `${r.slug} instructions length`);
  assert.equal(r.prompts.length, 2, `${r.slug} prompt count`);
  for (const p of r.prompts) {
    assert.ok(p.length >= 25 && p.length <= 240, `${r.slug} prompt length (${p.length}): ${p}`);
    assert.ok(!r.instructions.includes(p), `${r.slug} prompt adds a step instead of restating instructions`);
    assert.ok(p.toLowerCase() !== r.title.toLowerCase(), `${r.slug} prompt is not a title echo`);
  }
  const a = r.activity;
  if (a.type === 'workspace') {
    assert.ok(['square', 'coordinate', 'dots', 'ruled', 'cornell', 'handwriting'].includes(a.style), `${r.slug} workspace style`);
    assert.ok(a.caption.length >= 20 && a.caption.includes(r.title.split(': ').at(-1)), `${r.slug} workspace caption carries the brief`);
    if (a.style === 'handwriting') assert.ok(a.sample && a.sample.split('|').length <= 6, `${r.slug} handwriting sample fits the guide rows`);
  } else if (a.type === 'panels') {
    assert.ok(a.captions.length >= 3 && a.captions.length <= 6, `${r.slug} panel count`);
    assert.ok([1, 2].includes(a.columns), `${r.slug} panel columns stay printable`);
    assert.equal(new Set(a.captions).size, a.captions.length, `${r.slug} panel captions are unique`);
  } else {
    assert.equal(a.type, 'form', `${r.slug} activity type`);
    assert.ok(a.sections.length >= 2, `${r.slug} form sections`);
    for (const s of a.sections) {
      assert.ok(s.columns.length >= 2 && s.columns.length <= 7, `${r.slug} column count`);
      assert.ok(s.rows >= 1 && s.rows <= 10, `${r.slug} row count`);
    }
  }
}

const serializeShard = (shard) => JSON.stringify(
  records.filter(r => A_LEAVES.has(r.leafId) === (shard === 'a')),
  null, 2) + '\n';
if (process.argv.includes('--check')) {
  for (const shard of ['a', 'b']) {
    assert.equal(readFileSync(outPaths[shard], 'utf8'), serializeShard(shard), `src/content/art-design-batch-${shard}.json differs from generator output (run without --check)`);
  }
  console.log(`Art & Design batch in sync: ${records.length} sheets across ${Object.keys(SLOT_RANGES).length} leaves.`);
} else {
  for (const shard of ['a', 'b']) writeFileSync(outPaths[shard], serializeShard(shard));
  console.log(`Wrote ${records.length} Art & Design sheets to src/content/art-design-batch-a.json and art-design-batch-b.json.`);
}
