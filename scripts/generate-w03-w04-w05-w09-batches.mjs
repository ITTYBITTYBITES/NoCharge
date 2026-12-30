// Prompt 7 generator: Words & Language batch 1 (W03 Word Ladders, W04 Anagrams
// & Word Scrambles, W05 Cryptograms & Ciphers, W09 Language & Conversation
// Games) — the 62 sheets that bring those leaves to twenty live sheets each.
// Titles/slugs come from docs/printables/production-plan.json. Ladder chains,
// scrambles and cipher texts are computed here and stored in each record's
// `verification` block; scripts/w03-w04-w05-w09-batch-test.mjs recomputes
// every chain step, letter multiset and cipher round-trip independently.
//
//   node scripts/generate-w03-w04-w05-w09-batches.mjs           # write JSON
//   node scripts/generate-w03-w04-w05-w09-batches.mjs --check   # verify JSON
import { readFileSync, writeFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const slotById = new Map();
for (const category of plan.categories) {
  for (const activity of category.activities ?? []) slotById.set(activity.id, activity);
}

const slots = [];
function spec(slotId, body) {
  const planned = slotById.get(slotId);
  if (!planned) throw new Error(`unknown plan slot ${slotId}`);
  const record = { leafId: slotId.slice(0, 3), slotId, slug: planned.slug, title: planned.title, ...body };
  for (const field of ['summary', 'instructions', 'prompts']) {
    if (!record[field] || (Array.isArray(record[field]) && record[field].length < 2)) {
      throw new Error(`${slotId} is missing ${field}`);
    }
  }
  slots.push(record);
  return record;
}

const F = (heading, columns, rows, labels) => ({ heading, columns, rows, ...(labels ? { labels } : {}) });
const form = (...sections) => ({ type: 'form', sections });
const numbered = (count, prefix = '') => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);

function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0 || 1;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scrambleWord(word, seedText, avoid = new Set()) {
  const letters = word.replace(/[^A-Z]/giu, '').toUpperCase().split('');
  if (letters.length < 3 || new Set(letters).size === 1) throw new Error(`cannot scramble ${word}`);
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const rand = mulberry32(hashSeed(`${seedText}:${attempt}`));
    const copy = [...letters];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const candidate = copy.join('');
    if (candidate !== letters.join('') && !avoid.has(candidate)) return candidate;
  }
  throw new Error(`no safe scramble for ${word}`);
}

function hamming(a, b) {
  let distance = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) distance += 1;
  return distance;
}

function changedPositions(chain) {
  const positions = [];
  for (let i = 1; i < chain.length; i += 1) {
    let at = -1;
    for (let p = 0; p < chain[i].length; p += 1) if (chain[i - 1][p] !== chain[i][p]) at = p + 1;
    positions.push(at);
  }
  return positions;
}

function assertLadder(chain, slotId) {
  const lengths = new Set(chain.map((word) => word.length));
  if (lengths.size !== 1) throw new Error(`${slotId}: ladder words differ in length`);
  for (let i = 1; i < chain.length; i += 1) {
    if (hamming(chain[i - 1], chain[i]) !== 1) throw new Error(`${slotId}: ${chain[i - 1]} -> ${chain[i]} is not one letter change`);
  }
  if (new Set(chain).size !== chain.length) throw new Error(`${slotId}: ladder repeats a word`);
}

// ---------------------------------------------------------------- W03 ladders
const ladderClues = {
  CORD: 'a thick rope',
  WORD: 'a unit of language',
  CRATE: 'a wooden box for carrying fruit',
  IRATE: 'very angry',
  STOVE: 'a kitchen cooker',
  SHOVE: 'push roughly',
  SHAVE: 'cut whiskers with a razor',
  HEARD: 'past tense of listen',
  BEARD: 'hair on a chin',
  BOARD: 'a flat piece of wood',
  BROAD: 'wide from side to side',
  PLANT: 'a living thing that grows in soil',
  PLANK: 'a long thick wooden board',
  BLANK: 'empty; with nothing written on it',
  BLINK: 'close your eyes for a moment',
  CLINK: 'the sharp sound of glasses touching',
  RIGHT: 'the opposite of left',
  NIGHT: 'the dark part of the day',
  TIGHT: 'snug; not loose',
  FIGHT: 'a physical struggle',
  WARD: 'a hospital room or a protective part',
  WORM: 'a small legless garden creature',
  LOPE: 'run with a long easy stride',
};

function ladderPrompts(chain, { reveal = false } = {}) {
  const prompts = chain.map((word, i) => {
    if (i === 0) return `Rung 1 (given): ${word} — ${ladderClues[word] ?? 'the start word'}.`;
    if (reveal || i === chain.length - 1) return `Rung ${i + 1}: ${word}${ladderClues[word] ? ` — ${ladderClues[word]}` : ''}. Change exactly one letter from the rung above.`;
    return `Rung ${i + 1}: ${ladderClues[word] ? `clue — ${ladderClues[word]}; change exactly one letter from the rung above.` : 'change exactly one letter from the rung above.'}`;
  });
  return prompts;
}

function ladderAnswers(chain) {
  return [
    `Ladder: ${chain.join(' → ')}.`,
    `Changed positions (count from the left): ${changedPositions(chain).join(', ')}.`,
  ];
}

function ladderActivity(rows) {
  return form(F('One word per rung', ['Rung', 'Word', 'Changed position'], rows, numbered(rows)));
}

spec('W03-13', {
  summary: 'A four-letter word ladder from COLD to WARD with the two middle rungs hidden: use the clues to find CORD and WORD, changing one letter at a time.',
  instructions: 'Start at COLD and finish at WARD. Between them are two missing rungs. Each rung is a common English word that differs from the rung above by exactly one letter, with the others unchanged and in the same order. Fill the middle rungs from their clues, then check every step before turning to the answer key.',
  prompts: ladderPrompts(['COLD', 'CORD', 'WORD', 'WARD']),
  activity: ladderActivity(4),
  answers: ladderAnswers(['COLD', 'CORD', 'WORD', 'WARD']),
  verification: { kind: 'ladder', chain: ['COLD', 'CORD', 'WORD', 'WARD'] },
});

spec('W03-14', {
  summary: 'A five-letter word ladder from CRANE to IRATE in two steps: one clue-supported middle word (CRATE) completes the chain to the final angry word.',
  instructions: 'Climb from CRANE to IRATE in exactly two one-letter changes. The middle rung is clued below, and the final word means very angry. Letters that do not change stay in the same position. Write each rung and the position you changed, counting from the left, before checking the answer key.',
  prompts: ladderPrompts(['CRANE', 'CRATE', 'IRATE']),
  activity: ladderActivity(3),
  answers: ladderAnswers(['CRANE', 'CRATE', 'IRATE']),
  verification: { kind: 'ladder', chain: ['CRANE', 'CRATE', 'IRATE'] },
});

spec('W03-15', {
  summary: 'A five-letter, three-step ladder from STONE to SHAVE through STOVE and SHOVE, with a meaning clue on every rung and changed positions to record.',
  instructions: 'Change one letter at a time to walk from STONE down to SHAVE in three steps. Every rung is clued, so solve each clue first and then confirm it differs from the rung above by a single letter. Record the changed position for every step and compare your chain with the printed answer key.',
  prompts: ladderPrompts(['STONE', 'STOVE', 'SHOVE', 'SHAVE']),
  activity: ladderActivity(4),
  answers: ladderAnswers(['STONE', 'STOVE', 'SHOVE', 'SHAVE']),
  verification: { kind: 'ladder', chain: ['STONE', 'STOVE', 'SHOVE', 'SHAVE'] },
});

spec('W03-16', {
  summary: 'A five-letter, four-step ladder from PLANT to CLINK via PLANK, BLANK and BLINK: five common words, four single-letter changes, clues on every rung.',
  instructions: 'Climb from PLANT to CLINK in four steps, changing exactly one letter per rung and never rearranging the unchanged letters. Each rung carries a clue in the starting list; use it to name the next word, then note which position changed. Finish by reading the whole chain aloud and checking the answer key.',
  prompts: ladderPrompts(['PLANT', 'PLANK', 'BLANK', 'BLINK', 'CLINK']),
  activity: ladderActivity(5),
  answers: ladderAnswers(['PLANT', 'PLANK', 'BLANK', 'BLINK', 'CLINK']),
  verification: { kind: 'ladder', chain: ['PLANT', 'PLANK', 'BLANK', 'BLINK', 'CLINK'] },
});

spec('W03-17', {
  summary: 'A clue-supported five-letter ladder from LIGHT to FIGHT in four steps through RIGHT, NIGHT and TIGHT, with a everyday meaning clue for every rung.',
  instructions: 'Walk from LIGHT to FIGHT in four one-letter steps. Every rung is supported by a meaning clue, so read the clues in order, write each word, and confirm that only the intended letter changed each time. This ladder changes the first letter at every step, which makes it a good first five-letter chain to try without help.',
  prompts: ladderPrompts(['LIGHT', 'RIGHT', 'NIGHT', 'TIGHT', 'FIGHT']),
  activity: ladderActivity(5),
  answers: ladderAnswers(['LIGHT', 'RIGHT', 'NIGHT', 'TIGHT', 'FIGHT']),
  verification: { kind: 'ladder', chain: ['LIGHT', 'RIGHT', 'NIGHT', 'TIGHT', 'FIGHT'] },
});

spec('W03-18', {
  summary: 'Two different valid ladders from WARM to COLD: compare the WARD route and the WORM route, check that every step changes one letter, and judge which middle words fit the clues.',
  instructions: 'Two climbers solve the same ladder from WARM to COLD in four steps each, but they choose different middle words. Route A passes through WARD and Route B passes through WORM, and both then share WORD and CORD. Write out both chains, verify every step is a single-letter change, and note which route you found easier and why.',
  prompts: [
    'Route A rungs 2 and 4 hidden by clues: a hospital room or protective part, then a thick rope.',
    'Route B rung 2 clue: a small legless garden creature that lives in soil.',
    'Both routes share rung 3 (a unit of language) and finish at COLD, the opposite of warm.',
    'Comparison: which middle word helped you most, WARD or WORM, and why?',
  ],
  activity: form(
    F('Route A', ['Rung', 'Word', 'Changed position'], 5, numbered(5)),
    F('Route B', ['Rung', 'Word', 'Changed position'], 5, numbered(5)),
  ),
  answers: [
    'Route A: WARM → WARD → WORD → CORD → COLD. Changed positions: 3, 2, 1, 3.',
    'Route B: WARM → WORM → WORD → CORD → COLD. Changed positions: 2, 2, 1, 3.',
    'Both routes are valid: every step changes exactly one letter and every rung is a common English word.',
  ],
  verification: {
    kind: 'ladder-pair',
    chainA: ['WARM', 'WARD', 'WORD', 'CORD', 'COLD'],
    chainB: ['WARM', 'WORM', 'WORD', 'CORD', 'COLD'],
  },
});

spec('W03-19', {
  summary: 'Repair a broken word ladder: the printed chain FISH to HOPE has one step that changes two letters, so spot the fault and write a corrected ladder ending at LOPE.',
  instructions: 'The printed ladder looks tidy but hides one illegal step where two letters change at once. Mark the faulty rung, explain which two letters changed there, and write a repaired ladder in the table that keeps the good rungs and reaches LOPE (run with a long easy stride) by single-letter steps only.',
  prompts: [
    'Printed ladder to repair: FISH → FIST → LIST → LOST → LOSE → HOPE.',
    'Check each step in order and find the one step that changes two letters instead of one.',
    'Repaired finish clue: the last word means run with a long easy stride and differs from LOSE by one letter.',
    'Repair note: write which rung you replaced and which single letter now changes at that step.',
  ],
  activity: form(
    F('Repaired ladder', ['Rung', 'Word', 'Changed position'], 6, numbered(6)),
    F('Fault report', ['Faulty step', 'Letters that wrongly changed'], 1),
  ),
  answers: [
    'Fault: LOSE → HOPE changes two letters (position 1 L→H and position 3 S→P). Every earlier step changes one letter.',
    'Repaired ladder: FISH → FIST → LIST → LOST → LOSE → LOPE. Changed positions: 3, 1, 2, 4, 3.',
  ],
  verification: {
    kind: 'ladder-repair',
    printed: ['FISH', 'FIST', 'LIST', 'LOST', 'LOSE', 'HOPE'],
    corrected: ['FISH', 'FIST', 'LIST', 'LOST', 'LOSE', 'LOPE'],
  },
});

spec('W03-20', {
  summary: 'Build and verify your own five-letter word ladder: choose start and finish words no more than four steps apart, climb with one-letter changes, and run the printed verification checklist.',
  instructions: 'Design your own ladder on this sheet. Pick a five-letter start word and a finish word that can be reached in at most four single-letter steps, write each rung with its clue, and record the changed position at every step. Finish with the verification checklist: every rung must be a common English word and every step must change exactly one letter.',
  prompts: [
    'Start word idea: pick a five-letter word you can spell confidently, such as PLANT, TRAIN or HEART.',
    'Finish word idea: choose a word within four one-letter changes of your start, then plan each rung before writing.',
    'Verification check 1: cover the answer column and confirm every step changes exactly one letter.',
    'Verification check 2: read each rung aloud; if a rung is not a common English word, change that rung and re-check both neighbours.',
  ],
  activity: form(
    F('My ladder', ['Rung', 'Word', 'Clue for this rung', 'Changed position'], 5, numbered(5)),
    F('Verification', ['Check', 'Done?'], 2, ['Every step changes one letter', 'Every rung is a common word']),
  ),
  answers: [
    'Worked example (two steps): TRAIN → BRAIN → DRAIN with changed positions 1 and 1. Another valid example (two steps): PLANT → PLANK → FLANK with changed positions 4 and 1.',
    'Your ladder may differ. It is correct when every rung is a common English word, every step changes exactly one letter, and the finish word is within four steps of the start.',
  ],
  verification: { kind: 'ladder-build', example: ['TRAIN', 'BRAIN', 'DRAIN'], maxSteps: 4 },
});

// ------------------------------------------------------------ W04 scrambles
function scrambleSpec(slotId, { summary, instructions, items, theme, columns = ['#', 'Scrambled letters', 'Your word', 'Letter check'] }) {
  const enriched = items.map((item) => {
    const word = item.word.toUpperCase();
    let scrambled;
    if (item.fixedStart) {
      scrambled = word;
    } else if (item.phrase) {
      scrambled = word.split(' ').map((part) => scrambleWord(part, `${slotId}:${word}:${part}`)).join(' / ');
    } else {
      scrambled = scrambleWord(word, `${slotId}:${word}`);
    }
    return { ...item, word, scrambled, answer: (item.answer ?? item.word).toUpperCase() };
  });
  const prompts = enriched.map((item, i) => `${i + 1}. ${item.scrambled} (${item.word.replace(/ /g, '').length} letters)${item.clue ? ` — clue: ${item.clue}` : ''}.`);
  const answers = enriched.map((item, i) => `${i + 1}. ${item.answer}${item.clue ? ` — ${item.clue}` : ''}.`);
  return spec(slotId, {
    summary,
    instructions,
    prompts,
    activity: form(F(theme ?? 'Scrambles', columns, enriched.length, numbered(enriched.length))),
    answers,
    verification: {
      kind: 'scrambles',
      items: enriched.map(({ word, scrambled, answer, clue }) => ({ word, scrambled, ...(answer !== word ? { answer } : {}), ...(clue ? { clue } : {}) })),
    },
  });
}

scrambleSpec('W04-03', {
  summary: 'Eight weather word scrambles — THUNDER, RAINBOW, BREEZE, STORM, CLOUD, SNOW, HAIL and FROST — for a rainy-day or seasons-themed puzzle page.',
  instructions: 'Every scrambled word below names something about the weather. Unscramble each set of letters into a weather word, using each letter exactly once, and tick the letter-check box when your word uses the same letters as the scramble. The printed answer key comes last, so cover it until every row is finished.',
  theme: 'Weather scrambles',
  items: [
    { word: 'THUNDER', clue: 'the loud rumble that follows lightning' },
    { word: 'RAINBOW', clue: 'the coloured arc seen after rain' },
    { word: 'BREEZE', clue: 'a gentle, light wind' },
    { word: 'STORM', clue: 'violent weather with heavy rain and wind' },
    { word: 'CLOUD', clue: 'a white mass of vapour in the sky' },
    { word: 'SNOW', clue: 'soft white flakes that fall in winter' },
    { word: 'HAIL', clue: 'small balls of ice that fall from storm clouds' },
    { word: 'FROST', clue: 'the icy coating on grass on a cold morning' },
  ],
});

scrambleSpec('W04-04', {
  summary: 'Eight transport word scrambles — BICYCLE, TRAIN, AIRPLANE, SUBWAY, FERRY, SCOOTER, TRAM and HELICOPTER — ideal for a travel-themed activity page.',
  instructions: 'Each scramble below hides a way of travelling. Rearrange the letters into a transport word, using every letter exactly once, then tick the letter check. One word is the longest on the page at ten letters, so work through the shorter scrambles first and save the helicopter for last.',
  theme: 'Transport scrambles',
  items: [
    { word: 'BICYCLE', clue: 'a two-wheeled vehicle you pedal' },
    { word: 'TRAIN', clue: 'it runs on rails and carries many passengers' },
    { word: 'AIRPLANE', clue: 'a fixed-wing aircraft with engines' },
    { word: 'SUBWAY', clue: 'underground trains beneath a city' },
    { word: 'FERRY', clue: 'a boat that carries people across water' },
    { word: 'SCOOTER', clue: 'a small two-wheeled vehicle with a step-through frame' },
    { word: 'TRAM', clue: 'a street car that runs on rails set into the road' },
    { word: 'HELICOPTER', clue: 'an aircraft with spinning rotor blades' },
  ],
});

scrambleSpec('W04-05', {
  summary: 'Eight musical instrument scrambles — VIOLIN, GUITAR, PIANO, TRUMPET, FLUTE, DRUM, HARP and CELLO — for a music-room or orchestra activity.',
  instructions: 'Unscramble each set of letters into the name of a musical instrument. Use every letter exactly once and check that your answer has the same letters as the scramble before moving on. When all eight are solved, the answer key lists them in page order.',
  theme: 'Musical instrument scrambles',
  items: [
    { word: 'VIOLIN', clue: 'a small four-string instrument played with a bow' },
    { word: 'GUITAR', clue: 'a six-string instrument strummed or plucked' },
    { word: 'PIANO', clue: 'the keyboard instrument with black and white keys' },
    { word: 'TRUMPET', clue: 'a brass instrument with valves and a flared bell' },
    { word: 'FLUTE', clue: 'a slim woodwind instrument played sideways' },
    { word: 'DRUM', clue: 'a percussion instrument struck with sticks' },
    { word: 'HARP', clue: 'a triangular instrument with many strings' },
    { word: 'CELLO', clue: 'the large bowed string instrument held between the knees' },
  ],
});

scrambleSpec('W04-06', {
  summary: 'Eight animal word scrambles — ELEPHANT, GIRAFFE, OCTOPUS, PENGUIN, KANGAROO, TURTLE, ZEBRA and MONKEY — with a one-line habitat or feature clue on every row.',
  instructions: 'Each scramble hides an animal. Rearrange the letters to name the animal, using each letter exactly once, and use the clue on each row if you get stuck. Cover the answer key on the last lines until all eight animals are found, then check the letter counts row by row.',
  theme: 'Animal scrambles',
  items: [
    { word: 'ELEPHANT', clue: 'the largest land animal, with a trunk' },
    { word: 'GIRAFFE', clue: 'the tallest land animal, with a long neck' },
    { word: 'OCTOPUS', clue: 'a sea creature with eight arms' },
    { word: 'PENGUIN', clue: 'a flightless bird that waddles on ice' },
    { word: 'KANGAROO', clue: 'an Australian marsupial that hops and carries its young in a pouch' },
    { word: 'TURTLE', clue: 'a slow reptile with a hard shell' },
    { word: 'ZEBRA', clue: 'an African horse-like animal with black and white stripes' },
    { word: 'MONKEY', clue: 'a clever primate that often climbs trees' },
  ],
});

scrambleSpec('W04-07', {
  summary: 'Eight library-object scrambles — BOOKSHELF, CATALOG, CHAPTER, NOVEL, STORY, READING, PENCIL and GLOBE — built for a reading-corner or library-visit activity.',
  instructions: 'These eight scrambles all belong in a library or on a reading desk. Unscramble each one using every letter exactly once, reading the clue when a word will not settle. The longest answer has nine letters and names the furniture that holds the collection.',
  theme: 'Library scrambles',
  items: [
    { word: 'BOOKSHELF', clue: 'the furniture that holds a row of books' },
    { word: 'CATALOG', clue: 'the library list of what it owns, searchable by title and author' },
    { word: 'CHAPTER', clue: 'one numbered part of a book' },
    { word: 'NOVEL', clue: 'a long invented story in book form' },
    { word: 'STORY', clue: 'an account of events, real or imagined' },
    { word: 'READING', clue: 'the activity you are doing right now with these words' },
    { word: 'PENCIL', clue: 'a writing tool with a graphite point' },
    { word: 'GLOBE', clue: 'a model of the Earth on a stand' },
  ],
});

scrambleSpec('W04-08', {
  summary: 'Eight tool word scrambles — HAMMER, WRENCH, PLIERS, SAW, DRILL, LEVEL, TAPE and CHISEL — for a workshop, DIY or Maker-themed puzzle.',
  instructions: 'Every scramble below names a hand tool. Rearrange the letters into the tool word, using each letter exactly once, then tick the letter check. The three-letter answer is the oldest tool on the page, and the answer key appears after the last row.',
  theme: 'Tool scrambles',
  items: [
    { word: 'HAMMER', clue: 'it drives nails with a swinging head' },
    { word: 'WRENCH', clue: 'it turns nuts and bolts' },
    { word: 'PLIERS', clue: 'hinged jaws for gripping and bending wire' },
    { word: 'SAW', clue: 'a toothed blade for cutting wood' },
    { word: 'DRILL', clue: 'it makes holes with a spinning bit' },
    { word: 'LEVEL', clue: 'a straight bar with a bubble that shows flatness' },
    { word: 'TAPE', clue: 'a flexible strip for measuring length' },
    { word: 'CHISEL', clue: 'a bevelled blade for carving wood or stone' },
  ],
});

scrambleSpec('W04-09', {
  summary: 'Eight sports word scrambles — SOCCER, TENNIS, BASKETBALL, VOLLEYBALL, BASEBALL, HOCKEY, SKATING and RUNNING — one clued scramble for each game or activity.',
  instructions: 'Unscramble each set of letters into a sport or sporting activity, using every letter exactly once. The clue on each row tells you where the game is played or what it needs, and the two ten-letter answers name ball games played over a net or through a hoop.',
  theme: 'Sports scrambles',
  items: [
    { word: 'SOCCER', clue: 'also called football in most of the world; scored with goals' },
    { word: 'TENNIS', clue: 'played with rackets over a net on a court' },
    { word: 'BASKETBALL', clue: 'shooting a ball through a hoop ten feet up' },
    { word: 'VOLLEYBALL', clue: 'teams volley a ball over a high net' },
    { word: 'BASEBALL', clue: 'played with a bat, a diamond and nine innings' },
    { word: 'HOCKEY', clue: 'played on ice with sticks and a puck' },
    { word: 'SKATING', clue: 'gliding on blades across ice' },
    { word: 'RUNNING', clue: 'racing on foot, from sprints to marathons' },
  ],
});

scrambleSpec('W04-10', {
  summary: 'Eight space word scrambles — ASTRONAUT, PLANET, GALAXY, COMET, ORBIT, ROCKET, STAR and MOON — a tidy night-sky set with clues on every row.',
  instructions: 'Each scramble names something from space travel or the night sky. Rearrange the letters into the space word, using each letter exactly once, and check the letter count before you trust the answer. The nine-letter word is the person who travels on the rocket.',
  theme: 'Space scrambles',
  items: [
    { word: 'ASTRONAUT', clue: 'a person trained to travel in space' },
    { word: 'PLANET', clue: 'a large body that orbits a star, such as Earth or Mars' },
    { word: 'GALAXY', clue: 'a huge gathering of stars, gas and dust' },
    { word: 'COMET', clue: 'an icy visitor with a glowing tail' },
    { word: 'ORBIT', clue: 'the curved path one body takes around another' },
    { word: 'ROCKET', clue: 'the vehicle that launches into space on a pillar of fire' },
    { word: 'STAR', clue: 'a huge ball of glowing gas, like our Sun' },
    { word: 'MOON', clue: 'the natural satellite that circles the Earth' },
  ],
});

scrambleSpec('W04-11', {
  summary: 'Eight clue-supported four-letter scrambles — CAKE, TREE, FISH, BIRD, BOOK, LAMP, MOON and STAR — a gentle first scramble page for younger solvers.',
  instructions: 'These are short scrambles with a clue on every row. Read the clue, shuffle the four letters in your head until a word matches it, and write the word using all four letters exactly once. Print the answer key at the end is your checker, so cover it until all eight rows are done.',
  theme: 'Four-letter scrambles',
  items: [
    { word: 'CAKE', clue: 'a sweet baked treat for birthdays' },
    { word: 'TREE', clue: 'it has a trunk, branches and leaves' },
    { word: 'FISH', clue: 'it swims and breathes through gills' },
    { word: 'BIRD', clue: 'most can fly; it has feathers and a beak' },
    { word: 'BOOK', clue: 'bound pages you read' },
    { word: 'LAMP', clue: 'it gives light on a desk or table' },
    { word: 'MOON', clue: 'it shines in the night sky and circles Earth' },
    { word: 'STAR', clue: 'a glowing point of light in the night sky' },
  ],
});

scrambleSpec('W04-12', {
  summary: 'Eight clue-supported five-letter scrambles — APPLE, WATER, MUSIC, HAPPY, LIGHT, PLANT, QUICK and DANCE — moving up a letter from the four-letter page.',
  instructions: 'Each row gives five scrambled letters and a clue. Rearrange the letters into the clued word, using every letter exactly once, and tick the letter check when your word matches the scramble. If a clue fits two words, the letter check will tell you which one uses the printed letters.',
  theme: 'Five-letter scrambles',
  items: [
    { word: 'APPLE', clue: 'a round fruit that grows on trees' },
    { word: 'WATER', clue: 'the clear liquid that fills oceans and taps' },
    { word: 'MUSIC', clue: 'organised sounds made by instruments or voices' },
    { word: 'HAPPY', clue: 'feeling glad and pleased' },
    { word: 'LIGHT', clue: 'what a lamp gives off; also the opposite of heavy' },
    { word: 'PLANT', clue: 'a living thing that grows from a seed in soil' },
    { word: 'QUICK', clue: 'moving fast; finished in a short time' },
    { word: 'DANCE', clue: 'moving rhythmically to music' },
  ],
});

scrambleSpec('W04-13', {
  summary: 'Eight clue-supported six-letter scrambles — GARDEN, WINTER, SUMMER, SILVER, GOLDEN, BRIDGE, CASTLE and FOREST — for confident solvers ready for longer words.',
  instructions: 'These scrambles are six letters long, with a clue on every row. Unscramble each one using all six letters exactly once, then use the letter check to prove your answer matches. Two of the answers are seasons, and two are shiny metals used for medals and jewellery.',
  theme: 'Six-letter scrambles',
  items: [
    { word: 'GARDEN', clue: 'a plot of soil where flowers or vegetables grow' },
    { word: 'WINTER', clue: 'the coldest season, with snow and short days' },
    { word: 'SUMMER', clue: 'the warmest season, with long bright days' },
    { word: 'SILVER', clue: 'a shiny grey precious metal, second-place medals' },
    { word: 'GOLDEN', clue: 'made of shining yellow gold; also a warm colour of light' },
    { word: 'BRIDGE', clue: 'a structure built to cross a river or road' },
    { word: 'CASTLE', clue: 'a large fortified medieval home of kings and knights' },
    { word: 'FOREST', clue: 'a large area densely covered with trees' },
  ],
});

scrambleSpec('W04-14', {
  summary: 'Eight clue-supported seven-letter scrambles — RAINBOW, THUNDER, JOURNEY, PICTURE, MORNING, LIBRARY, BETWEEN and COUNTRY — the longest set in this anagram batch.',
  instructions: 'Each scramble is seven letters long and carries its own clue. Rearrange the letters into the clued word, using every letter exactly once, and finish with the letter check on every row. Work slowly: with seven letters, crossing off each used letter on the scramble stops repeats and omissions.',
  theme: 'Seven-letter scrambles',
  items: [
    { word: 'RAINBOW', clue: 'the coloured arc that appears in the sky after rain' },
    { word: 'THUNDER', clue: 'the crash of sound after lightning' },
    { word: 'JOURNEY', clue: 'a trip from one place to another' },
    { word: 'PICTURE', clue: 'a painting, drawing or photograph' },
    { word: 'MORNING', clue: 'the early part of the day after sunrise' },
    { word: 'LIBRARY', clue: 'a place where books are borrowed and read' },
    { word: 'BETWEEN', clue: 'in the space separating two things' },
    { word: 'COUNTRY', clue: 'a nation with its own land and government' },
  ],
});

scrambleSpec('W04-15', {
  summary: 'Six compound-word scrambles — SUNFLOWER, BUTTERFLY, RAINBOW, BOOKCASE, SNOWBALL and MOONLIGHT — where each answer is two whole words joined together.',
  instructions: 'Every answer on this page is a compound word: two complete words pushed together with no long connecting letters to hide the join. Unscramble the letters into the compound word, then draw a slash at the join and write the two parts underneath before checking the letter count.',
  theme: 'Compound-word scrambles',
  items: [
    { word: 'SUNFLOWER', clue: 'SUN + FLOWER: a tall yellow garden plant that faces the sun' },
    { word: 'BUTTERFLY', clue: 'BUTTER + FLY: a winged insect with coloured wings' },
    { word: 'RAINBOW', clue: 'RAIN + BOW: the coloured arc after a storm' },
    { word: 'BOOKCASE', clue: 'BOOK + CASE: furniture built to hold books' },
    { word: 'SNOWBALL', clue: 'SNOW + BALL: a ball packed from soft snow' },
    { word: 'MOONLIGHT', clue: 'MOON + LIGHT: the silvery light the moon gives' },
  ],
});

scrambleSpec('W04-16', {
  summary: 'Six two-word phrase scrambles — ICE CREAM, HOT DOG, BUS STOP, TRAFFIC JAM, NIGHT LIGHT and BEACH BALL — with the word break shown by a slash in the scramble.',
  instructions: 'Each answer is a familiar two-word phrase. The slash in the scramble marks the break between the two words, but the letters inside each part are still shuffled. Unscramble both parts, using every given letter exactly once, and write the phrase with its space in the word column.',
  theme: 'Two-word phrase scrambles',
  items: [
    { word: 'ICE CREAM', phrase: true, clue: 'a frozen sweet dessert eaten from a cone or tub' },
    { word: 'HOT DOG', phrase: true, clue: 'a sausage served in a long soft bun' },
    { word: 'BUS STOP', phrase: true, clue: 'the marked place where buses pick up passengers' },
    { word: 'TRAFFIC JAM', phrase: true, clue: 'a blockage of vehicles barely moving on a road' },
    { word: 'NIGHT LIGHT', phrase: true, clue: 'a small lamp left on softly through the night' },
    { word: 'BEACH BALL', phrase: true, clue: 'a large inflatable ball used at the seaside' },
  ],
});

scrambleSpec('W04-17', {
  summary: 'Eight anagram pairs: read the first word, rearrange all its letters, and find the second word its clue describes — LISTEN to SILENT, ELBOW to BOWEL, NIGHT to THING and more.',
  instructions: 'Each row starts with a printed word. Rearrange all of its letters — no letter added, none removed — to make the second word described by the clue, and write it in the answer column. Every pair uses exactly the same letters, so the letter check passes only when both words share the same multiset.',
  theme: 'Anagram pairs',
  items: [
    { word: 'LISTEN', fixedStart: true, answer: 'SILENT', clue: 'rearranged, it means making little or no noise' },
    { word: 'ELBOW', fixedStart: true, answer: 'BOWEL', clue: 'rearranged, it means part of the digestive tract' },
    { word: 'NIGHT', fixedStart: true, answer: 'THING', clue: 'rearranged, it means an object or item' },
    { word: 'HEART', fixedStart: true, answer: 'EARTH', clue: 'rearranged, it means the planet we live on' },
    { word: 'TEAM', fixedStart: true, answer: 'MATE', clue: 'rearranged, it means a friend or partner' },
    { word: 'DANGER', fixedStart: true, answer: 'GARDEN', clue: 'rearranged, it means a place where flowers grow' },
    { word: 'RACE', fixedStart: true, answer: 'CARE', clue: 'rearranged, it means to look after or tend to' },
    { word: 'SALT', fixedStart: true, answer: 'LAST', clue: 'rearranged, it means the final or latest' },
  ],
});

spec('W04-18', (() => {
  const items = [
    { shown: 'SCARE', result: 'CARE', removedAt: 1 },
    { shown: 'BREAD', result: 'BEAD', removedAt: 2 },
    { shown: 'GLAND', result: 'LAND', removedAt: 1 },
    { shown: 'CHAIR', result: 'HAIR', removedAt: 1 },
    { shown: 'TRAIN', result: 'RAIN', removedAt: 1 },
    { shown: 'STONE', result: 'TONE', removedAt: 1 },
    { shown: 'SWEAR', result: 'WEAR', removedAt: 1 },
    { shown: 'PEACH', result: 'EACH', removedAt: 1 },
  ];
  for (const item of items) {
    const rebuilt = item.shown.slice(0, item.removedAt - 1) + item.shown.slice(item.removedAt);
    if (rebuilt !== item.result) throw new Error(`W04-18: ${item.shown} minus letter ${item.removedAt} is ${rebuilt}, not ${item.result}`);
    item.removedLetter = item.shown[item.removedAt - 1];
  }
  return {
    summary: 'Extra-letter repair: each printed word hides one letter too many — remove it and a common word appears, from SCARE down to CARE and BREAD down to BEAD.',
    instructions: 'Every word below contains exactly one extra letter. Delete that single letter — and only that letter, keeping the rest in order — to leave a common English word, then write the letter you removed and its position counting from the left. If removing your chosen letter does not leave a real word, try the next position.',
    prompts: items.map((item, i) => `${i + 1}. ${item.shown} — remove one letter to leave a common word.`),
    activity: form(F('Extra-letter removals', ['#', 'Printed word', 'Letter removed', 'Position', 'Word that remains'], items.length, numbered(items.length))),
    answers: items.map((item, i) => `${i + 1}. ${item.shown} → ${item.result} (removed ${item.removedLetter} at position ${item.removedAt}).`),
    verification: { kind: 'extra-letter', items },
  };
})());

spec('W04-19', (() => {
  const planItems = [
    { word: 'GARDEN', faulty: false },
    { word: 'PLANET', faulty: true, wrongLetter: 'K' },
    { word: 'WINTER', faulty: false },
    { word: 'CASTLE', faulty: false },
    { word: 'BRIDGE', faulty: true, wrongLetter: 'Z' },
    { word: 'SILVER', faulty: false },
    { word: 'FOREST', faulty: false },
    { word: 'HARBOR', faulty: false },
  ];
  const items = planItems.map(({ word, faulty, wrongLetter }) => {
    const correct = scrambleWord(word, `W04-19:${word}`);
    if (!faulty) return { word, printed: correct, correct, faulty: false };
    const printed = wrongLetter + correct.slice(1);
    if (printed === correct) throw new Error(`W04-19: faulty scramble for ${word} did not change`);
    return { word, printed, correct, faulty: true, wrongLetter };
  });
  const faultyItems = items.filter((item) => item.faulty);
  return {
    summary: 'Repair the letter-count errors: eight scrambles are printed against their clue words, but two of them secretly swap in a wrong letter — find the faults and rewrite corrected scrambles.',
    instructions: 'For each row, check the printed scramble letter by letter against its clue word. Six rows are exact anagrams. Two rows are faulty: one letter has been replaced by a letter that does not belong to the word at all. Mark those rows, name the wrong letter that was swapped in, and write a corrected scramble using exactly the clue word’s letters.',
    prompts: items.map((item, i) => `${i + 1}. Clue word: ${item.word}. Printed scramble: ${item.printed}.`),
    activity: form(F('Letter-count repair', ['#', 'Clue word', 'OK or faulty?', 'Wrong letter', 'Corrected scramble'], items.length, numbered(items.length))),
    answers: [
      ...faultyItems.map((item) => `Faulty row for ${item.word}: printed ${item.printed} contains ${item.wrongLetter}, which is not one of the letters of ${item.word}. Corrected scramble: ${item.correct}.`),
      `The other six rows are exact anagrams: ${items.filter((i) => !i.faulty).map((i) => `${i.word} (${i.printed})`).join('; ')}.`,
    ],
    verification: { kind: 'repair', items },
  };
})());

spec('W04-20', {
  summary: 'Make-your-own scrambles: choose eight words, scramble each one fairly, write a clue a partner can solve from, and swap sheets for the final letter check.',
  instructions: 'This page hands the puzzle-making to you. Choose a word, write it in the word column, then scramble its letters on the next line — every letter used exactly once, and the scramble must not accidentally spell the word itself. Write a short clue for a partner, then swap sheets: your partner solves from the clue and scramble, and you check their letters against your word.',
  prompts: [
    'Starter word ideas: pick words your partner will know something about, such as HARBOR, WINDOW, MEADOW or BRIDGE.',
    'Fair-scramble rule: use each letter of your word exactly once and shuffle until the result is not the word itself.',
    'Partner check 1: after swapping, confirm your partner’s answer uses exactly the letters you printed.',
    'Partner check 2: if your partner solved a different word with the same letters, your clue needs one more detail — add it and swap back.',
  ],
  activity: form(
    F('Make your own scrambles', ['#', 'Your word', 'Your scramble', 'Clue for a partner'], 8, numbered(8)),
    F('Partner check', ['Check', 'Done?'], 3, ['Every letter used exactly once', 'Scramble is not the word itself', 'Partner solved it from the clue']),
  ),
  answers: [
    'Worked example: word GARDEN scrambled as NEDGAR with the clue “a place where flowers grow” — every letter of GARDEN appears exactly once in NEDGAR, and NEDGAR is not the word itself.',
    'Any row is correct when the scramble is an exact rearrangement of the word (same letters, same count) and a partner can reach the word from the scramble plus clue. There is no single right scramble.',
  ],
  verification: { kind: 'make-your-own', example: { word: 'GARDEN', scrambled: 'NEDGAR' } },
});

// -------------------------------------------------------------------- W05 ciphers
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function caesar(message, shift) {
  const step = ((shift % 26) + 26) % 26;
  return message.toUpperCase().split('').map((ch) => (/[A-Z]/.test(ch) ? ALPHABET[(ALPHABET.indexOf(ch) + step) % 26] : ch)).join('');
}

function atbash(message) {
  return message.toUpperCase().split('').map((ch) => (/[A-Z]/.test(ch) ? ALPHABET[25 - ALPHABET.indexOf(ch)] : ch)).join('');
}

function numberCode(message) {
  return message.toUpperCase().split(' ').map((word) => word.split('').map((ch) => ALPHABET.indexOf(ch) + 1).join('-')).join('  ');
}

const SYMBOL_POOL = ['●', '▲', '■', '◆', '★', '☀', '☾', '♥', '♣', '♠', '✚', '⬟', '⬢', '◐', '◑', '◎', '✿'];

function symbolKeyFor(message) {
  const key = {};
  let next = 0;
  for (const ch of message.toUpperCase()) {
    if (/[A-Z]/.test(ch) && !(ch in key)) {
      key[ch] = SYMBOL_POOL[next];
      next += 1;
    }
    if (next > SYMBOL_POOL.length) throw new Error('symbol pool exhausted');
  }
  return key;
}

function substitute(message, key) {
  return message.toUpperCase().split('').map((ch) => (/[A-Z]/.test(ch) ? key[ch] : ch)).join('');
}

function decodeCheck(style, encoded, message, extra) {
  let decoded;
  if (style === 'caesar') decoded = caesar(encoded, -extra.shift);
  else if (style === 'atbash') decoded = atbash(encoded);
  else if (style === 'number') decoded = encoded.split(/\s+/).map((group) => group.split('-').map((n) => ALPHABET[Number(n) - 1]).join('')).join(' ');
  else if (style === 'substitution') {
    const inverse = Object.fromEntries(Object.entries(extra.key).map(([letter, symbol]) => [symbol, letter]));
    decoded = encoded.split('').map((ch) => inverse[ch] ?? ch).join('');
  }
  if (decoded !== message.toUpperCase()) throw new Error(`round-trip failed for ${style}: ${decoded} !== ${message}`);
}

function cipherSpec(slotId, { style, message, shift, keyLetters, summary, instructions, hint, keyLine }) {
  const upper = message.toUpperCase();
  let encoded;
  let key;
  const extra = {};
  if (style === 'caesar') { encoded = caesar(upper, shift); extra.shift = shift; }
  else if (style === 'atbash') encoded = atbash(upper);
  else if (style === 'number') encoded = numberCode(upper);
  else if (style === 'substitution') {
    key = symbolKeyFor(upper);
    encoded = substitute(upper, key);
    extra.key = key;
  }
  decodeCheck(style, encoded, upper, extra);
  const wordCount = upper.split(' ').length;
  const keyText = style === 'substitution'
    ? (keyLetters ? `Printed key (partial): ${keyLetters.map((letter) => `${letter}=${key[letter]}`).join(', ')}.` : `Full key: ${Object.entries(key).map(([letter, symbol]) => `${letter}=${symbol}`).join(', ')}.`)
    : keyLine;
  return spec(slotId, {
    summary,
    instructions,
    prompts: [
      encoded,
      hint,
      `Decoder key: ${keyText}`,
    ],
    activity: form(F('Decoding', ['#', 'Decoded word', 'Check'], wordCount, numbered(wordCount))),
    answers: [
      upper,
      `Decoder key: ${keyText}`,
    ],
    verification: { kind: 'cipher', style, message: upper, encoded, ...(shift ? { shift } : {}), ...(key ? { key, keyLetters: keyLetters ?? Object.keys(key) } : {}), keyText },
  });
}

cipherSpec('W05-10', {
  style: 'caesar', shift: 1, message: 'READ BOOKS EVERY DAY',
  summary: 'A first Caesar cipher with the gentlest shift: every letter of the hidden sentence moved one place forward, so B hides A and every other letter follows the same one-step rule.',
  instructions: 'This cipher was made by sliding every letter of a plain sentence one place forward in the alphabet, wrapping from Z back to A when needed. To decode it, slide each cipher letter one place backward and write the plain word in the decoding table. The one-line hint below spells out the rule, and the printed answer key confirms the message when your table is full.',
  hint: 'Hint: shift each cipher letter back one place in the alphabet (A comes from B, B from C, and Z from A).',
  keyLine: 'each cipher letter moves one step back in the alphabet (wrapping Z to A).',
});

cipherSpec('W05-11', {
  style: 'caesar', shift: 2, message: 'KEEP YOUR DESK TIDY',
  summary: 'A two-step Caesar cipher hiding a tidy-desk reminder: each plain letter slipped two places forward, so the solver must shift every cipher letter back two to read it.',
  instructions: 'Here the encoder slid every letter of the plain sentence two places forward in the alphabet. Decode by sliding each cipher letter back two places, word by word, writing each decoded word before moving to the next. If a word looks almost right, recheck the slide count on its first letter before touching the rest.',
  hint: 'Hint: shift each cipher letter back two places in the alphabet.',
  keyLine: 'each cipher letter moves two steps back in the alphabet (wrapping past A to Y and Z).',
});

cipherSpec('W05-12', {
  style: 'caesar', shift: 4, message: 'PRACTICE MAKES PERFECT',
  summary: 'A four-step Caesar cipher encoding the familiar proverb PRACTICE MAKES PERFECT, printed with a decoder hint so the focus stays on steady letter-by-letter work.',
  instructions: 'A Caesar cipher here shifted every letter of a well-known saying four places forward in the alphabet. Decode slowly, letter by letter, shifting each cipher letter back four places and writing the decoded word in the table. The saying should start to make sense by the second word.',
  hint: 'Hint: shift each cipher letter back four places in the alphabet.',
  keyLine: 'each cipher letter moves four steps back in the alphabet (wrapping past A when needed).',
});

cipherSpec('W05-13', {
  style: 'caesar', shift: 5, message: 'THE MAP HIDES THE KEYS',
  summary: 'A five-step Caesar cipher for a treasure-map sentence: shifting back five places turns each coded word into the plain clue THE MAP HIDES THE KEYS.',
  instructions: 'This cipher slid every letter of a treasure clue five places forward in the alphabet. Work through the coded words from left to right, shifting each cipher letter back five places to recover the plain sentence. Keep the alphabet strip in mind for letters that slip past A and wrap around to Z.',
  hint: 'Hint: shift each cipher letter back five places in the alphabet.',
  keyLine: 'each cipher letter moves five steps back in the alphabet (wrapping past A to V–Z).',
});

cipherSpec('W05-14', {
  style: 'caesar', shift: 3, message: 'ZEBRA CROSSING AHEAD',
  summary: 'A wraparound Caesar cipher: a three-step shift pushes plain Z, X and Y past the end of the alphabet and back to A, B and C, so the printed code teaches the wrap rule.',
  instructions: 'This Caesar cipher shifted every letter three places forward, and several letters ran off the end of the alphabet and wrapped around to the start — that wrap is the lesson of this page. When decoding, shift each cipher letter back three places and wrap below A back up to Z. Notice which coded letters (shortly after A) came from the end of the alphabet.',
  hint: 'Hint: shift back three places, wrapping below A back to Z — coded A, B and C came from X, Y and Z.',
  keyLine: 'each cipher letter moves three steps back in the alphabet, wrapping from A back to Z.',
});

cipherSpec('W05-15', {
  style: 'atbash', message: 'GO TO THE LIBRARY',
  summary: 'An introduction to the reverse-alphabet (Atbash) cipher: A swaps with Z, B with Y and so on, turning a short library errand into a mirrored code.',
  instructions: 'This cipher uses the reverse alphabet: A becomes Z, B becomes Y, C becomes X, and every letter swaps with its mirror partner. There is no shift to guess — simply replace each coded letter with the letter the same distance from the other end of the alphabet. Write the decoded words in the table and check the short middle word when you reach it.',
  hint: 'Hint: mirror each letter in the alphabet — A↔Z, B↔Y, C↔X, D↔W, and so on to M↔N.',
  keyLine: 'replace each cipher letter with its reverse-alphabet mirror (A↔Z, B↔Y, … M↔N); encoding and decoding use the same rule.',
});

cipherSpec('W05-16', {
  style: 'atbash', message: 'ACTIONS SPEAK LOUDER THAN WORDS',
  summary: 'A short proverb in reverse-alphabet cipher: ACTIONS SPEAK LOUDER THAN WORDS mirrored letter-for-letter, giving a longer decode with a satisfying payoff line.',
  instructions: 'Decode this proverb with the reverse-alphabet rule: each letter swaps with its mirror at the opposite end of the alphabet (A↔Z, B↔Y, and so on). The cipher uses only the same rule from start to finish, so once the first word cracks, the rest of the saying follows word by word. Write each decoded word in the table before checking the answer key.',
  hint: 'Hint: mirror every letter — swap each cipher letter for the one the same distance from the far end of the alphabet.',
  keyLine: 'replace each cipher letter with its reverse-alphabet mirror (A↔Z, B↔Y, … M↔N).',
});

cipherSpec('W05-17', {
  style: 'number', message: 'MEET AT NOON',
  summary: 'A number-to-letter cipher (A=1 … Z=26) coding the meeting plan MEET AT NOON: each hyphenated number group is one word, decoded with a printed alphabet-number strip.',
  instructions: 'In this cipher every letter was replaced by its position in the alphabet: A=1, B=2, and so on up to Z=26. Numbers joined by hyphens belong to the same word, and gaps separate words. Use the hint strip to turn each number back into a letter, assembling one word at a time in the decoding table.',
  hint: 'Hint: A=1, B=2, C=3, D=4, E=5, F=6, G=7, H=8, I=9, J=10, K=11, L=12, M=13, N=14, O=15, P=16, Q=17, R=18, S=19, T=20, U=21, V=22, W=23, X=24, Y=25, Z=26.',
  keyLine: 'convert each number to the letter at that alphabet position (1=A … 26=Z), reading hyphen groups as single words.',
});

cipherSpec('W05-18', {
  style: 'number', message: 'BRING EXTRA PENCILS',
  summary: 'A grouped number-to-letter cipher coding BRING EXTRA PENCILS: longer hyphen groups with two-digit numbers past 9, so the decoder must keep two-digit positions straight.',
  instructions: 'Every letter of the hidden message became its alphabet position (A=1 … Z=26), grouped by hyphens into words. Decode each group number by number, taking care with the two-digit positions in the twenties. The three decoded words form a school-bag reminder, which is a handy sense-check as you go.',
  hint: 'Hint: A=1 … I=9, J=10 … R=18, S=19 … Z=26, with each hyphen group making one word.',
  keyLine: 'convert each number to the letter at that alphabet position (1=A … 26=Z); hyphen groups spell single words.',
});

cipherSpec('W05-19', {
  style: 'substitution', message: 'GARDEN PATHS LEAD HOME',
  summary: 'A symbol substitution cipher with a full printed key: every letter of GARDEN PATHS LEAD HOME was swapped for a unique symbol, and the key underneath maps each symbol back to its letter.',
  instructions: 'In a substitution cipher each letter of the plain message was swapped for its own private symbol, always the same symbol for the same letter. This page prints the full key for every letter in the message, so decoding is a careful matching exercise: find each symbol in the key, write its letter in the table, and finish the sentence word by word.',
  hint: 'Hint: use the full printed key below — locate each symbol in the code, read across to its letter, and build each word.',
});

cipherSpec('W05-20', {
  style: 'substitution', message: 'MOONLIGHT SHINES OVER OCEANS', keyLetters: ['M', 'O', 'N', 'L', 'I', 'G', 'H', 'T'],
  summary: 'A symbol substitution cipher with only a partial key: MOONLIGHT is fully keyed, and the remaining symbols for SHINES OVER OCEANS must be deduced from repeating patterns.',
  instructions: 'This substitution cipher gives you the key for only some of its symbols — the whole first word is keyed, and the rest is detective work. Decode the keyed word first, then use repeating symbols and word patterns to deduce the unkeyed letters: the same symbol always means the same letter, and no two symbols share a letter. Record each deduction in the table as you solve it.',
  hint: 'Hint: the printed partial key opens the first word; after that, match repeated symbols and word shapes to deduce the missing letters.',
});

// ------------------------------------------------- W09 conversation games
function conversationSpec(slotId, { summary, instructions, prompts, sections }) {
  return spec(slotId, {
    summary,
    instructions,
    prompts,
    activity: form(...sections),
    verification: { kind: 'open-response' },
  });
}

conversationSpec('W09-03', {
  summary: 'A one-line story chain: each player adds a single sentence that begins with the last word of the sentence before, growing a story nobody planned alone.',
  instructions: 'Sit in a circle or pass the page around. Read the starter sentence aloud, then add exactly one short sentence that begins with the last word of the sentence before yours. Keep each sentence to one line, listen hard for that final word, and stop after eight turns to read the whole chain back from the start.',
  prompts: [
    'Starter sentence: Mina found a silver key under the garden gate.',
    'Rule: your sentence must begin with the last word of the sentence before it, whatever that word is.',
    'After eight turns, read the chain aloud and underline the sentence that surprised you most.',
  ],
  sections: [
    F('Story chain', ['Turn', 'One sentence', 'Last word I handed on'], 8, numbered(8)),
    F('Reflection', ['Prompt'], 2, ['Hardest join', 'Best sentence']),
  ],
});

conversationSpec('W09-04', {
  summary: 'A category circle game: players race around the table naming items in a category, and the writing grid keeps score of every word that survives without repeating.',
  instructions: 'Choose the first category together, then take turns going around the circle naming one item from it that nobody has said yet. The writer records every accepted word in the grid; repeats, hesitations over five seconds, or words outside the category end that round. Start a new category for each round and try to fill every box.',
  prompts: [
    'Round 1 category: things that live in water.',
    'Round 2 category: things in a kitchen drawer.',
    'Round 3 category: words that rhyme with DAY (say, PLAY, WAY …).',
    'Scoring: one point per accepted word; the round ends at the first repeat or out-of-category answer.',
  ],
  sections: [
    F('Category rounds', ['Round category', 'Words accepted in order', 'Points'], 3, ['Things in water', 'Kitchen drawer', 'Rhymes with DAY']),
  ],
});

conversationSpec('W09-05', {
  summary: 'Explain an everyday object to a visitor from another planet: define an umbrella from scratch without using any word the alien could not learn from the explanation itself.',
  instructions: 'Pretend your listener has just arrived from a planet with no rain, no handles and no such thing as an umbrella. Explain what it is, what each part does, and when you would use it, using plain words a newcomer could follow. Your partner plays the alien and asks three questions before deciding whether they could use one correctly.',
  prompts: [
    'Choose your object: an umbrella, a zipper, a bicycle pump or a pair of scissors.',
    'Alien question starters: “What is it for?” “What does this part do?” “What happens if I use it wrong?”',
    'Finish by writing the one sentence that best sums up your object’s job.',
  ],
  sections: [
    F('Explain it from scratch', ['Part or idea', 'How I explained it'], 5),
    F('Alien questions', ['Question the alien asked', 'My answer'], 3),
  ],
});

conversationSpec('W09-06', {
  summary: 'Two clues and a word: write two sneaky clues for a hidden word — one about what it does, one about what it looks like — then swap and guess from the pair.',
  instructions: 'Pick a word your partner knows well but will not guess instantly, then write two clues for it: one describing what it does or where you find it, and one describing how it looks or sounds. Swap pages, guess each other’s words from the two clues alone, and score one point for a first-guess solve.',
  prompts: [
    'Worked example — word: PIANO. Clue 1 (what it does): you press its keys and black-and-white bars sing back. Clue 2 (how it looks): a long box that often stands against a wall.',
    'Your turn: choose a word, then write a doing-clue and a look-clue in the grid — neither clue may contain the word itself.',
    'Guessing rule: one guess per clue pair; if the guess is wrong, the clue writer may add a third clue.',
  ],
  sections: [
    F('Clue cards', ['Hidden word', 'Clue 1: what it does', 'Clue 2: how it looks'], 4, numbered(4)),
    F('Guesses', ['Partner’s guess', 'Correct?'], 4),
  ],
});

conversationSpec('W09-07', {
  summary: 'A follow-up question ladder: start from one announcement and keep asking “and then what?” and “why?” until six linked questions lead somewhere nobody expected.',
  instructions: 'Read the starter announcement, then climb the ladder one question at a time: each new question must follow from the answer to the one before it, and either starts with “And then what…?” or “Why…?”. Write both the question and the short answer you imagine, all the way to the sixth rung, then read the ladder aloud.',
  prompts: [
    'Starter announcement: Our town is planting a community garden behind the library.',
    'Rung pattern: question, imagined answer, next question — six rungs in all.',
    'Finish by starring the rung where the ladder changed direction most.',
  ],
  sections: [
    F('Question ladder', ['Rung', 'Follow-up question', 'Imagined answer'], 6, numbered(6)),
  ],
});

conversationSpec('W09-08', {
  summary: 'Compare two objects side by side: a bicycle and a bus are measured on wheels, speed, cost and passengers, with a verdict sentence to defend at the end.',
  instructions: 'Fill the comparison grid for a bicycle and a bus by naming how each object measures up on wheels, usual speed, what it costs, and how many people it carries. For every row, decide which object “wins” and note why in a word or two. End with a verdict sentence naming the better machine for a rainy Tuesday — and for a trip across town.',
  prompts: [
    'Objects to compare: a bicycle and a bus.',
    'Rows to complete: wheels, usual speed, cost to run, passengers carried, best weather for it.',
    'Verdict rule: one sentence for a rainy Tuesday, one for a journey across town.',
  ],
  sections: [
    F('Side-by-side comparison', ['Feature', 'Bicycle', 'Bus', 'Winner and why'], 5, ['Wheels', 'Usual speed', 'Cost to run', 'Passengers carried', 'Best weather for it']),
  ],
});

conversationSpec('W09-09', {
  summary: 'A map directions relay: describe a route from the park gate to the bakery using only landmarks and turns, while a partner draws along and reports back each landmark.',
  instructions: 'One player looks at the map grid below and gives directions out loud, one step at a time; the other draws the route on a copy of the grid and repeats each landmark back before the next step. Turns must name a landmark the whole party can see, never “go that way”. Swap roles and draw the return route in a different colour.',
  prompts: [
    'Map landmarks: park gate at the bottom, fountain in the middle, bakery at the top right, market stalls on the left.',
    'Direction rule: every instruction names a landmark and a turn — “walk to the fountain, then turn left”.',
    'Check: the drawing partner repeats each landmark aloud before you give the next step.',
  ],
  sections: [
    F('Route instructions', ['Step', 'Direction given', 'Landmark reached'], 6, numbered(6)),
    F('Return route', ['Step', 'Direction given', 'Landmark reached'], 4, numbered(4)),
  ],
});

conversationSpec('W09-10', {
  summary: 'Listen and sketch: one player describes a hidden picture in words only, the other draws from the description, and the pair compare the sketch with the original at the end.',
  instructions: 'Player A studies the picture prompt below (or draws a quick one on a separate sheet) while Player B keeps their eyes down and sketch paper ready. Player A describes the scene part by part — shapes, positions, sizes — without ever saying “draw a …” as an instruction to copy. At the end, compare the sketch with the original and mark which details survived best.',
  prompts: [
    'Picture to describe: a house with a round window on the left, a chimney on the right, and a tall tree behind it; three birds above and a path leading to the door.',
    'Describing rule: positions first (left, right, above, behind), then shapes and sizes.',
    'Compare: circle the three details that survived the telling best, and star the one that changed most.',
  ],
  sections: [
    F('Description log', ['Detail described', 'How I worded it'], 6, numbered(6)),
    F('Comparison', ['Detail', 'Survived well or changed?'], 3, ['Best-surviving detail', 'Most-changed detail', 'What I would say differently']),
  ],
});

conversationSpec('W09-11', {
  summary: 'Rephrase one message for two audiences: the same museum announcement rewritten for a six-year-old and for a visiting expert, keeping every fact but changing every sentence.',
  instructions: 'Take the announcement below and rewrite it twice: first for a six-year-old visiting the museum, then for an expert who already knows the dinosaurs’ names. Keep every fact in both versions — dates, sizes and discoveries — but change the words, sentence length and examples so each reader gets the right doorway into the same facts.',
  prompts: [
    'Announcement: “This 68-million-year-old Tyrannosaurus skeleton, excavated in Montana in 1987, stands fourteen metres long in Gallery 3.”',
    'Version 1 audience: a six-year-old who has never heard the word “skeleton” used this way.',
    'Version 2 audience: a palaeontology student preparing for an exam.',
    'Check rule: every fact from the original must appear in both versions.',
  ],
  sections: [
    F('Two audiences', ['Version', 'Rewritten announcement', 'Facts kept'], 2, ['For a six-year-old', 'For an expert']),
  ],
});

conversationSpec('W09-12', {
  summary: 'A definition guessing game: explain five everyday words without ever using the word itself or its close cousins, while a partner guesses from the spoken definitions.',
  instructions: 'Choose a word from the starter list and define it out loud without saying the word, any part of it, or a near-synonym your partner would instantly map back. Your partner guesses after each definition. Write the definitions you used in the grid afterwards — the printed page is your record, so the guesser never sees the word list while guessing.',
  prompts: [
    'Starter words for the definer to pick from: UMBRELLA, LIBRARY, VOLCANO, TELESCOPE, WHISPER, COMPASS.',
    'Ban rule: the target word and its obvious relatives are off limits in the definition.',
    'Scoring: one point per word guessed from the first definition; a second try with a new clue is worth half a point.',
  ],
  sections: [
    F('Definitions used', ['Word (written after the round)', 'Definition I gave', 'Guessed?'], 5),
  ],
});

conversationSpec('W09-13', {
  summary: 'Sort and explain: twelve word cards must be sorted into two groups named by the sorter, who then defends the rule that puts every card in its home group.',
  instructions: 'Cut the page mentally into the twelve word cards below and sort them into two groups of six by any rule you can defend — meaning, sound, spelling, or use. Write your rule at the top of each column, place every card, then swap with a partner: they must guess your two rules from the sorted groups before you reveal them.',
  prompts: [
    'Word cards: APPLE, RUN, QUICK, BANANA, JUMP, SLOW, PEAR, SWIM, HAPPY, GRAPE, SAD, READ.',
    'Rule ideas to consider: foods versus actions, words with doubled letters, feelings versus things you can touch.',
    'Swap check: your partner writes your two rules from the groups alone; compare with the rules you wrote.',
  ],
  sections: [
    F('Sort the cards', ['Group 1 rule', 'Cards in group 1', 'Group 2 rule', 'Cards in group 2'], 2, ['Mine', 'Partner’s guess']),
  ],
});

conversationSpec('W09-14', {
  summary: 'Invent compound words: join the starter parts into brand-new compounds, then write a dictionary-style definition and a sentence that proves the meaning.',
  instructions: 'Compound words are two whole words living together as one. The grid pairs starter halves that do not belong together in real English — join them anyway, then invent the meaning a dictionary would print for the result. Each invented word needs a definition and one sentence that uses it so clearly a partner could guess the meaning from the sentence alone.',
  prompts: [
    'Starter pairs: SUN + GLASS, BOOK + RAIN, MOON + SOCK, FIRE + BED, SNOW + SHOE, STAR + PANTS.',
    'Definition rule: your invented meaning must honestly use both halves — a SUNGLASS is not allowed to be a hat.',
    'Sentence check: cover the definition and see whether a partner can still guess the word’s job from your sentence.',
  ],
  sections: [
    F('Invented compounds', ['Joined word', 'Dictionary definition', 'Sentence using it'], 6, numbered(6)),
  ],
});

conversationSpec('W09-15', {
  summary: 'A cause-and-effect chain: one small change at the library pulls a train of consequences through the whole town, written link by link with because-chains.',
  instructions: 'Start from the change written below and grow a chain of causes and effects, one link at a time: each new line begins “because of that…” and names what happens next, with the reason tucked inside the sentence. Finish by underlining the link that would surprise the town most, then argue for or against it in one sentence.',
  prompts: [
    'Starter change: the library extends its Sunday opening hours by two hours.',
    'Chain rule: every link starts “because of that” and fits in one or two short sentences.',
    'End rule: star the most surprising link and write one sentence arguing whether it really would happen.',
  ],
  sections: [
    F('Cause-and-effect chain', ['Link', 'Because of that…'], 6, numbered(6)),
    F('The surprising link', ['Sentence I wrote', 'Would it really happen?'], 1),
  ],
});

conversationSpec('W09-16', {
  summary: 'A ten-word summary: crush an entire fable into exactly ten words, counting every single word aloud before the summary is allowed to stand.',
  instructions: 'Read the fable prompt below, then squeeze the whole story into exactly ten words — no more, no fewer. Count on your fingers as you write, because “the” and “a” count too. Trade summaries with a partner: theirs must tell the same story in ten different words, and both versions are checked word by word.',
  prompts: [
    'Fable to summarise: a slow tortoise and a speedy hare race; the hare stops to nap, the tortoise keeps walking, and steady beats speedy.',
    'Rule: exactly ten words, counted aloud, punctuation irrelevant.',
    'Swap check: partner summaries must both cover the race, the nap, and the ending.',
  ],
  sections: [
    F('Ten-word summaries', ['Writer', 'Summary (count the words)', 'Word count'], 2, ['Mine', 'Partner’s']),
  ],
});

conversationSpec('W09-17', {
  summary: 'Three endings for one opening: finish the same story opening three different ways — happy, surprising and cliffhanger — then vote on which ending the story deserved.',
  instructions: 'Read the story opening below, then write three different endings, one for each flavour named in the grid: a happy ending that pays off the opening’s promise, a surprising ending that rewrites what you thought was coming, and a cliffhanger that stops just before the answer. Keep each ending short so the contrasts show.',
  prompts: [
    'Story opening: “The last lighthouse keeper on Grey Rock Island heard the foghorn answer itself — twice, from two directions at once.”',
    'Ending 1 must be happy; ending 2 must surprise; ending 3 must stop on a cliff edge.',
    'Vote: after reading all three aloud, star the ending the group thinks the story deserved.',
  ],
  sections: [
    F('Three endings', ['Ending type', 'My ending', 'Group vote'], 3, ['Happy ending', 'Surprising ending', 'Cliffhanger ending']),
  ],
});

conversationSpec('W09-18', {
  summary: 'Revision feedback partners: swap drafts and answer three sentence-frame prompts about the writing, then revise one paragraph using the best suggestion received.',
  instructions: 'Trade drafts with a partner and respond using the frames below: name the strongest sentence, ask one genuine question the draft raised, and suggest one specific change of word order or detail. The writer then revises a single paragraph using the best suggestion, keeping the rest of the draft untouched so the improvement is easy to see.',
  prompts: [
    'Feedback frame 1: “The strongest sentence for me was … because …”.',
    'Feedback frame 2: “I got stuck wondering …” — a real question, not a polite one.',
    'Revision rule: change one paragraph only, using the suggestion you found most useful.',
  ],
  sections: [
    F('Partner feedback', ['Feedback frame', 'My partner wrote'], 3, ['Strongest sentence', 'Question I still have', 'Suggested change']),
    F('My revision', ['Paragraph before', 'Paragraph after my revision'], 1),
  ],
});

conversationSpec('W09-19', {
  summary: 'A cooperative challenge: the pair builds the tallest free-standing paper tower they can under timed rules, recording each failed design and what the failure taught them.',
  instructions: 'Working as a pair against your own record, build the tallest tower you can that stands unaided for ten seconds, using only the materials named below. After each collapse, write what failed and one change for the next attempt in the log — the log is the real game, because the winning tower is the one whose failures taught the most.',
  prompts: [
    'Materials: twelve sheets of A4 paper, one glue stick, scissors; no hands may touch the tower once the ten-second test begins.',
    'Log rule: every design gets one row — what you built, how it failed, what you change next.',
    'Finish: record the final height and the single change that mattered most.',
  ],
  sections: [
    F('Build log', ['Attempt', 'Design', 'How it failed', 'Change for next time'], 5, numbered(5)),
    F('Final tower', ['Final height', 'Change that mattered most'], 1),
  ],
});

conversationSpec('W09-20', {
  summary: 'A reflection and goal-setting close: after a term of language games, players name their favourite game, the skill it quietly trained, and one word-play goal for next time.',
  instructions: 'Close the batch by looking back over the games you played. Name the game that stuck with you most, the exact moment it clicked, and the language skill hiding inside it — vocabulary, listening, sequencing, describing, or revising. Finish with one concrete word-play goal for next time and the partner or material you will need to reach it.',
  prompts: [
    'Recall rule: pick a real moment from a real game on these sheets, not a general impression.',
    'Skill check: name the skill the game trained and point to the line where you can see it.',
    'Goal rule: one goal only, small enough to finish in a single sitting next time.',
  ],
  sections: [
    F('Reflection', ['Question', 'My answer'], 4, ['Favourite game and the moment it clicked', 'Skill it trained', 'Evidence on the page', 'My goal for next time and what I need']),
  ],
});

// ---------------------------------------------------------------------- writer
const EXPECTED_COUNTS = { W03: 8, W04: 18, W05: 11, W09: 18 };
const FIRST_NEW_SLOT = { W03: 13, W04: 3, W05: 10, W09: 3 };
const expectedIds = [];
for (const [leaf, first] of Object.entries(FIRST_NEW_SLOT)) {
  for (let n = first; n <= 20; n += 1) expectedIds.push(`${leaf}-${String(n).padStart(2, '0')}`);
}
const gotIds = slots.map((record) => record.slotId);
const missing = expectedIds.filter((id) => !gotIds.includes(id));
const extra = gotIds.filter((id) => !expectedIds.includes(id));
if (missing.length || extra.length || gotIds.length !== expectedIds.length) {
  throw new Error(`slot coverage mismatch — missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}`);
}
for (const [leaf, count] of Object.entries(EXPECTED_COUNTS)) {
  const actual = slots.filter((record) => record.leafId === leaf).length;
  if (actual !== count) throw new Error(`${leaf}: expected ${count} sheets, authored ${actual}`);
}
const seenSlugs = new Set();
const seenSummaries = new Set();
for (const record of slots) {
  if (seenSlugs.has(record.slug)) throw new Error(`duplicate slug ${record.slug}`);
  seenSlugs.add(record.slug);
  if (seenSummaries.has(record.summary)) throw new Error(`duplicate summary on ${record.slotId}`);
  seenSummaries.add(record.summary);
  if (new Set(record.prompts).size !== record.prompts.length) throw new Error(`${record.slotId}: duplicate prompts within sheet`);
}

for (const record of slots) {
  const v = record.verification;
  if (v.kind === 'ladder') assertLadder(v.chain, record.slotId);
  else if (v.kind === 'ladder-pair') { assertLadder(v.chainA, `${record.slotId} A`); assertLadder(v.chainB, `${record.slotId} B`); }
  else if (v.kind === 'ladder-repair') assertLadder(v.corrected, `${record.slotId} corrected`);
  else if (v.kind === 'ladder-build') assertLadder(v.example, `${record.slotId} example`);
}

slots.sort((a, b) => (a.slotId < b.slotId ? -1 : a.slotId > b.slotId ? 1 : 0));
const outputPath = new URL('../src/content/words-language-batch.json', import.meta.url);
const output = `${JSON.stringify({ generatedBy: 'scripts/generate-w03-w04-w05-w09-batches.mjs', sheets: slots }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(outputPath, 'utf8');
  } catch {
    current = '';
  }
  if (current !== output) {
    console.error('words-language-batch.json is out of date — re-run: node scripts/generate-w03-w04-w05-w09-batches.mjs');
    process.exit(1);
  }
  console.log(`--check OK: ${slots.length} sheets match the generator`);
} else {
  writeFileSync(outputPath, output);
  console.log(`wrote ${slots.length} sheets to src/content/words-language-batch.json`);
}

