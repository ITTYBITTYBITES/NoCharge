// Independent checks for Prompt 7 (Words & Language batch 1: W03 Word
// Ladders, W04 Anagrams & Word Scrambles, W05 Cryptograms & Ciphers, W09
// Language & Conversation Games). Ladder steps are checked by Hamming
// distance, scrambles by letter-multiset equality, extra-letter and repair
// items by direct letter arithmetic, and ciphers by independently written
// decoders (Caesar shifts are brute-forced over all 26 shifts). The live
// registry must then agree: twenty live sheets per leaf and matching
// activities, titles and answer-key flags.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const batchFile = JSON.parse(readFileSync(new URL('../src/content/words-language-batch.json', import.meta.url), 'utf8'));
const batch = batchFile.sheets;
const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
assert.equal(batch.length, 55, 'Prompt 7 batch holds 55 sheets');

const planCategory = (leaf) => plan.categories.find(c => c.id === leaf);
const FIRST_NEW_SLOT = { W03: 13, W04: 3, W05: 10, W09: 3 };
const planSlots = (leaf) => planCategory(leaf).activities
  .filter(a => Number(a.id.split('-')[1]) >= FIRST_NEW_SLOT[leaf]);
for (const [leaf, count] of [['W03', 8], ['W04', 18], ['W05', 11], ['W09', 18]]) {
  const mine = batch.filter(r => r.leafId === leaf);
  assert.equal(mine.length, count, `${leaf}: batch count`);
  assert.deepEqual(mine.map(r => r.slug).sort(), planSlots(leaf).map(a => a.slug).sort(), `${leaf}: batch slugs match plan slots`);
  for (const record of mine) {
    const slot = planCategory(leaf).activities.find(a => a.id === record.slotId);
    assert.equal(slot.title, record.title, `${record.slotId} keeps its plan title`);
    assert.equal(slot.status, 'implemented', `${record.slotId} is marked implemented in the plan`);
  }
}

// ---------------- Authored-content floors ----------------
for (const sheet of batch) {
  assert.ok(sheet.summary.length >= 60, `${sheet.slug} summary length`);
  assert.ok(sheet.instructions.length >= 80, `${sheet.slug} instructions length`);
  assert.ok(sheet.prompts.length >= 2 && sheet.prompts.length <= 10, `${sheet.slug} prompt count`);
  assert.equal(new Set(sheet.prompts).size, sheet.prompts.length, `${sheet.slug} prompts are unique`);
  for (const prompt of sheet.prompts) {
    assert.ok(prompt.length >= 10 && prompt.length <= 320, `${sheet.slug} prompt length (${prompt.length}): ${prompt.slice(0, 40)}`);
    assert.ok(prompt.toLowerCase() !== sheet.title.toLowerCase(), `${sheet.slug} prompt is not a title echo`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(prompt), `${sheet.slug} has no filler prompt`);
    assert.ok(!/write your idea here|your text here|lorem|todo|tbd/iu.test(sheet.instructions), `${sheet.slug} instructions have no filler`);
  }
}

// ---------------- Activity shape checks ----------------
function checkForm(sheet) {
  const a = sheet.activity;
  assert.ok(Array.isArray(a.sections) && a.sections.length >= 1 && a.sections.length <= 4, `${sheet.slug} form sections`);
  for (const section of a.sections) {
    assert.ok(section.heading?.length >= 4, `${sheet.slug} section heading`);
    assert.ok(section.columns.length >= 1 && section.columns.length <= 7, `${sheet.slug} columns`);
    assert.ok(section.rows >= 1 && section.rows <= 10, `${sheet.slug} rows`);
    if (section.labels) assert.equal(section.labels.length, section.rows, `${sheet.slug} labels match rows`);
  }
}
for (const sheet of batch) {
  assert.equal(sheet.activity.type, 'form', `${sheet.slug} uses a form activity`);
  checkForm(sheet);
}

// ---------------- W03 ladders: every step changes exactly one letter ----------------
const hamming = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) d += 1; return d; };
function checkLadder(chain, label, expectedSteps) {
  assert.ok(chain.length >= 2, `${label} chain length`);
  if (expectedSteps) assert.equal(chain.length - 1, expectedSteps, `${label} step count`);
  assert.equal(new Set(chain.map(w => w.length)).size, 1, `${label} words share one length`);
  assert.equal(new Set(chain).size, chain.length, `${label} words are distinct`);
  for (const word of chain) assert.match(word, /^[A-Z]+$/, `${label} word ${word} is letters-only`);
  for (let i = 1; i < chain.length; i += 1) {
    assert.equal(hamming(chain[i - 1], chain[i]), 1, `${label} step ${chain[i - 1]} -> ${chain[i]} changes exactly one letter`);
  }
}
const w03 = batch.filter(r => r.leafId === 'W03');
for (const sheet of w03) {
  const v = sheet.verification;
  if (v.kind === 'ladder') {
    checkLadder(v.chain, sheet.slotId, sheet.slotId === 'W03-13' ? 3 : sheet.slotId === 'W03-15' ? 3 : sheet.slotId === 'W03-14' ? 2 : 4);
    assert.ok(sheet.answers[0].includes(v.chain.join(' → ')), `${sheet.slotId} answer key prints the chain`);
    assert.ok(sheet.prompts.join(' ').includes(v.chain[0]), `${sheet.slotId} prompts name the start word`);
    assert.ok(sheet.prompts.join(' ').includes(v.chain.at(-1)), `${sheet.slotId} prompts name the finish word`);
  } else if (v.kind === 'ladder-pair') {
    checkLadder(v.chainA, `${sheet.slotId} route A`, 4);
    checkLadder(v.chainB, `${sheet.slotId} route B`, 4);
    assert.equal(v.chainA[0], v.chainB[0], `${sheet.slotId} routes share the start`);
    assert.equal(v.chainA.at(-1), v.chainB.at(-1), `${sheet.slotId} routes share the finish`);
    assert.notEqual(v.chainA[1], v.chainB[1], `${sheet.slotId} routes diverge at rung 2`);
  } else if (v.kind === 'ladder-repair') {
    checkLadder(v.corrected, `${sheet.slotId} corrected`, 5);
    const badSteps = [];
    for (let i = 1; i < v.printed.length; i += 1) if (hamming(v.printed[i - 1], v.printed[i]) !== 1) badSteps.push(i);
    assert.deepEqual(badSteps, [v.printed.length - 1], `${sheet.slotId} printed chain has exactly one illegal step, the last`);
    assert.equal(hamming(v.printed.at(-2), v.printed.at(-1)), 2, `${sheet.slotId} illegal step changes two letters`);
    assert.deepEqual(v.printed.slice(0, -1), v.corrected.slice(0, -1), `${sheet.slotId} repair keeps every good rung`);
    assert.equal(v.corrected.at(-1), 'LOPE', `${sheet.slotId} repair ends at LOPE`);
  } else if (v.kind === 'ladder-build') {
    checkLadder(v.example, `${sheet.slotId} worked example`);
    assert.ok(v.example.length - 1 <= v.maxSteps, `${sheet.slotId} example fits the step budget`);
  } else {
    assert.fail(`${sheet.slotId} unknown ladder kind ${v.kind}`);
  }
}

// ---------------- W04 scrambles: letter multisets must match exactly ----------------
const lettersOf = (s) => s.toUpperCase().replace(/[^A-Z]/g, '').split('').sort().join('');
const sameLetters = (a, b) => lettersOf(a) === lettersOf(b);
for (const sheet of batch.filter(r => r.leafId === 'W04')) {
  const v = sheet.verification;
  if (v.kind === 'scrambles') {
    assert.ok(v.items.length >= 6, `${sheet.slug} scramble count`);
    for (const [i, item] of v.items.entries()) {
      const answer = item.answer ?? item.word;
      assert.ok(sameLetters(item.scrambled, item.word), `${sheet.slotId} item ${i + 1}: ${item.scrambled} is an exact anagram of ${item.word}`);
      assert.ok(sameLetters(answer, item.word), `${sheet.slotId} item ${i + 1}: answer ${answer} uses exactly the letters of ${item.word}`);
      if (item.answer) assert.notEqual(item.scrambled, item.answer, `${sheet.slotId} item ${i + 1}: printed start is not already the answer`);
      if (!item.answer) assert.notEqual(item.scrambled.replace(/ /g, ''), item.word.replace(/ /g, ''), `${sheet.slotId} item ${i + 1}: scramble is not accidentally the word itself`);
      assert.ok(sheet.prompts[i].includes(item.scrambled), `${sheet.slotId} prompt ${i + 1} prints the scramble`);
      assert.ok(sheet.answers[i].includes(answer), `${sheet.slotId} answer ${i + 1} prints ${answer}`);
    }
  } else if (v.kind === 'extra-letter') {
    for (const [i, item] of v.items.entries()) {
      const rebuilt = item.shown.slice(0, item.removedAt - 1) + item.shown.slice(item.removedAt);
      assert.equal(rebuilt, item.result, `${sheet.slotId} item ${i + 1}: removing letter ${item.removedAt} from ${item.shown} leaves ${item.result}`);
      assert.equal(item.shown[item.removedAt - 1], item.removedLetter, `${sheet.slotId} item ${i + 1} removed letter`);
      assert.ok(sheet.answers[i].includes(item.result), `${sheet.slotId} answer ${i + 1} prints ${item.result}`);
    }
  } else if (v.kind === 'repair') {
    const faulty = v.items.filter(item => item.faulty);
    assert.equal(faulty.length, 2, `${sheet.slotId} has exactly two faulty scrambles`);
    for (const item of v.items) {
      assert.ok(sameLetters(item.correct, item.word), `${sheet.slotId} corrected scramble for ${item.word} is exact`);
      if (item.faulty) {
        assert.ok(!sameLetters(item.printed, item.word), `${sheet.slotId} printed ${item.printed} is not an anagram of ${item.word}`);
        assert.ok(item.word.includes(item.wrongLetter) === false, `${sheet.slotId} wrong letter ${item.wrongLetter} is absent from ${item.word}`);
        assert.ok(item.printed.includes(item.wrongLetter), `${sheet.slotId} printed scramble contains the wrong letter`);
        assert.ok(sheet.answers.join(' ').includes(item.correct), `${sheet.slotId} answer key prints the corrected scramble for ${item.word}`);
      } else {
        assert.equal(item.printed, item.correct, `${sheet.slotId} sound rows print exact scrambles`);
      }
    }
  } else if (v.kind === 'make-your-own') {
    assert.ok(sameLetters(v.example.scrambled, v.example.word), `${sheet.slotId} worked example is an exact scramble`);
    assert.notEqual(v.example.scrambled, v.example.word, `${sheet.slotId} worked example is not the word itself`);
  } else {
    assert.fail(`${sheet.slotId} unknown scramble kind ${v.kind}`);
  }
}

// ---------------- W05 ciphers: independent decoders round-trip ----------------
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shiftText = (text, shift) => text.split('').map(ch => (/[A-Z]/.test(ch) ? ALPHABET[(ALPHABET.indexOf(ch) + shift + 26) % 26] : ch)).join('');
const mirrorText = (text) => text.split('').map(ch => (/[A-Z]/.test(ch) ? ALPHABET[25 - ALPHABET.indexOf(ch)] : ch)).join('');
for (const sheet of batch.filter(r => r.leafId === 'W05')) {
  const v = sheet.verification;
  assert.equal(v.kind, 'cipher', `${sheet.slotId} is a cipher sheet`);
  let decoded;
  if (v.style === 'caesar') {
    const solutions = [];
    for (let s = 0; s < 26; s += 1) if (shiftText(v.encoded, -s) === v.message) solutions.push(s);
    assert.deepEqual(solutions, [v.shift], `${sheet.slotId} brute force finds exactly the stored shift`);
    decoded = shiftText(v.encoded, -v.shift);
  } else if (v.style === 'atbash') {
    decoded = mirrorText(v.encoded);
  } else if (v.style === 'number') {
    decoded = v.encoded.split(/\s+/).map(group => group.split('-').map(n => {
      const num = Number(n);
      assert.ok(Number.isInteger(num) && num >= 1 && num <= 26, `${sheet.slotId} number ${n} is in 1..26`);
      return ALPHABET[num - 1];
    }).join('')).join(' ');
  } else if (v.style === 'substitution') {
    const symbols = Object.values(v.key);
    assert.equal(new Set(symbols).size, symbols.length, `${sheet.slotId} symbol key is bijective`);
    for (const letter of Object.keys(v.key)) assert.match(letter, /^[A-Z]$/, `${sheet.slotId} key letter ${letter}`);
    const inverse = Object.fromEntries(Object.entries(v.key).map(([letter, symbol]) => [symbol, letter]));
    decoded = v.encoded.split('').map(ch => inverse[ch] ?? ch).join('');
    assert.ok(!/[^A-Z ]/.test(decoded), `${sheet.slotId} every symbol decodes through the key`);
    for (const letter of v.keyLetters) assert.ok(letter in v.key, `${sheet.slotId} printed key covers ${letter}`);
  } else {
    assert.fail(`${sheet.slotId} unknown cipher style ${v.style}`);
  }
  assert.equal(decoded, v.message, `${sheet.slotId} independent decode reproduces the message`);
  assert.ok(sheet.prompts[0].includes(v.encoded), `${sheet.slotId} first prompt prints the ciphertext`);
  assert.ok(sheet.answers[0].includes(v.message), `${sheet.slotId} answer key prints the decoded message`);
}

// ---------------- W09 conversation games: open-response shape ----------------
for (const sheet of batch.filter(r => r.leafId === 'W09')) {
  assert.equal(sheet.verification.kind, 'open-response', `${sheet.slotId} is an open-response game`);
  assert.equal(sheet.answers, undefined, `${sheet.slotId} carries no fixed answer key`);
}

// ---------------- Registry agreement (via Vite SSR) ----------------
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ configFile: path.join(rootDir, 'vite.config.ts'), root: rootDir, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true } });
try {
  const registry = await server.ssrLoadModule('/src/content/registry.ts');
  const issues = registry.validateContentRegistry(registry.contentRegistry);
  assert.deepEqual(issues, [], `registry reports no issues for the new batch: ${JSON.stringify(issues.slice(0, 3))}`);
  const published = registry.getPublishedEntries().filter(e => e.kind === 'printable');
  const taxonomy = await server.ssrLoadModule('/src/content/printableTaxonomy.ts');
  const leafOf = (e) => e.leafId ?? taxonomy.getProposedPrintableLeaf(e.slug)?.id;
  for (const leaf of ['W03', 'W04', 'W05', 'W09']) {
    assert.equal(published.filter(e => leafOf(e) === leaf).length, 20, `${leaf} has twenty live sheets in the registry`);
  }
  const bySlug = new Map(published.map(e => [e.slug, e]));
  for (const record of batch) {
    const entry = bySlug.get(record.slug);
    assert.ok(entry, `${record.slug} is published in the registry`);
    assert.equal(entry.title, record.title, `${record.slug} registry title agrees`);
    assert.equal(entry.leafId, record.leafId, `${record.slug} registry leaf agrees`);
    assert.equal(entry.category, 'Words & Language', `${record.slug} registry category agrees`);
    assert.deepEqual(JSON.parse(JSON.stringify(entry.sheetData.activity)), JSON.parse(JSON.stringify(record.activity)), `${record.slug} registry activity agrees with the batch`);
    assert.equal(entry.answerKeyAvailable, Boolean(record.answers?.length), `${record.slug} answer-key flag agrees`);
    assert.equal(entry.sheetData.difficulty, undefined, `${record.slug} declares no difficulty tier (tiers derive from sudoku grids only)`);
    if (record.leafId === 'W05') assert.equal(entry.sheetType, 'cryptogram', `${record.slug} is a cryptogram sheet`);
  }
} finally {
  await server.close();
}

console.log(`Prompt 7 words & language batch test passed: ${batch.length} sheets, ladder Hamming steps and scramble multisets recomputed, ciphers round-tripped, registry agreement at twenty live sheets per leaf.`);
