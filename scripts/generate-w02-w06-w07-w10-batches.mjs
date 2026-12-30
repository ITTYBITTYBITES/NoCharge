// Prompt 8 generator: Words & Language batch 2 (W02 Crosswords, W06
// Vocabulary Builders, W07 Creative Writing Prompts, W10 Reading Response
// Organizers) — the 69 brief-only plan slots that bring those leaves to
// twenty live sheets each (W02/W06/W07: 18 new; W10: 15 new).
// Titles/slugs come from docs/printables/production-plan.json. W02 mini
// crosswords are filled by a deterministic backtracking search over fixed
// grid templates here; scripts/w02-w06-w07-w10-batch-test.mjs recomputes
// every placement, crossing and clue number independently.
//
//   node scripts/generate-w02-w06-w07-w10-batches.mjs           # write JSON
//   node scripts/generate-w02-w06-w07-w10-batches.mjs --check   # verify JSON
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

// ------------------------------------------------------------------ W02 filler
// Grid templates use '.' for white cells and '#' for black cells. Slots are
// maximal white runs of length >= 2; a template is only usable when every
// white cell belongs to at least one slot.
const TEMPLATES = {
  A: ['.###.', '.#.#.', '.....', '.#.##', '##.##'],
  F: ['.....', '##.##', '.....', '##.##', '.....'],
  E: ['#....', '.#.#.', '.....', '.#.#.', '....#'],
  B: ['.....', '.#.#.', '.....', '.#.#.', '....#'],
  G8: ['........', '.##..##.', '........'],
};

function rotatePattern(pattern) {
  const rows = pattern.length;
  const cols = pattern[0].length;
  return Array.from({ length: cols }, (_, c) => Array.from({ length: rows }, (_, r) => pattern[rows - 1 - r][c]).join(''));
}

function mirrorPattern(pattern) {
  return pattern.map((line) => [...line].reverse().join(''));
}

// Dihedral variants of a template: same slot lengths, different crossing
// letter positions, so a word pool that misses one orientation often fills
// another. Deduplicated by serialized pattern.
function templateVariants(name) {
  const seen = new Map();
  let current = TEMPLATES[name];
  for (let turn = 0; turn < 4; turn += 1) {
    for (const candidate of [current, mirrorPattern(current)]) {
      const key = candidate.join('/');
      if (!seen.has(key)) seen.set(key, { name: `${name}${seen.size}`, pattern: candidate });
    }
    current = rotatePattern(current);
  }
  return [...seen.values()];
}

function deriveSlots(pattern) {
  const rows = pattern.length;
  const cols = pattern[0].length;
  const slots = [];
  for (let r = 0; r < rows; r += 1) {
    let c = 0;
    while (c < cols) {
      if (pattern[r][c] === '#') { c += 1; continue; }
      const start = c;
      while (c < cols && pattern[r][c] !== '#') c += 1;
      if (c - start >= 2) slots.push({ direction: 'Across', row: r, column: start, length: c - start, cells: Array.from({ length: c - start }, (_, i) => [r, start + i]) });
    }
  }
  for (let c = 0; c < cols; c += 1) {
    let r = 0;
    while (r < rows) {
      if (pattern[r][c] === '#') { r += 1; continue; }
      const start = r;
      while (r < rows && pattern[r][c] !== '#') r += 1;
      if (r - start >= 2) slots.push({ direction: 'Down', row: start, column: c, length: r - start, cells: Array.from({ length: r - start }, (_, i) => [start + i, c]) });
    }
  }
  const covered = new Set(slots.flatMap((s) => s.cells.map(([r, c]) => `${r},${c}`)));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (pattern[r][c] !== '#' && !covered.has(`${r},${c}`)) return null;
    }
  }
  return slots;
}

function tryFillCrossword(pattern, pool) {
  const derived = deriveSlots(pattern);
  if (!derived || derived.length < 3) return null;
  const byLength = new Map();
  for (const entry of pool) {
    const word = entry.w.toUpperCase();
    if (!/^[A-Z]+$/.test(word)) throw new Error(`bad pool word ${entry.w}`);
    if (!byLength.has(word.length)) byLength.set(word.length, []);
    byLength.get(word.length).push(entry);
  }
  const order = [...derived].sort((a, b) => {
    const ca = (byLength.get(a.length) ?? []).length;
    const cb = (byLength.get(b.length) ?? []).length;
    return ca - cb || a.cells.length - b.cells.length;
  });
  const placed = new Map();
  const used = new Set();
  const assignment = new Map();
  const keyOf = (slot, i) => `${slot.cells[i][0]},${slot.cells[i][1]}`;
  function fits(slot, word) {
    for (let i = 0; i < slot.length; i += 1) {
      const fixed = placed.get(keyOf(slot, i));
      if (fixed && fixed !== word[i]) return false;
    }
    return true;
  }
  function search(index) {
    if (index === order.length) return true;
    const slot = order[index];
    for (const entry of byLength.get(slot.length) ?? []) {
      const word = entry.w.toUpperCase();
      if (used.has(word) || !fits(slot, word)) continue;
      const added = [];
      for (let i = 0; i < slot.length; i += 1) {
        const key = keyOf(slot, i);
        if (!placed.has(key)) { placed.set(key, word[i]); added.push(key); }
      }
      used.add(word);
      assignment.set(slot, entry);
      if (search(index + 1)) return true;
      assignment.delete(slot);
      used.delete(word);
      for (const key of added) placed.delete(key);
    }
    return false;
  }
  if (!search(0)) return null;

  // Standard crossword numbering over the filled pattern.
  const rows = pattern.length;
  const cols = pattern[0].length;
  const isWhite = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols && pattern[r][c] !== '#';
  const numberAt = new Map();
  let nextNumber = 1;
  const clues = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!isWhite(r, c)) continue;
      const startsAcross = !isWhite(r, c - 1) && isWhite(r, c + 1);
      const startsDown = !isWhite(r - 1, c) && isWhite(r + 1, c);
      if (!startsAcross && !startsDown) continue;
      const number = nextNumber;
      nextNumber += 1;
      numberAt.set(`${r},${c}`, number);
      for (const direction of ['Across', 'Down']) {
        if (direction === 'Across' && !startsAcross) continue;
        if (direction === 'Down' && !startsDown) continue;
        const slot = derived.find((s) => s.direction === direction && s.row === r && s.column === c);
        const entry = assignment.get(slot);
        if (!entry) throw new Error('numbering found a slot the filler missed');
        clues.push({ number, direction, row: r, column: c, answer: entry.w.toUpperCase(), text: entry.c });
      }
    }
  }
  clues.sort((a, b) => (a.direction === b.direction ? a.number - b.number : a.direction === 'Across' ? -1 : 1));
  const solution = pattern.map((line, r) => line.split('').map((ch, c) => (ch === '#' ? '#' : placed.get(`${r},${c}`) ?? '?')));
  const working = pattern.map((line) => line.split('').map((ch) => (ch === '#' ? '#' : '')));
  return { grid: working, clues, solution, answers: clues.map((clue) => `${clue.number} ${clue.direction}: ${clue.answer}`) };
}

const W = (w, c) => ({ w, c });

function crosswordSpec(slotId, { summary, instructions, theme, pool, templates = ['A', 'F', 'E', 'B'] }) {
  let filled = null;
  let usedTemplate = null;
  for (const name of templates) {
    const variants = name === 'G8' ? [{ name, pattern: TEMPLATES.G8 }] : templateVariants(name);
    for (const variant of variants) {
      filled = tryFillCrossword(variant.pattern, pool);
      if (filled) { usedTemplate = variant.name; break; }
    }
    if (filled) break;
  }
  if (!filled) throw new Error(`${slotId}: no crossword template filled from the ${theme} pool`);
  return spec(slotId, {
    summary,
    instructions,
    prompts: [
      'Read both clue lists before writing.',
      'Use crossing letters to check spellings; no outside facts beyond the clues are required.',
    ],
    activity: { type: 'crossword', grid: filled.grid, clues: filled.clues },
    answers: filled.answers,
    verification: { kind: 'crossword', template: usedTemplate, solution: filled.solution },
  });
}

function crosswordInstructions(theme) {
  return `Write one capital letter in each white cell. Black cells are not used. Across answers read left to right; Down answers read top to bottom. A small number marks the first cell of a clued word. The number in parentheses is its letter count. Shared cells must agree; use the checking key only after trying every clue. This mini crossword uses ${theme} words.`;
}

crosswordSpec('W02-03', {
  summary: 'A connected weather mini crossword with rain, frost, storm and fog clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('weather'),
  theme: 'weather',
  pool: [
    W('RAIN', 'Water falling from clouds.'), W('SNOW', 'Soft white flakes that fall in winter.'),
    W('HAIL', 'Small balls of ice from storm clouds.'), W('FROST', 'Icy coating on grass on a cold morning.'),
    W('STORM', 'Violent weather with heavy rain and wind.'), W('CLOUD', 'A white mass of vapour in the sky.'),
    W('WIND', 'Moving air you can feel on your skin.'), W('FOG', 'Thick mist that hides the road ahead.'),
    W('MIST', 'Thin fog over fields or water.'), W('SLEET', 'A mix of rain and ice pellets.'),
    W('HEAT', 'Warmth from the sun on a hot day.'), W('POUR', 'To rain heavily.'),
    W('WET', 'Covered in rain or water.'), W('ICY', 'Covered in ice; very cold.'),
  ],
});

crosswordSpec('W02-04', {
  summary: 'A connected kitchen mini crossword with oven, spoon, plate and sink clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('kitchen'),
  theme: 'kitchen',
  pool: [
    W('OVEN', 'Where bread bakes inside a cooker.'), W('STOVE', 'The cooking top with burners in a kitchen.'),
    W('PAN', 'A flat pan for frying eggs.'), W('POT', 'A deep round container for soups.'),
    W('CUP', 'A small drinking vessel with a handle.'), W('SPOON', 'A utensil with a bowl-shaped end for soup.'),
    W('FORK', 'A utensil with prongs for lifting food.'), W('KNIFE', 'A bladed utensil for cutting.'),
    W('PLATE', 'A flat dish a meal is served on.'), W('BOWL', 'A deep round dish for soup or cereal.'),
    W('SINK', 'The basin where dishes are washed.'), W('DISH', 'A shallow container for serving food.'),
    W('SALT', 'White crystals sprinkled on food for flavour.'), W('FLOUR', 'The fine powder used to bake bread and cakes.'),
  ],
});

crosswordSpec('W02-05', {
  summary: 'A connected transport mini crossword with train, plane, ferry and bicycle clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('transport'),
  theme: 'transport',
  pool: [
    W('BUS', 'A large road vehicle carrying many passengers.'), W('CAR', 'A small road vehicle for a few people.'),
    W('TRAIN', 'It runs on rails and carries many passengers.'), W('PLANE', 'A fixed-wing aircraft with engines.'),
    W('BOAT', 'A small vessel that floats on water.'), W('SHIP', 'A large vessel for sea voyages.'),
    W('TRAM', 'A street car on rails set into the road.'), W('TAXI', 'A hired car you hail from the kerb.'),
    W('BIKE', 'A two-wheeled vehicle you pedal.'), W('FERRY', 'A boat carrying people across water.'),
    W('WHEEL', 'The round part that rolls under a vehicle.'), W('ROUTE', 'The way you travel from start to finish.'),
    W('VAN', 'A boxy vehicle for carrying goods.'), W('JET', 'A fast aircraft with jet engines.'),
    W('PORT', 'Where ships dock and unload cargo.'), W('SAIL', 'A cloth wing that catches the wind on a boat.'),
    W('TRACK', 'Rails or a path trains and racers follow.'), W('HORSE', 'A riding animal that pulls carts and carriages.'),
    W('CAMEL', 'A desert animal used for carrying loads.'), W('CANAL', 'A dug waterway boats travel along.'),
    W('ROAD', 'A paved way for vehicles.'), W('RAIL', 'A steel bar trains run on.'),
    W('LINE', 'A route or track along which trains run.'), W('DOCK', 'A place where ships tie up to load.'),
    W('QUAY', 'A stone platform beside water for boats.'), W('AUTO', 'An American word for a car.'),
    W('CAB', 'A taxi; a hired car for a short ride.'),
  ],
});

crosswordSpec('W02-06', {
  summary: 'A connected animal-habitats mini crossword with nest, pond, reef and hive clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('animal homes and habitats'),
  theme: 'animal habitats',
  pool: [
    W('NEST', 'A bird home woven from twigs.'), W('DEN', 'A wild animal shelter or room.'),
    W('CAVE', 'A dark underground hollow in rock.'), W('LAIR', 'A hidden resting place of a wild beast.'),
    W('POND', 'A small still body of fresh water.'), W('RIVER', 'A natural stream flowing to the sea.'),
    W('LAKE', 'A large body of water surrounded by land.'), W('OCEAN', 'The vast salt water covering most of Earth.'),
    W('REEF', 'A ridge of coral near the surface of the sea.'), W('HIVE', 'The wax home where bees store honey.'),
    W('WEB', 'A spider silken trap for catching flies.'), W('HOLE', 'An opening dug into the ground by an animal.'),
    W('TREE', 'A tall plant with a trunk and branches.'), W('ROOST', 'A perch where birds rest at night.'),
    W('PEN', 'A small fenced enclosure for animals.'), W('BARN', 'A farm building where hay and animals are kept.'),
    W('COPSE', 'A small group of trees in a habitat.'), W('GROVE', 'A small wood of trees.'),
    W('MARSH', 'Wet soft ground where reeds grow.'), W('WOODS', 'A large area thick with trees.'),
    W('HEATH', 'Open wild land with shrubs and heather.'), W('POOL', 'A small still area of water.'),
    W('DALE', 'A valley between hills.'), W('GLEN', 'A narrow quiet valley.'),
    W('MOOR', 'Open upland with heather and peat.'), W('SAND', 'Fine grains forming shores and deserts.'),
    W('HUT', 'A small simple shelter.'),
  ],
});

crosswordSpec('W02-07', {
  summary: 'A connected bookish-words mini crossword with novel, spine, print and shelf clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('bookish'),
  theme: 'bookish words',
  pool: [
    W('BOOK', 'Bound pages you read from cover to cover.'), W('PAGE', 'One side of a sheet in a book.'),
    W('NOVEL', 'A long invented story in book form.'), W('STORY', 'An account of events, real or imagined.'),
    W('TITLE', 'The name printed at the front of a book.'), W('COVER', 'The stiff outer case that protects a book.'),
    W('SPINE', 'The bound edge of a book opposite the pages.'), W('INK', 'The coloured liquid in a pen.'),
    W('PRINT', 'Letters pressed onto paper by a press.'), W('READ', 'To make sense of written words.'),
    W('WORD', 'A unit of language made of letters.'), W('TEXT', 'The written words of a book or page.'),
    W('SHELF', 'A board for holding a row of books.'),
    W('NOTE', 'A short written record or message.'), W('TALE', 'A story, especially a traditional one.'),
    W('FONT', 'A set of type letters in one style.'), W('TYPE', 'Printed letters of a particular style.'),
    W('BIND', 'To fasten pages together into a book.'), W('LIST', 'A series of names or items written down.'),
    W('INDEX', 'An alphabetical list at the back of a book.'), W('VERSE', 'Lines of poetry arranged in stanzas.'),
    W('PROSE', 'Ordinary written language, not poetry.'), W('PEN', 'A writing instrument filled with ink.'),
  ],
});

crosswordSpec('W02-08', {
  summary: 'A connected music mini crossword with harp, piano, banjo and cello clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('musical'),
  theme: 'music',
  pool: [
    W('HARP', 'A triangular instrument with many strings.'), W('DRUM', 'A percussion instrument struck with sticks.'),
    W('FLUTE', 'A slim woodwind instrument played sideways.'), W('PIANO', 'A keyboard instrument with black and white keys.'),
    W('CELLO', 'A large bowed string instrument held between the knees.'), W('BANJO', 'A five-string instrument with a round body.'),
    W('HORN', 'A brass wind instrument with a flared bell.'), W('SONG', 'Words sung to a tune.'),
    W('TUNE', 'A melody you can hum or whistle.'), W('NOTE', 'A single musical sound written on a stave.'),
    W('BEAT', 'The steady pulse of music.'), W('BAND', 'A group of musicians playing together.'),
    W('DUET', 'Music for two performers.'), W('SOLO', 'A piece performed by one person alone.'),
    W('MARCH', 'A steady rhythm written for walking soldiers.'), W('OPERA', 'A sung drama with an orchestra.'),
    W('AIR', 'A melody or tune, especially a calm one.'), W('LAY', 'An old word for a song or ballad.'),
    W('ODE', 'A lyric poem originally meant to be sung.'), W('TUBA', 'The largest brass instrument, with a deep tone.'),
    W('FIFE', 'A small high pipe like a tiny flute.'), W('LYRE', 'An ancient harp-like instrument.'),
    W('LUTE', 'A pear-shaped stringed instrument plucked with fingers.'), W('OBOE', 'A double-reed woodwind with a reed-like tone.'),
  ],
});

crosswordSpec('W02-09', {
  summary: 'A connected space-vocabulary mini crossword with comet, orbit, Mars and lunar clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('space'),
  theme: 'space vocabulary',
  pool: [
    W('STAR', 'A huge ball of glowing gas, like our Sun.'), W('MOON', 'The natural satellite circling Earth.'),
    W('SUN', 'The star at the centre of our solar system.'), W('COMET', 'An icy visitor with a glowing tail.'),
    W('ORBIT', 'The curved path one body takes around another.'), W('SPACE', 'The region beyond Earth atmosphere.'),
    W('MARS', 'The red planet fourth from the Sun.'), W('VENUS', 'The hottest planet, second from the Sun.'),
    W('LUNAR', 'Relating to the Moon.'), W('PLUTO', 'A famous dwarf planet in the outer solar system.'),
    W('NOVA', 'A star that suddenly flares bright.'), W('GLOW', 'A steady soft light.'),
    W('DUST', 'Fine powdery matter drifting in space.'),
    W('SKY', 'The blue expanse above the Earth.'), W('ORB', 'A sphere, especially a celestial body.'),
    W('ION', 'An atom or molecule carrying an electric charge.'), W('RAY', 'A stream of light from a star or the Sun.'),
    W('SOLAR', 'Relating to the Sun.'), W('ALIEN', 'A creature from another planet, in stories.'),
    W('AIR', 'The gas mixture surrounding Earth.'),
  ],
});

crosswordSpec('W02-10', {
  summary: 'A connected shapes mini crossword with oval, heart, angle and cube clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('shapes'),
  theme: 'shapes',
  pool: [
    W('ARC', 'Part of a circle or a curved line.'), W('OVAL', 'An egg-shaped closed curve.'),
    W('HEART', 'The suit symbol meaning love on playing cards.'), W('CROSS', 'A plus-shaped figure of two crossed lines.'),
    W('LINE', 'A straight mark joining two points.'), W('DOT', 'A tiny round mark.'),
    W('ANGLE', 'The measure of a turn between two lines.'), W('EDGE', 'The boundary line of a shape.'),
    W('SIDE', 'One straight boundary of a polygon.'), W('POINT', 'A sharp end or a precise location.'),
    W('ROUND', 'Shaped like a circle or ball.'), W('CURVE', 'A smoothly bending line.'),
    W('CUBE', 'A box with six square faces.'), W('CONE', 'A solid tapering to a point from a round base.'),
    W('RAY', 'A line of light from the Sun.'),
    W('DISC', 'A flat round shape like a coin.'), W('RING', 'A circular band, or a circular mark.'),
    W('LOOP', 'A circle made by a bent line.'), W('DOME', 'A rounded roof shaped like half a ball.'),
    W('BOX', 'A container with flat sides, often cube-shaped.'), W('PRISM', 'A solid whose ends are matching polygons.'),
  ],
});

crosswordSpec('W02-11', {
  summary: 'A connected tools-and-making mini crossword with nail, drill, level and clamp clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('tools and making'),
  theme: 'tools and making',
  pool: [
    W('SAW', 'A toothed blade for cutting wood.'), W('NAIL', 'A small metal pin hammered into wood.'),
    W('SCREW', 'A fastener turned with a screwdriver.'), W('BOLT', 'A thick metal pin tightened with a nut.'),
    W('DRILL', 'A tool that makes holes with a spinning bit.'), W('LEVEL', 'A straight bar whose bubble shows flatness.'),
    W('TAPE', 'A flexible strip for measuring length.'), W('RULER', 'A straight strip marked for measuring.'),
    W('GLUE', 'A sticky liquid that joins materials.'), W('ROPE', 'Strong twisted cord for tying and pulling.'),
    W('WIRE', 'Thin flexible metal thread.'), W('CLAMP', 'A device that grips work firmly while you build it.'),
    W('VISE', 'A bench tool with jaws that grip work.'), W('FILE', 'A steel tool with a rough surface for smoothing.'),
    W('AWL', 'A pointed hand tool for piercing small holes.'), W('BRUSH', 'A handle with bristles for paint or cleaning.'),
    W('WOOD', 'The hard material inside tree trunks.'), W('METAL', 'A hard shiny material such as steel or copper.'),
    W('BRAD', 'A small thin nail used for fine work.'), W('CORD', 'Thick string or rope for tying.'),
    W('SAND', 'To smooth wood with abrasive paper.'), W('TWINE', 'Strong string made of twisted fibres.'),
    W('PLANE', 'A tool that smooths wood shavings away.'), W('BIT', 'The cutting part fitted in a drill.'),
    W('PEG', 'A short pin joining two pieces of wood.'), W('PIN', 'A small slender fastener.'),
    W('AXE', 'A chopping tool with a heavy blade.'), W('HOE', 'A garden tool for weeding and loosening soil.'),
  ],
});

crosswordSpec('W02-12', {
  summary: 'A connected at-the-seaside mini crossword with beach, coral, gull and dune clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('seaside'),
  theme: 'the seaside',
  pool: [
    W('SAND', 'Fine grains along the shore.'), W('SHELL', 'The hard outer case of a mollusc.'),
    W('BEACH', 'The sandy strip where land meets sea.'), W('COAST', 'The land beside the sea.'),
    W('WAVE', 'A moving ridge of water breaking on shore.'), W('TIDE', 'The twice-daily rise and fall of the sea.'),
    W('SURF', 'Foaming waves breaking near the shore.'), W('CORAL', 'Stony skeletons built by tiny sea animals.'),
    W('CRAB', 'A ten-legged creature with pincers.'), W('GULL', 'A white seabird with a hooked beak.'),
    W('FISH', 'An animal that swims and breathes through gills.'), W('DUNE', 'A mound of sand piled by the wind.'),
    W('BAY', 'A wide curve of coast sheltered from waves.'), W('ROCK', 'A hard piece of stone by the shore.'),
    W('STONE', 'A small piece of rock.'), W('SEA', 'The salt water covering most of Earth.'),
    W('SHORE', 'The edge of land along the sea.'), W('INLET', 'A narrow arm of the sea reaching inland.'),
    W('JETTY', 'A pier built out into the water.'), W('SPRAY', 'Fine droplets of seawater blown by wind.'),
    W('BRINE', 'Very salty water, like seawater.'), W('ALGAE', 'Simple water plants, from pond scum to kelp.'),
    W('COVE', 'A small sheltered bay among rocks.'), W('KELP', 'A large brown seaweed.'),
    W('SALT', 'The white mineral that makes the sea taste sharp.'), W('CLAM', 'A shellfish with two hinged shells.'),
    W('PIER', 'A platform stretching from shore into the sea.'), W('RAY', 'A flat sea fish with a long whip-like tail.'),
  ],
});

crosswordSpec('W02-13', {
  summary: 'A connected mountain-walks mini crossword with peak, trail, ridge and cliff clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('mountain walks'),
  theme: 'mountain walks',
  pool: [
    W('PEAK', 'The pointed top of a mountain.'), W('TRAIL', 'A path through wild country for walkers.'),
    W('PATH', 'A track made by feet across land.'), W('HIKE', 'A long walk in the countryside.'),
    W('CLIMB', 'To go up using hands and feet.'), W('SLOPE', 'Ground that rises or falls at an angle.'),
    W('RIDGE', 'A long raised crest of land.'), W('CLIFF', 'A steep vertical rock face.'),
    W('LEDGE', 'A narrow flat shelf of rock.'), W('FALLS', 'Water dropping over a rock edge.'),
    W('PINE', 'A conifer tree with needle leaves.'), W('BOOTS', 'Sturdy footwear laced up the ankle.'),
    W('PACK', 'A bag carried on the back for a walk.'), W('MAP', 'A drawing showing where places are.'),
    W('VIEW', 'What you can see from a high point.'), W('CREST', 'The very top edge of a hill.'),
  ],
});

crosswordSpec('W02-14', {
  summary: 'A connected city-places mini crossword with plaza, tower, kiosk and alley clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('city places'),
  theme: 'city places',
  pool: [
    W('CITY', 'A large town with many streets and people.'), W('TOWN', 'A built-up place smaller than a city.'),
    W('PARK', 'Public green space with trees and paths.'), W('PLAZA', 'An open square in a town or city.'),
    W('SHOP', 'A place where goods are sold.'), W('STORE', 'A large shop.'),
    W('BANK', 'A building that keeps money safe.'), W('HOTEL', 'A building offering rooms to travellers.'),
    W('TOWER', 'A tall narrow building or structure.'), W('KIOSK', 'A small stand selling papers or snacks.'),
    W('ALLEY', 'A narrow passage between buildings.'), W('CURB', 'The edge of a pavement beside the road.'),
    W('ROAD', 'A paved way for vehicles between places.'), W('CAFE', 'A small restaurant serving coffee and light meals.'),
    W('LOFT', 'A room in the roof space of a building.'),
    W('INN', 'A small hotel for travellers.'), W('BAR', 'A counter where drinks are served.'),
    W('GYM', 'A hall equipped for exercise.'), W('SPA', 'A place with baths for relaxation.'),
    W('ZOO', 'A park where wild animals are kept for viewing.'), W('PUB', 'A public house serving drinks.'),
    W('MALL', 'A large shopping centre.'), W('DELI', 'A shop selling cooked meats and sandwiches.'),
    W('ARENA', 'A venue for sports and concerts.'),
  ],
});

crosswordSpec('W02-15', {
  summary: 'A connected sports-equipment mini crossword with bat, puck, skate and medal clues, numbered starts, answer lengths and crossing-letter checks.',
  instructions: crosswordInstructions('sports equipment'),
  theme: 'sports equipment',
  pool: [
    W('BAT', 'A club swung to hit a ball in cricket or baseball.'), W('BALL', 'The round object kicked or thrown in games.'),
    W('GLOVE', 'A padded hand covering worn in baseball or boxing.'), W('NET', 'Mesh stretched across a court to divide players.'),
    W('GOAL', 'The target a team attacks in football and hockey.'), W('HOOP', 'The ring basketball players shoot through.'),
    W('PUCK', 'The small disc slid on ice in hockey.'), W('SKATE', 'A blade fixed to a boot for gliding on ice.'),
    W('CLUB', 'A stick swung to hit a golf ball.'), W('COACH', 'The person who trains a team.'),
    W('MEDAL', 'A metal disc awarded for winning.'), W('FIELD', 'Open ground marked out for a sport.'),
    W('COURT', 'A marked playing area for tennis or basketball.'), W('RING', 'A circular band worn on a finger, or a boxing arena.'),
    W('DART', 'A small pointed missile thrown at a board.'), W('BOOT', 'A sturdy shoe fixed with studs for football.'),
    W('TEE', 'A small peg holding a golf ball.'), W('MAT', 'A flat pad laid on the floor for exercise.'),
    W('MITT', 'A padded glove worn by a catcher.'), W('MASK', 'A protective face covering for a goalkeeper.'),
    W('PADS', 'Protective cushions strapped to legs or shoulders.'), W('BATON', 'A short rod passed between runners in a relay.'),
  ],
});

crosswordSpec('W02-16', {
  summary: 'A connected double-letters mini crossword where every answer contains a repeated letter pair, with numbered starts and crossing-letter checks.',
  instructions: crosswordInstructions('words with double letters'),
  theme: 'words with double letters',
  pool: [
    W('APPLE', 'A round fruit with pips inside.'), W('PUPPY', 'A very young dog.'),
    W('BUDDY', 'A close friend.'), W('HAPPY', 'Feeling glad and pleased.'),
    W('JELLY', 'A sweet fruit spread for toast.'), W('FUZZY', 'Soft and covered in fine hairs.'),
    W('BUZZ', 'The humming sound a bee makes.'), W('DIZZY', 'Feeling unsteady and light-headed.'),
    W('EEL', 'A slippery snake-like fish.'), W('OOZE', 'Thick liquid that slowly leaks out.'),
    W('DOLL', 'A toy figure of a person.'), W('BELL', 'A hollow metal instrument that rings.'),
    W('HILL', 'A raised piece of ground smaller than a mountain.'), W('FILL', 'To make something completely full.'),
    W('ROLL', 'To move forward turning over and over.'), W('TALL', 'Of great height.'),
    W('SMALL', 'Little in size.'), W('ODD', 'Strange; also a number not divisible by two.'),
    W('ADD', 'To put numbers together.'), W('EGG', 'The oval thing hens lay.'),
    W('LLAMA', 'A woolly South American herd animal.'), W('JAZZ', 'Music with swing and improvisation.'),
    W('FIZZ', 'The bubbles in a fizzy drink.'),
    W('POPPY', 'A bright red flower with delicate petals.'), W('BUNNY', 'A young rabbit.'),
    W('FUNNY', 'Causing laughter; amusing.'), W('SUNNY', 'Bright with sunshine.'),
    W('DADDY', 'A familiar word for father.'), W('FLUFF', 'Soft light fibres or down.'),
    W('STAFF', 'The workers employed by an organisation.'), W('BLUFF', 'A steep cliff or headland.'),
  ],
});

crosswordSpec('W02-17', {
  summary: 'A compound-word mini crossword: two long compound answers crossed by short words, with the two parts joined in every across clue.',
  instructions: crosswordInstructions('compound words'),
  theme: 'compound words',
  templates: ['G8'],
  pool: [
    W('RAINBOW', 'RAIN + BOW: the coloured arc after rain.'), W('SNOWMAN', 'SNOW + MAN: a figure built of packed snow.'),
    W('SUNRISE', 'SUN + RISE: the moment the Sun appears in the morning.'), W('MOONLIT', 'MOON + LIT: brightened by the Moon.'),
    W('CUPCAKE', 'CUP + CAKE: a small cake baked in a cup-shaped case.'), W('FIREFLY', 'FIRE + FLY: a beetle that glows at night.'),
    W('KEYHOLE', 'KEY + HOLE: the slot a key slides into.'), W('OUTLOOK', 'OUT + LOOK: a viewpoint or a future prospect.'),
    W('SEASHORE', 'SEA + SHORE: the land along the edge of the sea.'), W('STARFISH', 'STAR + FISH: a five-armed sea creature.'),
    W('BOOKCASE', 'BOOK + CASE: furniture built to hold books.'), W('ARMCHAIR', 'ARM + CHAIR: a chair with supports for your arms.'),
    W('FIREWOOD', 'FIRE + WOOD: logs burned for heat.'), W('MOONBEAM', 'MOON + BEAM: a ray of light from the Moon.'),
    W('SUNLIGHT', 'SUN + LIGHT: the light given out by the Sun.'),
    W('BASEBALL', 'BASE + BALL: the bat-and-ball game with bases.'), W('BLUEBIRD', 'BLUE + BIRD: a small blue songbird.'),
    W('BIB', 'A cloth worn at the neck to catch spills.'), W('BOB', 'To move up and down lightly; also a short haircut.'),
    W('EYE', 'The organ of sight.'), W('LAD', 'A boy or young man.'),
    W('SKY', 'The blue expanse above us.'), W('AIR', 'The invisible gas mixture we breathe.'),
    W('OVERCOAT', 'OVER + COAT: a warm coat worn over others.'), W('KEYBOARD', 'KEY + BOARD: the row of keys on a piano or computer.'),
    W('SNOWBALL', 'SNOW + BALL: a ball of packed snow.'), W('FOOTBALL', 'FOOT + BALL: the game played by kicking a ball.'),
    W('MIDNIGHT', 'MID + NIGHT: the middle of the night.'), W('BIRTHDAY', 'BIRTH + DAY: the anniversary of your birth.'),
    W('WORKSHOP', 'WORK + SHOP: a room where tools and making happen.'), W('BOOKSHOP', 'BOOK + SHOP: a shop that sells books.'),
    W('NOTEBOOK', 'NOTE + BOOK: a book of blank pages for notes.'), W('COOKBOOK', 'COOK + BOOK: a book of recipes.'),
    W('BACKPACK', 'BACK + PACK: a bag carried on your back.'), W('UPSTAIRS', 'UP + STAIRS: on the floor above.'),
    W('DOWNTOWN', 'DOWN + TOWN: the centre of a city.'), W('OVERHEAD', 'OVER + HEAD: above your head.'),
    W('LIFETIME', 'LIFE + TIME: the whole span of a life.'), W('WILDLIFE', 'WILD + LIFE: animals living free in nature.'),
    W('AIRPLANE', 'AIR + PLANE: a powered aircraft with wings.'), W('AIRCRAFT', 'AIR + CRAFT: any flying vehicle.'),
    W('DAYLIGHT', 'DAY + LIGHT: the natural light of day.'), W('TWILIGHT', 'TWI + LIGHT: the soft light after sunset.'),
    W('RAINFALL', 'RAIN + FALL: rain that falls; also an amount of rain.'), W('SNOWFALL', 'SNOW + FALL: snow falling from the sky.'),
    W('FEEDBACK', 'FEED + BACK: comments given in response to work.'), W('CALLBACK', 'CALL + BACK: a return phone call.'),
    W('WATERWAY', 'WATER + WAY: a channel for boats.'), W('HOMEWORK', 'HOME + WORK: schoolwork done at home.'),
    W('ANYTHING', 'ANY + THING: any item at all.'), W('EVERYDAY', 'EVERY + DAY: ordinary; happening daily.'),
    W('CAT', 'A small furry pet that meows.'), W('DOG', 'A barking pet animal, friend of humans.'),
    W('HAT', 'Headwear with a brim.'), W('BAT', 'A wooden club, or a flying night mammal.'),
    W('RAT', 'A long-tailed rodent.'), W('MAT', 'A flat pad for the floor.'),
    W('PAT', 'A gentle stroke with the hand.'), W('CAR', 'A small motor vehicle.'),
    W('BAR', 'A place serving drinks, or a metal rod.'), W('FAR', 'Distant; not near.'),
    W('TAR', 'Sticky black road material.'), W('WAR', 'Fighting between armed groups.'),
    W('JAR', 'A glass container with a lid.'), W('CAB', 'A taxi.'),
    W('LAB', 'A shortened word for a laboratory.'), W('TAB', 'A small flap or short bill.'),
    W('JAB', 'A quick punch with the fist.'), W('SAD', 'Unhappy; feeling down.'),
    W('MAD', 'Angry; also slightly crazy.'), W('BAD', 'Poor quality; not good.'),
    W('DAD', 'A father.'), W('MOM', 'A mother.'),
    W('POP', 'A father, or a short bursting sound.'), W('SIS', 'A sister; short for sister.'),
    W('DID', 'Past tense of do.'), W('FIG', 'A soft sweet fruit.'),
    W('DIG', 'To break ground with a spade.'), W('PIG', 'A farm animal kept for pork.'),
    W('BIG', 'Large in size.'), W('RIG', 'A truck or drilling machine.'),
    W('WIG', 'False hair worn on the head.'), W('JIG', 'A lively dance; also a cutting guide.'),
    W('GIG', 'A live music performance.'), W('RED', 'The colour of blood or bricks.'),
    W('BED', 'Furniture you sleep on.'), W('LED', 'Guided; also a small electric light.'),
    W('NET', 'Mesh for catching or dividing courts.'), W('PET', 'An animal kept at home for company.'),
    W('SET', 'A group placed together; put down.'), W('TEN', 'The number after nine.'),
    W('MEN', 'More than one man.'), W('HEN', 'A female chicken.'),
    W('LEG', 'A limb you stand on.'), W('BEG', 'To ask humbly for something.'),
    W('RUN', 'To move swiftly on foot.'), W('BUN', 'A small bread roll.'),
    W('FUN', 'Enjoyment; playfulness.'), W('GUN', 'A weapon firing bullets.'),
    W('SON', 'A male child.'), W('TON', 'A heavy unit of weight.'),
    W('SIN', 'A wrongdoing against rules or beliefs.'), W('WIN', 'To come first; to succeed.'),
    W('PIN', 'A thin pointed fastener.'), W('TIN', 'A metal can; also the metal itself.'),
    W('DIN', 'A loud hullabaloo.'), W('FIN', 'A flat appendage on a fish.'),
    W('GIN', 'A spirit flavoured with juniper; also a card game.'), W('BIN', 'A container for rubbish or storage.'),
    W('FOX', 'A bushy-tailed wild animal.'), W('SIX', 'The number after five.'),
    W('MIX', 'To combine things together.'), W('WAX', 'The substance candles are made of.'),
    W('OAK', 'A sturdy tree with acorns.'), W('ASH', 'Powdery remains of a fire.'),
    W('ELM', 'A tall shade tree.'), W('IVY', 'A climbing plant with lobed leaves.'),
    W('ALE', 'Beer made from malt and hops.'), W('ELF', 'A small magical creature in stories.'),
    W('ARM', 'The limb between shoulder and hand.'), W('ART', 'Creative work such as painting.'),
    W('BAG', 'A container with a handle.'), W('BET', 'A wager on an outcome.'),
    W('BID', 'An offer of a price; also a try at a contract.'), W('BOW', 'To bend from the waist; also a ribbon knot.'),
    W('COD', 'A sea fish eaten as food.'), W('COW', 'A farm animal giving milk.'),
    W('CRY', 'To shed tears; to shout.'), W('CUB', 'A young wild animal.'),
    W('CUT', 'To slice with a blade.'), W('DAY', 'One full turn of the Earth; daytime.'),
    W('DEW', 'Drops of moisture on morning grass.'), W('DIP', 'A thick sauce for dunking food.'),
    W('DRY', 'Not wet.'), W('EAR', 'The organ of hearing.'),
    W('EAT', 'To take food into the mouth.'), W('EMU', 'A large flightless Australian bird.'),
    W('ERA', 'A period of history.'), W('EVE', 'The evening before a special day.'),
    W('FAN', 'A device that blows air; also an admirer.'), W('FEE', 'A payment for a service.'),
    W('FIB', 'A small harmless lie.'), W('FIR', 'A conifer tree with needle leaves.'),
    W('FIT', 'Healthy; also to be the right size.'), W('FOE', 'An enemy.'),
    W('FRY', 'To cook in hot oil.'), W('FUR', 'Soft hair covering an animal.'),
    W('GAG', 'Something that stops speech; also a joke.'), W('GAP', 'An empty space between things.'),
    W('GAS', 'A fuel for stoves; also air-like matter.'), W('GEM', 'A precious stone.'),
    W('GET', 'To receive or obtain.'), W('GNU', 'A wildebeest; also a software project name.'),
    W('GOT', 'Received; obtained.'), W('GUM', 'Chewing sweet; tree resin.'),
    W('GUT', 'The stomach and bowels.'), W('GUY', 'A man or a rope holding a tent.'),
    W('HAY', 'Dried grass fed to animals.'), W('HEY', 'A greeting or call for attention.'),
    W('HID', 'Past tense of hide.'), W('HIP', 'The joint at the side of the pelvis.'),
    W('HIS', 'Belonging to him.'), W('HIT', 'To strike; a popular song.'),
    W('HOG', 'A pig raised for meat.'), W('HOP', 'To jump on one foot; a climbing plant.'),
    W('HOT', 'Having a high temperature.'), W('HOW', 'In what way; by what means.'),
    W('HUB', 'The centre of a wheel.'), W('HUE', 'A colour or shade.'),
    W('HUG', 'A tight embrace.'), W('HUM', 'A low droning sound.'),
    W('ICE', 'Frozen water.'), W('ILL', 'Unwell; sick.'),
    W('IRK', 'To annoy or irritate.'), W('ITS', 'Belonging to it.'),
    W('JAG', 'A sharp uneven edge.'), W('JAM', 'Sweet fruit spread; also a blockage.'),
    W('JAW', 'The bone that holds the teeth.'), W('JAY', 'A noisy bird with blue wings.'),
    W('JOB', 'Work done for pay.'), W('JOG', 'To run slowly for exercise.'),
    W('JOY', 'Great happiness.'), W('JUG', 'A container for pouring liquids.'),
    W('KEG', 'A small barrel for beer.'), W('KEN', 'Knowledge or understanding.'),
    W('KEY', 'A tool for opening locks; a piano lever.'), W('KID', 'A child; a baby goat.'),
    W('KIN', 'Relatives by birth or marriage.'), W('KIT', 'A set of tools or parts.'),
    W('LAG', 'To fall behind; a delay.'), W('LAP', 'The top of your thighs when sitting.'),
    W('LAW', 'Rules made by a government.'), W('LAX', 'Careless; not strict.'),
    W('LEA', 'An open meadow.'), W('LEE', 'Shelter from the wind.'),
    W('LET', 'To allow; to rent out.'), W('LEY', 'Grassland left fallow.'),
    W('LIB', 'Short for liberation, as in women lib.'), W('LID', 'A cover for a container.'),
    W('LIE', 'An untrue statement; to recline.'), W('LIP', 'The edge of the mouth.'),
    W('LIT', 'Lighted; also the past of light.'), W('LOB', 'To throw something in a high arc.'),
    W('LOG', 'A thick piece of wood; a written record.'), W('LOO', 'A toilet (British).'),
    W('LOT', 'A parcel of land; a great deal.'), W('LOW', 'Not high; near the ground.'),
    W('LOX', 'Smoked salmon.'), W('LUG', 'To drag a heavy load.'),
    W('AT', 'A preposition for place, time or price.'), W('IN', 'Inside; within.'),
    W('ON', 'Resting atop; switched on.'), W('OF', 'Belonging to; part of.'),
    W('TO', 'Moving toward a place.'), W('UP', 'Toward a higher place.'),
    W('IS', 'The third-person singular of be.'), W('IT', 'Used to refer to a thing.'),
    W('US', 'We; the people speaking.'), W('WE', 'You and I; people in general.'),
    W('BE', 'To exist; the verb of being.'), W('ME', 'I; myself.'),
    W('NO', 'Not any; the opposite of yes.'), W('SO', 'To such a degree.'),
    W('GO', 'To move or travel.'), W('OR', 'One or the other.'),
    W('AN', 'A single; the indefinite article before vowels.'), W('AS', 'In the role of; like.'),
    W('BY', 'Next to; using the agency of.'), W('DO', 'To perform an action.'),
    W('IF', 'On condition that.'), W('ID', 'Short for identification.'),
    W('OK', 'All right; acceptable.'), W('HI', 'A friendly greeting.'),
    W('OH', 'An expression of surprise.'), W('AH', 'An expression of realisation.'),
    W('EH', 'A questioning sound.'),
    W('RAN', 'Moved fast on foot (past tense of run).'), W('AI', 'A three-toed sloth.'),
    W('EWE', 'A female sheep.'), W('BUR', 'A prickly seed case that sticks to fur.'),
    W('BAA', 'The sound a sheep makes.'), W('LAY', 'To put or place something down.'),
  ],
});

crosswordSpec('W02-18', {
  summary: 'A connected opposites mini crossword cluing hot against cold, tall against short and full against empty, with crossing-letter checks.',
  instructions: crosswordInstructions('opposites'),
  theme: 'opposites',
  pool: [
    W('HOT', 'Having a high temperature.'), W('COLD', 'Having a low temperature.'),
    W('WARM', 'Moderately hot; not cold.'), W('COOL', 'Moderately cold; not warm.'),
    W('BIG', 'Large in size.'), W('SMALL', 'Not large.'),
    W('TALL', 'Great in height; not short.'), W('SHORT', 'Not tall; brief in length.'),
    W('FAST', 'Moving quickly.'), W('SLOW', 'Moving at a low speed.'),
    W('HARD', 'Firm to touch; not soft.'), W('SOFT', 'Gentle to touch; not hard.'),
    W('LIGHT', 'Not heavy; also bright daylight.'), W('DARK', 'With little or no light.'),
    W('OPEN', 'Not closed.'), W('SHUT', 'Closed firmly.'),
    W('DAY', 'The lit part of the day.'), W('NIGHT', 'The dark part of the day.'),
    W('DOWN', 'In a direction toward lower ground.'), W('LEFT', 'The side opposite right.'),
    W('NEAR', 'Close at hand.'), W('FAR', 'Distant; not near.'),
    W('HIGH', 'Far up; not low.'), W('LOW', 'Not high; near the ground.'),
    W('FULL', 'Containing as much as possible.'), W('EMPTY', 'Containing nothing.'),
    W('RICH', 'Having plenty of money or goods.'), W('POOR', 'Having little money.'),
    W('YOUNG', 'Not old; in the early years of life.'), W('OLD', 'Having lived for a long time.'),
    W('WET', 'Covered in water; not dry.'), W('DRY', 'Free from water; not wet.'),
    W('LOUD', 'Making a lot of noise.'), W('QUIET', 'Making little sound.'),
    W('EASY', 'Not difficult.'),
  ],
});

crosswordSpec('W02-19', {
  summary: 'A connected synonym-clue mini crossword where every clue is a synonym of its answer, from glad and rapid to gaze and gleam.',
  instructions: crosswordInstructions('synonym clues'),
  theme: 'synonym clues',
  pool: [
    W('GLAD', 'A synonym for happy.'), W('MERRY', 'A synonym for cheerful.'),
    W('HAPPY', 'A synonym for glad.'), W('RAPID', 'A synonym for fast.'),
    W('QUICK', 'A synonym for swift.'), W('SWIFT', 'A synonym for speedy.'),
    W('HUGE', 'A synonym for enormous.'), W('VAST', 'A synonym for immense.'),
    W('TINY', 'A synonym for very small.'), W('START', 'A synonym for begin.'),
    W('END', 'A synonym for finish.'), W('AID', 'A synonym for help.'),
    W('HELP', 'A synonym for assist.'), W('CALM', 'A synonym for quiet and peaceful.'),
    W('PEACE', 'A synonym for calm.'), W('GRAB', 'A synonym for seize quickly.'),
    W('SEIZE', 'A synonym for grab suddenly.'), W('GAZE', 'A synonym for stare.'),
    W('STARE', 'A synonym for gaze.'), W('PEEK', 'A synonym for glance quickly.'),
    W('SHINY', 'A synonym for bright and gleaming.'), W('GLEAM', 'A synonym for shine.'),
    W('SPARK', 'A synonym for a tiny flash of light.'),
  ],
});

crosswordSpec('W02-20', {
  summary: 'A connected mixed-vocabulary mini crossword drawing on bread, music, clocks, houses and dreams, with crossing-letter checks throughout.',
  instructions: crosswordInstructions('mixed general vocabulary'),
  theme: 'mixed general vocabulary',
  pool: [
    W('BREAD', 'A baked staple made from dough.'), W('MUSIC', 'Organised sounds from instruments or voices.'),
    W('DANCE', 'Moving rhythmically to music.'), W('PAPER', 'Thin flat material for writing on.'),
    W('CLOCK', 'An instrument that shows the time.'), W('WATCH', 'A small clock worn on the wrist.'),
    W('PHONE', 'A device for talking at a distance.'), W('TABLE', 'Furniture with a flat top on legs.'),
    W('CHAIR', 'A seat with a backrest for one person.'), W('HOUSE', 'A building people live in.'),
    W('WATER', 'The clear liquid in oceans and taps.'), W('EARTH', 'The planet we live on.'),
    W('GRASS', 'Short green plants covering ground.'), W('SOUND', 'What you hear when something vibrates.'),
    W('SMILE', 'A happy facial expression.'), W('SLEEP', 'Rest with closed eyes at night.'),
    W('DREAM', 'Images seen while asleep.'),
  ],
});

// ------------------------------------------------------------------ W06 specs
// W06 mirrors W06-01/02: prompts with a parallel review-guide answer list and
// no form activity. Every answer gives a defensible exemplar plus the
// alternatives that remain acceptable with a reason.
function vocabSpec(slotId, { summary, instructions, pairs }) {
  return spec(slotId, {
    summary,
    instructions,
    prompts: pairs.map(([prompt]) => prompt),
    answers: pairs.map(([, answer]) => answer),
  });
}

vocabSpec('W06-03', {
  summary: 'Sort twelve everyday words into categories, then find the exception word that breaks each rule and explain why it does not belong.',
  instructions: 'Read all twelve words before grouping anything. Make three categories of three words each and write the rule for each group in your own words. Then spot the exception: a word that looks like it belongs but breaks the rule. There is more than one defensible grouping, so the guide rewards a clear rule and reason, not one fixed answer. Try first, then compare.',
  pairs: [
    ['Sort into three groups of three: apple, hammer, banana, nail, pear, screw, peach, wrench, plum. Name each category and state its rule.', 'Fruit: apple, banana, pear, peach and plum all fit. Tools: hammer and wrench. Fasteners: nail and screw. A split of tools into tools versus fasteners is defensible when the rule says so.'],
    ['Add tomato, bolt and grape. Which group does each word join, and what rule decides it? Tomato is the interesting case — say why.', 'Bolt joins fasteners or tools. Grape joins fruit. Tomato is botanically a fruit but is used as a vegetable in cooking, so either placement earns credit when the reason is stated.'],
    ['Choose one word that could belong in two different groups. Explain both placements, then say which fits better and why.', 'For example, nail works as a fastener (a noun) and as an action (to nail boards). Both placements are acceptable; the better one is whichever matches the rule you wrote for that group.'],
    ['Invent a fourth category of your own using one word from each existing group plus one new word. Show that your new word fits your rule.', 'Exemplar: "things that roll" — plum, grape, plus a marble. Any new rule works when it is stated clearly and the new word demonstrably fits it.'],
  ],
});

vocabSpec('W06-04', {
  summary: 'Map the different meanings of one hard-working word, then use context clues to match each meaning to a sentence.',
  instructions: 'Some words lead double lives: one spelling, several meanings. Work out each meaning from the sentence around it, then map the meanings like branches from one trunk. Context decides which meaning is awake, so underline the clues that told you. The guide lists standard meanings; if you find another real meaning, write it in with evidence.',
  pairs: [
    ['"Please bank your cheque before lunch." and "We sat on the grassy bank of the river." What does bank mean in each sentence? Underline the clue words.', 'Money: to deposit means bank in the first sentence (clues: cheque, lunch errand). Riverbank: the sloping edge of a river (clue: river). Both meanings are standard.'],
    ['"The bat flew out of the cave at dusk." and "She swung the bat at the ball." Map both meanings of bat and give the clue in each.', 'Animal: a flying mammal (cues: flew, cave, dusk). Equipment: the club used in baseball or cricket (cues: swung, ball). Any third real meaning, such as a cricket verb, is acceptable with a sentence.'],
    ['Write one new sentence for each meaning of light: not heavy, and bright. Then write a sentence where light is a verb.', 'Not heavy: "The suitcase is light enough to carry." Bright: "Morning light filled the kitchen." Verb: "Please light the candle." A sentence for lightning or a traffic light also works if the meaning is clear.'],
    ['Pick one word from this sheet and add a meaning the sheet did not use. Write a sentence that proves your meaning.', 'Exemplars: bank as verb "to tilt a plane", bat as verb "to bat an eyelid", light as noun "a light on the stairs". Credit any meaning you can support with a sensible sentence.'],
  ],
});

vocabSpec('W06-05', {
  summary: 'Play context-clue detective: reread each sentence, hunt for the words around the mystery word, and work out its meaning.',
  instructions: 'Mystery words hide in plain sight: the rest of the sentence usually gives them away. Read the whole sentence first, then hunt for clue words — definitions, examples, comparisons or opposites. Say which clue type you found. The guide shows the intended meaning; another meaning is fine when the sentence clues genuinely support it.',
  pairs: [
    ['"The toddler was famished and ate three bowls of porridge." What does famished mean? Which clue words prove it?', 'Very hungry. Clues: ate three bowls of porridge shows the large appetite that defines famished.'],
    ['"Unlike the noisy market, the library was tranquil." What does tranquil mean, and which clue gives it away?', 'Calm and peaceful. The opposite clue "unlike the noisy market" signals quiet.'],
    ['"The scientist examined the tiny specimen with a microscope." What is a specimen? Name the clue.', 'A sample or example studied closely. The microscope clue shows something small being examined.'],
    ['Write your own sentence with the word enormous that contains a clue to its meaning, then swap sentences with a partner to test theirs.', 'Exemplar: "The enormous elephant needed a whole truck to carry its food." Any sentence whose other words point to very large counts as a working clue.'],
  ],
});

vocabSpec('W06-06', {
  summary: 'Explore how the prefix un- flips meanings, sort prefixed words by their base, and test new un- words you invent.',
  instructions: 'Prefixes are meaning machines bolted onto word fronts. Here, un- mostly means not, but check each word: sometimes the base hides. Break each word into prefix and base, say what not plus base gives you, and flag any word where the maths fails. The guide is the standard analysis; argue a different split when you can defend it.',
  pairs: [
    ['Split into prefix and base: unhappy, unfair, unlock, unkind. What does un- add in each word?', 'un + happy = not happy. un + fair = not fair. un + lock = to reverse locking. un + kind = not kind. In unlock the prefix reverses an action rather than negating a quality.'],
    ['Three of these keep their base meaning obvious: unsure, unwrap, unfit. One is trickier: understand. Explain the tricky one.', 'Sure, wrap and fit show through unchanged. Understand has no living base word "stand" doing the same job inside it; the un- there is historic, so treat the whole word as one unit.'],
    ['Invent two honest un- words and use each in a sentence: one meaning not, one meaning undo.', 'Exemplars: "unhelpful — the unhelpful librarian sent us away." (not) and "unbutton your coat" (undo). Any invented word works when the sentence shows which un- you meant.'],
    ['Why would "unhappy" and "unlock" confuse a reader who only memorised "un- means not"? Answer in two sentences.', 'Because unlock is not "not lock" but the reversal of locking, so the memorised rule gives the wrong meaning. Good readers test the result against the sentence.'],
  ],
});

vocabSpec('W06-07', {
  summary: 'Explore suffixes that change a word\'s job: sort -er, -ful, -less and -ly endings and explain what each one does.',
  instructions: 'Suffixes work at the back of a word and often change its job in the sentence. Chop each word into base and suffix, then say what the suffix contributed: a doer, full of, without, or in this manner. Watch for bases that change spelling when the suffix arrives. Compare with the guide, then justify any split you would argue differently.',
  pairs: [
    ['Split and label: teacher, farmer, swimmer. What job does -er do in each word?', '-er turns a verb into the person who does it: teach → teacher, farm → farmer, swim → swimmer.'],
    ['Sort by suffix meaning: hopeful, careful, homeless, fearless, joyful, careless. Which two suffixes appear, and what does each mean?', '-ful means full of (hopeful, careful, joyful). -less means without (homeless, fearless, careless). The pairs hope/fear and care in both forms make a neat comparison set.'],
    ['Change the spelling: happy becomes happier and happily. What happened to the y, and which other words behave the same way?', 'The y changes to i before the suffix: happy → happier, happily. Words like lucky → luckier and sunny → sunnier do the same.'],
    ['Pick one base word and attach two different suffixes from this sheet. Write a sentence with each, and say how the job of the word changed.', 'Exemplar: teach → teacher (the person) and teachable (can be taught). Any pair works when both sentences show the suffix doing its usual job.'],
  ],
});

vocabSpec('W06-08', {
  summary: 'Grow a meaning web around one word family, connect each branch to the centre, and spot the branch that drifted away.',
  instructions: 'Word families share a root but wander into different meanings over time. Put the centre word in the middle, branch outward to its relatives, and write how each branch relates to the centre. One branch here has drifted so far that cousins no longer recognise it — find it and argue your case. The guide shows standard links; a well-argued extra branch is welcome.',
  pairs: [
    ['Centre word: act. Branch to actor, action, active, actress. For each, write how the meaning connects to act.', 'Actor: the person who acts. Action: the deed itself. Active: doing, not still. Actress: a female actor (the gendered form is fading in favour of actor for everyone).'],
    ['Add these branches: exact, fact, factory. Which one shares the root but has drifted furthest in everyday meaning?', 'All come from Latin agere, to do or drive. Exact now means precise, fact means a deed done (a thing that happened), and factory is where things are made. Fact is arguably the most drifted in daily use — defend your pick.'],
    ['Draw a branch for a word you know is in the family but is not listed. Prove the connection with a sentence.', 'Exemplar: react — "The crowd reacted to the news" — to act back in response. Credit any genuine relative with a sentence showing the shared idea of doing.'],
    ['Explain in one sentence why "actress" may disappear from family webs in the future.', 'Because actor is increasingly used for everyone, so the separate -ess form is no longer needed. Accept any answer that links the change to fairness or simplicity.'],
  ],
});

vocabSpec('W06-09', {
  summary: 'Sort nouns you can touch from nouns you can only think, then rescue the tricky in-between words with better tests.',
  instructions: 'Concrete nouns name things with physical presence — you can see, touch, smell, taste or hear them. Abstract nouns name ideas and feelings that exist in thought: courage, yesterday, fairness. Some words sit on the fence. Sort first, then argue the borderline cases with a test you invent. The guide uses the standard school sorting; a reasoned fence-sitter placement is creditworthy.',
  pairs: [
    ['Sort concrete or abstract: chair, kindness, thunder, jealousy, soup, imagination, bicycle, Tuesday. Give your test for each.', 'Concrete: chair, thunder (heard), soup, bicycle. Abstract: kindness, jealousy, imagination, Tuesday (a label for time). The test: can a sense detect it, even indirectly?'],
    ['Fence-sitters: shadow, echo, pain, secret. Place each one and defend it in a sentence.', 'Shadow is visible, so mostly concrete. Echo is heard, so concrete by ear. Pain is felt in the body — concrete by feeling. Secret is information, so abstract. Reasonable splits earn credit when defended.'],
    ['Write one sentence turning an abstract noun concrete and one turning a concrete noun abstract, without changing the word.', 'Exemplar: "Kindness arrived with soup and a chair by the door" (abstract made visible). "The chair of the committee spoke last" (chair as a role, abstract). Any example showing the shift works.'],
    ['Invent a better test than "can I touch it?" for sorting nouns, and apply it to the word music.', 'Exemplar test: "Can it take up space and be sensed by at least one sense?" Music is heard, so it passes as concrete by ear — or argue it is abstract because no single object holds it. Either defended answer works.'],
  ],
});

vocabSpec('W06-10', {
  summary: 'Replace tired verbs with precise ones, then judge how each swap changes the picture a reader sees.',
  instructions: 'Blunt verbs like went, said and got tell the truth but paint in grey. Precise verbs add manner, speed and attitude. For each dull sentence, choose a sharper verb and say exactly what new detail it smuggles in. Sometimes the dull verb is honest and the sharp one exaggerates — the guide flags those cases. Alternatives are welcome when the added detail is named.',
  pairs: [
    ['Rewrite with a more precise verb: "She went to the shop." Give two different versions with different pictures, and name the extra detail in each.', 'Exemplar: "She jogged to the shop" (speed, fitness) and "She limped to the shop" (injury, effort). Any precise verb works when you name the detail it adds.'],
    ['"He said the password." Replace said three ways for three moods: secretive, angry, shy. What does each verb tell us that said does not?', 'Secretive: whispered (quiet, close distance). Angry: snapped (short, sharp). Shy: mumbled (unclear, reluctant). Each adds volume and attitude that said leaves out.'],
    ['Spot the exaggeration: "The baby demolished his lunch." Is demolished the right precision here? Rewrite honestly if not.', 'Demolished exaggerates: it suggests destruction, while eating is normal. Honest rewrite: "The baby wolfed his lunch" still adds speed, or "ate every mouthful" adds completeness without drama.'],
    ['Choose one dull verb you overuse — went, got, made, took — and write three sentences that replace it precisely.', 'Exemplar for took: "took the bus" → "caught the bus"; "took a photo" → "snapped a photo"; "took medicine" → "swallowed the pill". Credit any set where each replacement adds named detail.'],
  ],
});

vocabSpec('W06-11', {
  summary: 'Build a descriptive adjective scale from mild to extreme, then test whether swapping rungs changes the truth of a sentence.',
  instructions: 'Adjectives come in strengths like weather warnings. Arrange each set from mildest to strongest, then check the ends of your scale against a real sentence: does the strongest word overclaim? Context can bend a scale, so note where your ordering might flip. The guide gives a defensible scale, not the only one — argue yours with examples.',
  pairs: [
    ['Order mild to strong: freezing, chilly, cool, cold, icy. Then use your strongest word about a mildly cold room and report what goes wrong.', 'Cool → chilly → cold → icy → freezing is a reasonable scale. Calling a mild room freezing overclaims and sounds dishonest; icy already does most of the honest work.'],
    ['Order: annoyed, furious, angry, irritated, enraged. Where would you place mildly displeased, and why is irritated not the mildest?', 'Mildly displeased → irritated → annoyed → angry → furious → enraged. Irritated describes ongoing friction, which can feel worse than a moment of mild annoyance.'],
    ['Take the sentence "The soup was hot." Move hot up your own temperature scale by swapping in a stronger word. What did you gain and lose?', 'Exemplar: "scalding" gains intensity and warning but loses the neutral report; readers now expect a burn. Any answer naming the gain (force) and loss (accuracy) works.'],
    ['Invent a five-rung scale for messy using words you know. Mark which rung you would use for a bedroom floor with one sock out of place.', 'Exemplar: tidy-adjacent "cluttered" → "messy" → "chaotic" → "filthy" → "a health hazard". One sock: cluttered. Any five distinct rungs with a defended low-end choice earn credit.'],
  ],
});

vocabSpec('W06-12', {
  summary: 'Interpret six everyday idioms in context, then explain what each picture-word version adds to a plain sentence.',
  instructions: 'Idioms say one thing and paint another: raining cats and dogs is not about pets. Read each sentence for the real message, then unpack the picture the words paint. Idioms also age — one here may sound old-fashioned today. The guide gives the standard meaning; a fresher paraphrase is welcome when it keeps the real message.',
  pairs: [
    ['"Our team let the trophy slip through our fingers." What really happened, and what picture do fingers give?', 'The team missed a chance they nearly had. Fingers paint something held then lost — the closeness of the near-miss is the point.'],
    ['"After months of practice, the speech went down a treat." Interpret it, and say whether the idiom sounds modern or dated.', 'It went very well and was enjoyed. Down a treat is old-fashioned British slang; a modern speaker might say "went brilliantly". Either paraphrase is fine.'],
    ['"He has a chip on his shoulder about losing." What does the picture of a chip suggest about his attitude?', 'He nurses a grudge and feels wronged, ready to argue about it. The chip is a small burden carried everywhere, which is exactly how a grudge behaves.'],
    ['Write a plain sentence and an idiom version of the same message about being very tired. What does the idiom add?', 'Plain: "I am exhausted." Idiom: "I could sleep for a week" or "dead on my feet". The idiom adds exaggeration and a picture; credit any pair where the message matches.'],
  ],
});

vocabSpec('W06-13', {
  summary: 'Match words that travel in pairs — make a decision, heavy rain — and explain why the wrong partner sounds off.',
  instructions: 'Some word partners are glued together by habit: we say make a decision, never do a decision, and heavy rain, never strong rain. These partnerships are called collocations. Match each verb or adjective to its natural partner, then explain why the misfit sounds wrong even though each word is real. The guide lists the standard partnerships used in careful English.',
  pairs: [
    ['Match: make/do adecision, make/do homework, make/do a mistake. Which verb goes with all three, and which with none?', 'Make goes with a decision and a mistake. Do goes with homework. "Do a decision" and "make homework" sound wrong because English habit, not logic, chooses the partner.'],
    ['Match the adjective: heavy rain, strong rain, powerful rain. Which is the natural partner, and why do the others jar?', 'Heavy rain is the collocation. Strong and powerful are real adjectives but English habit pairs rain with heavy, as in heavy traffic and heavy snow.'],
    ['Correct the collocation errors: "She made a photo of the castle" and "I have strong hunger." Give natural versions.', '"She took a photo of the castle" (take a photo is the fixed partnership). "I am very hungry" — hunger takes very, not strong.'],
    ['Find one collocation pair from your own speech that a learner might miss, and write the sentence that proves it sounds natural.', 'Exemplar: "catch a cold" — "He caught a cold at the match." Any genuine fixed pair (catch a bus, pay attention, do your best) with a natural sentence earns credit.'],
  ],
});

vocabSpec('W06-14', {
  summary: 'Slide between formal and informal word choices and judge which register fits each audience and moment.',
  instructions: 'Register is the outfit a sentence wears: the same message can greet a headteacher or a best friend. For each sentence, choose the formal and informal versions, then say what would go wrong if you swapped them. Neither register is better — each is right in its room. The guide gives standard pairings; your own examples complete the set.',
  pairs: [
    ['Rewrite formally: "Hey, can I book a table for two?" Then say where the original version would be fine.', 'Formal: "Good evening, I would like to reserve a table for two, please." The original is fine texting a friend or calling a casual café; a smart restaurant booking deserves the formal version.'],
    ['Choose: "kindly furnish the requested document" or "send me that form, yeah?" Which fits an email to a council office, and what breaks in the other?', 'The first fits. The second breaks three ways: yeah is casual, the order sounds like a demand, and the office may not prioritise a rude request.'],
    ['"Purchase" and "buy" mean the same. When is purchase the right word and when is it stuffy?', 'Purchase suits receipts, contracts and formal notices ("purchases over £100"). Shopping with friends, "buy" is natural; "purchase" there sounds like a robot wrote your list.'],
    ['Turn this notice informal without changing its facts: "Passengers are requested to vacate the platform." Then say what is lost.', 'Informal: "Everyone off the platform, please!" Lost: the official authority and politeness of a public announcement. Any version keeping the instruction earns credit.'],
  ],
});

vocabSpec('W06-15', {
  summary: 'Take one familiar word on a detective trip through its history, then record where its meaning changed along the way.',
  instructions: 'Every word has a biography: a first meaning, borrowed clothes, and journeys across languages. Pick the word assigned in prompt one, trace where it came from (a dictionary etymology box works well), and note how the meaning shifted. You are recording research, not inventing it — quote your source type for each step. The guide follows standard references; a better-sourced alternative wins.',
  pairs: [
    ['Word: robot. It comes from a Czech play written in 1920. In the play, what did robot mean, and where did the playwright get the parts?', 'In Karel Capek\'s play R.U.R., robots were artificial workers made of synthetic flesh. The word comes from Czech robota, forced labour or drudgery, suggested by his brother Josef.'],
    ['Word: villain. It once meant something harmless. What did it mean, and how did the insult grow?', 'It comes from Latin villa, a farmhouse; a villain was first a farm servant or peasant. Over centuries it slid to a criminal, then to the story\'s bad character.'],
    ['Word: nice. Its ancestors meant foolish and fastidious before it meant pleasant. Order the senses oldest to newest and explain the journey.', 'Latin nescius (ignorant) → foolish → fussy and exact → pleasant and agreeable. The word climbed from insult to compliment as its social meaning softened. Accept the same journey with dates attached from a dictionary.'],
    ['Choose a word you use daily and look up its origin. Record: language of origin, first meaning, and one meaning shift.', 'Exemplar: "breakfast" — break + fast, the fast being the night\'s fast broken in the morning. Any sourced origin with a genuine shift earns credit; note the dictionary you used.'],
  ],
});

vocabSpec('W06-16', {
  summary: 'Explain a technical word to a ten-year-old: find the plain core, add a picture, then test the explanation on a listener.',
  instructions: 'Technical words frighten people because they arrive without introductions. Your job: introduce one properly. State the plain core meaning in everyday words, attach a picture or comparison, and give one real example. Then test it. A good explanation loses no accuracy, only jargon. The guide models each explanation; yours must teach the same core in simpler clothes.',
  pairs: [
    ['Explain photosynthesis to a ten-year-old in two sentences. Keep the science accurate.', 'Exemplar: "Plants cook their own food using sunlight. They take in air and water, use the sun\'s energy to mix them into sugar, and breathe out oxygen." Any version keeping light + water + air + food earns credit.'],
    ['Explain gravity to a ten-year-old, then explain it again using a ball rolling off a table as your picture.', 'Exemplar: "Gravity is an invisible pull that drags everything toward the Earth." Picture version: "Drop the ball and the Earth pulls it down, just as if the floor were a magnet." Any comparison showing the pull counts.'],
    ['Explain a fraction to a ten-year-old using pizza, then name the two jobs of the top and bottom numbers.', 'Exemplar: "A fraction is part of a whole pizza. The top number counts the slices you have; the bottom number counts all the slices there were." Any slicing picture with numerator and denominator roles named works.'],
    ['Pick one technical word from science or sport, write your two-sentence explanation, and report what your listener repeated back.', 'Credit follows the report: an honest account of what a listener understood, plus one fix you would make. Exemplars: velocity (speed with direction), umpire (the referee who settles calls).'],
  ],
});

vocabSpec('W06-17', {
  summary: 'Compare near-synonyms that dictionaries lump together, then pin down the shade of meaning that separates them.',
  instructions: 'Dictionaries group words that merely visit the same neighbourhood. Your job is finer: find the exact shade that separates near-synonyms. For each pair, write test sentences where swapping the words changes the meaning, and name the shade in one phrase. Some pairs differ by strength, some by politeness, some by who or what they describe. The guide gives the standard shades; a sharper test sentence beats them.',
  pairs: [
    ['Distinguish: error, mistake, blunder. Rank them mild to severe and give one test sentence for the strongest.', 'Error is neutral (a wrong value). Mistake adds human carelessness. Blunder is a clumsy, embarrassing mistake. Test: "a spelling error" but never "a spelling blunder" for one wrong letter.'],
    ['Distinguish: ask, request, demand. What separates them — force, politeness, or power? Give a sentence for each.', 'Ask is neutral. Request is polite and formal. Demand carries power and expects obedience. Test: you ask a friend, request a refund, and a king demands taxes.'],
    ['Distinguish: childish and childlike. Both describe children. Which is praise and which is insult, and how do you know?', 'Childlike is praise: innocent, spontaneous, wonder-filled. Childish is insult: immature, sulky. The suffixes -like (resembling) and -ish (somewhat, dismissively) carry the difference.'],
    ['Pick your own near-synonym pair (big/large, start/begin, say/tell) and write the shade that separates them with a test sentence.', 'Exemplar: say needs a quoted message ("say hello"), tell needs a listener ("tell me a story"), so "tell hello" fails. Any pair with a working swap-test earns credit.'],
  ],
});

vocabSpec('W06-18', {
  summary: 'Keep a journal for unfamiliar words you meet while reading: record the word, your guess, the real meaning, and a sentence of your own.',
  instructions: 'Readers meet strangers constantly and usually wave them past. This journal stops them politely: copy the word, guess from context, then check a dictionary and record the real meaning. Finish with your own sentence. Four entries build the habit. There is no wrong word to collect — only guesses you tested honestly and meanings you verified.',
  pairs: [
    ['Entry one: choose an unfamiliar word from something you read this week. Write the word, where you met it, and your context guess.', 'Exemplar format: "Meticulous — in the workshop chapter. Guess: careful and exact, because the builder checked every joint twice." Any real entry with a stated guess earns credit.'],
    ['Check your guess in a dictionary. Write the real meaning and say whether your guess was right, close, or wide of the mark.', 'Credit the honesty, not the luck: a wrong guess recorded and corrected is a successful journal entry. The dictionary meaning should be paraphrased in your own words.'],
    ['Write your own sentence using the word so that a reader could guess its meaning from your sentence alone.', 'Exemplar: "She was meticulous about her garden, weeding each bed until every row was perfect." Any sentence carrying enough context clues works.'],
    ['Add a second entry for a word you have met before but never looked up. Why did this one finally stop you?', 'Exemplar: "quay" — met at the harbour in three books before the trip forced a lookup. Any entry naming the trigger (a trip, a test, repeated meetings) earns credit.'],
  ],
});

vocabSpec('W06-19', {
  summary: 'Choose the best meaning of a word for each context, then defend the choice against the runner-up meaning.',
  instructions: 'Words carry several meanings in a toolbox and use one at a time. For each sentence, pick the meaning that fits, then say why the runner-up meaning fails in that exact sentence. The defence matters more than the pick: a wrong meaning with a sharp disproof teaches more than a lucky guess. The guide lists the standard winners and the fatal flaw in each runner-up.',
  pairs: [
    ['Sentence: "The crane lifted the steel beam over the site." Choose: tall wading bird, or lifting machine. Disprove the runner-up.', 'Machine. A bird cannot lift steel beams; the verb lifted and the site context kill the bird meaning.'],
    ['Sentence: "She wound the clock before bed." Choose: past tense of wind (turning), or a long narrow band. Disprove the runner-up.', 'Turning: you wind a clock by turning its key. The band meaning cannot take "the clock" as its surface after bed-time routine verb — the sentence needs an action verb.'],
    ['Sentence: "The band played all evening." Two meanings of band are possible in English. Which fits, and what clue decides it?', 'Musical group: played all evening needs performers. The strip-of-material meaning cannot play, so the clue verb decides it absolutely.'],
    ['Write a sentence where the word bat genuinely allows two readings, then explain both.', 'Exemplar: "He watched the bat fly" fails as a double (only animal fits fly). Better: "The bat rested by the door" — sports bat leaning there, or the animal hanging asleep. Credit any sentence with two honest readings and both explained.'],
  ],
});

vocabSpec('W06-20', {
  summary: 'Teach a new word to a partner using only meaning, picture and example — then check what they caught and what they missed.',
  instructions: 'Teaching a word is not reciting its dictionary line. Choose a word your partner probably does not know, then teach it three ways: a plain meaning, a picture or comparison, and an example sentence with the word doing real work. No spelling aloud until the end. Afterward, your partner repeats the meaning in their own words — that retelling is your score. The guide models one full lesson.',
  pairs: [
    ['Model lesson: teach "reluctant" in three moves — plain meaning, picture, example. Write all three.', 'Plain: not wanting to do something. Picture: the dog planted at the vet door, pulling backward. Example: "Reluctant to speak, she let her brother do the talking." Any three-move lesson teaching the same core earns credit.'],
    ['Your turn: choose your word and write your three teaching moves before you speak. Word: __________ (fill in).', 'Credit follows the written plan: a word your partner is unlikely to know, a plain meaning without jargon, a picture, and an example. Common picks: stubborn, demolish, generate, invisible.'],
    ['Partner retelling: write the meaning your partner repeated back, word for word as you remember it. What did they catch?', 'Exemplar report: "She said reluctant means you really do not want to, even if you end up doing it." Note what survived the journey: core meaning, example, or picture.'],
    ['Fix one gap: if your partner missed a shade (for example, reluctant versus refusing outright), write the extra sentence you wish you had said.', 'Exemplar fix: "And notice — reluctant people still do the thing slowly; refusing means they will not do it at all." Any sentence patching the exact gap your partner showed earns credit.'],
  ],
});

// ------------------------------------------------------------------ W07 specs
// W07 mirrors W07-01/02: a form activity with plan boxes and draft rows,
// four step prompts, and no answer key — the writing is the reader's own.
function writingSpec(slotId, { summary, instructions, prompts, sections }) {
  return spec(slotId, {
    summary,
    instructions,
    prompts,
    activity: form(...sections),
    verification: { kind: 'open-response' },
  });
}

writingSpec('W07-03', {
  summary: 'Plan and draft a short story in which one small kindness changes the whole shape of a character\'s day.',
  instructions: 'Keep the kindness small and believable — a held gate, a shared umbrella, a remembered name. The interest is in the ripple: how one small act bends the rest of the day. Use the plan boxes, then draft the scene. Invent everything; do not use real people\'s private details. Open-ended work has no answer key.',
  prompts: [
    'Choose the kind act and the person who does it. What makes it small rather than grand?',
    'Decide what the receiver\'s day looked like before the act, in one concrete detail.',
    'Write the moment of the kindness with one sensory detail (sound, touch, sight).',
    'End by showing one later moment that is different because of the act. Underline the link.',
  ],
  sections: [
    F('Kindness plan', ['The kind act', 'Before / after the act'], 2),
    F('Draft: the day turns', ['Scene text'], 5),
  ],
});

writingSpec('W07-04', {
  summary: 'Write one short scene twice, from two different viewpoints, and notice what only the second telling can see.',
  instructions: 'Pick a small, loaded moment — an apology, a discovery, a goodbye — and tell it twice. First telling: inside one character\'s head. Second: inside the other\'s, retelling the same events. Keep the facts identical; let only the viewpoint move. Open-ended work has no answer key, so the comparison is the lesson.',
  prompts: [
    'Choose the moment and the two characters. List three facts both tellings must keep identical.',
    'Write the first version (about 120 words) from Character A, including one thought only A could have.',
    'Write the second version from Character B. Reuse at least two facts, but change what B notices.',
    'Add one line at the end: what does the second telling reveal that the first could not show?',
  ],
  sections: [
    F('Shared facts', ['Fact both versions keep'], 3),
    F('Version A', ['Scene text'], 4),
    F('Version B', ['Scene text'], 4),
    F('What changed', ['Revelation'], 1),
  ],
});

writingSpec('W07-05', {
  summary: 'Write a dialogue scene where feelings are never named — the reader must hear them through words, pauses and actions alone.',
  instructions: 'Rule of the scene: the feeling words (angry, sad, happy, nervous and their cousins) are banned. Your characters may dodge, joke, go quiet or change the subject — anything except announcing the feeling. Draft the exchange, then check your ban list before you finish. Open-ended work has no answer key.',
  prompts: [
    'Choose the feeling the scene must carry without naming it, and the relationship between the speakers.',
    'Give each speaker one secret the other does not know. How does the secret bend their lines?',
    'Write 8–12 lines of dialogue. Include at least one pause, interruption or subject change.',
    'Reread and delete any banned feeling word. Underline the line where the feeling finally shows.',
  ],
  sections: [
    F('Scene setup', ['Feeling (hidden)', 'Speakers and secret'], 2),
    F('Dialogue draft', ['Line / action'], 6),
  ],
});

writingSpec('W07-06', {
  summary: 'Reveal a setting through sound alone: build a place a reader can hear, from first noise to final hush.',
  instructions: 'Close your eyes and listen: every place has a soundtrack before it has a picture. Choose a real-feeling but invented place, catalogue its sounds from near to far, then let a character move through it so the sounds change. Sight words (saw, looked, bright colours) are rationed — sound carries the scene. Open-ended work has no answer key.',
  prompts: [
    'Name your place and list five sounds it makes, from loudest to softest.',
    'Choose the sound that changes when something arrives or leaves. What does the change signal?',
    'Draft the scene: a character enters, hears the place in layers, and reacts to one sound.',
    'End on a sound, not a sight. Underline the sound that tells the reader the most.',
  ],
  sections: [
    F('Sound catalogue', ['Sound', 'Near or far?'], 4),
    F('Draft: listening', ['Scene text'], 5),
  ],
});

writingSpec('W07-07', {
  summary: 'Tell a small story through a handful of letters, letting each writer\'s voice and blind spots shape the tale.',
  instructions: 'Letters let storytellers argue with themselves across time. Plan two correspondents with different voices, then write three short letters that together tell one story — including something one writer gets wrong. Dates and salutations do quiet work: use them. Invent the correspondents; no real addresses or private details. Open-ended work has no answer key.',
  prompts: [
    'Invent the two writers and the subject they both write about. How do their voices differ?',
    'Letter one: introduce the subject as Writer A sees it. Keep it under 80 words.',
    'Letter two: reply as Writer B, correcting or adding to A\'s version.',
    'Letter three: a final note where the story\'s real turn lands. Underline the sentence that changes everything.',
  ],
  sections: [
    F('Correspondents', ['Writer', 'Voice and blind spot'], 2),
    F('Letter draft', ['Letter'], 3),
  ],
});

writingSpec('W07-08', {
  summary: 'Write about a character who abandons Plan A mid-story, and make the change feel earned rather than random.',
  instructions: 'A changed plan is only good drama if the old plan made sense first. Build a character with a clear intention, plant the crack that undermines it, then let new evidence force the switch. The reader should think: of course, given that. Open-ended work has no answer key — happenings are invented, logic is yours to defend.',
  prompts: [
    'State your character\'s original plan in one sentence. Why does it seem like a good plan at first?',
    'Plant the crack: one fact, person or failure that will undermine the plan later.',
    'Draft the pivot scene where the character sees the crack clearly and chooses differently.',
    'Finish with the new plan\'s first step. Underline the line where the old plan is given up.',
  ],
  sections: [
    F('Plan A and its crack', ['Original plan', 'The undermining fact'], 2),
    F('Draft: the pivot', ['Scene text'], 5),
  ],
});

writingSpec('W07-09', {
  summary: 'Take an ordinary household tool and invent a surprising second job for it inside a short scene.',
  instructions: 'The tool must stay recognisable — a corkscrew, a hairdryer, a potato peeler — but its new job should be unexpected and yet, once explained, oddly sensible. Build the scene so the reader meets the tool at work before guessing the original job. Invent freely and keep the explanation honest about how the tool\'s real features make the new use possible. Open-ended work has no answer key.',
  prompts: [
    'Choose the tool and list two of its real features (shape, heat, spin, grip) the new use will exploit.',
    'Decide the unusual job. Why would anyone need this tool to do that?',
    'Draft the scene: show the tool at its new work before naming what it normally is.',
    'End with a small consequence of the unusual use. Underline the feature that made it possible.',
  ],
  sections: [
    F('Tool and features', ['Tool', 'Unusual job', 'Feature used'], 2),
    F('Draft: at work', ['Scene text'], 5),
  ],
});

writingSpec('W07-10', {
  summary: 'Solve a story problem with no magic at all: resourcefulness, patience and one well-chosen ordinary object.',
  instructions: 'No spells, no coincidences from the sky, no sudden helpers. Your character solves the problem the slow honest way: noticing, trying, failing once, then succeeding with ordinary means. The pleasure is watching cleverness work. Open-ended work has no answer key — the method is invented, the logic must hold.',
  prompts: [
    'State the problem in one sentence and why it matters to the character today.',
    'List two ordinary objects nearby and one skill the character already has.',
    'Draft the first attempt failing for a believable reason.',
    'Draft the successful attempt. Underline the moment the character uses the skill or object differently.',
  ],
  sections: [
    F('Problem and resources', ['Problem', 'Objects / skill'], 2),
    F('Draft: attempts', ['Attempt and result'], 4),
  ],
});

writingSpec('W07-11', {
  summary: 'Engineer a believable misunderstanding — everyone reasonable, nobody stupid — and let it unravel on schedule.',
  instructions: 'Believable misunderstandings come from missing information, not missing brains. Give each character one true belief and one gap, then show the gap doing damage. Both sides must behave sensibly with what they know. When the truth lands, it should fit every earlier scene. Open-ended work has no answer key.',
  prompts: [
    'Name the two characters, the fact both are missing, and what each wrongly assumes instead.',
    'Write the scene where the wrong assumption first steers a decision. Mark the exact line it bends.',
    'Draft the moment the missing fact surfaces and both characters re-read the past.',
    'Add one closing line: what changes between them now that the fact is shared? Underline it.',
  ],
  sections: [
    F('Beliefs and gaps', ['Character', 'Believes', 'Missing fact'], 2),
    F('Draft: misunderstanding', ['Scene text'], 5),
  ],
});

writingSpec('W07-12', {
  summary: 'Open a story in the middle of the action — a verb first, explanations later — and earn the reader\'s first page.',
  instructions: 'Action openings trust the reader: something is happening, and the who and why can wait thirty seconds. Start with a strong verb and a character already committed, then feed in background only when the action earns the pause. Draft three openings and keep the one that raises the sharpest question. Open-ended work has no answer key.',
  prompts: [
    'Choose the action your story opens with (running, arguing, landing, fleeing) and who is doing it.',
    'Write opening version one: verb first, no names for three lines, one unanswered question raised.',
    'Write opening version two: same action, different first sentence. Which question is sharper?',
    'Continue your chosen opening for five more lines, adding exactly one background fact. Underline it.',
  ],
  sections: [
    F('Opening attempts', ['Version', 'First sentence and question raised'], 2),
    F('Continuation', ['Scene text'], 4),
  ],
});

writingSpec('W07-13', {
  summary: 'Close a story with a character\'s choice, not an explanation — the ending proves who they have become.',
  instructions: 'Good endings are decisions wearing scene clothes. Set up two possible endings only your character could choose between, make both tempting, then let the character pick — and show the price of picking. Explain nothing afterward. Open-ended work has no answer key; the choice and its cost are your invention.',
  prompts: [
    'Set up the fork: option one (safe, familiar) and option two (risky, wanted). Why does each tempt?',
    'Write the scene at the fork. Give your character one line of dialogue that holds the hesitation.',
    'Draft the choice being made in action, not narration — a hand let go, a door opened, a word sent.',
    'Add the final image: the first consequence visible. Underline the action that carries the choice.',
  ],
  sections: [
    F('The fork', ['Safe option', 'Risky option'], 2),
    F('Draft: the choice', ['Scene text'], 5),
  ],
});

writingSpec('W07-14', {
  summary: 'Describe a place using every sense except sight — the reader builds the picture without a single colour word.',
  instructions: 'This is harder than it sounds: no colours, no shapes-as-seen, no "looked". Sound, smell, touch, taste and temperature must carry the whole place. Draft the description, then play censor: hunt down any sight words that slipped in and replace them with evidence from the other four senses. Open-ended work has no answer key.',
  prompts: [
    'Choose the place and list three details each for smell, sound and touch or temperature.',
    'Draft six to eight sentences describing the place with no sight vocabulary at all.',
    'Reread with a censor\'s eye: circle any sight words (saw, bright, dark, shape) and rewrite those lines.',
    'Add a final sentence where one sense reveals a secret about the place. Underline the sense you used.',
  ],
  sections: [
    F('Sense bank', ['Smell', 'Sound', 'Touch / temperature'], 3),
    F('Draft: the place', ['Description'], 5),
  ],
});

writingSpec('W07-15', {
  summary: 'Build suspense the honest way: plant three small, ordinary details and let the reader dread the fourth.',
  instructions: 'Suspense is not explosions; it is information rationed. Plant three details that look harmless on their own — a sound at the wrong hour, a door lately stuck, a name mispronounced — each one subtly off. Draft the scene where the third detail lands and the reader understands more than the character does. Open-ended work has no answer key.',
  prompts: [
    'Choose your three details. For each, write why it is almost — but not quite — normal.',
    'Draft the opening where detail one appears and is shrugged off.',
    'Draft the middle where detail two repeats with a twist.',
    'End on detail three, unresolved. Underline the detail and the sentence where the reader ahead of the character feels it.',
  ],
  sections: [
    F('Three details', ['Detail', 'Why it seems almost normal'], 3),
    F('Draft: rising dread', ['Scene text'], 5),
  ],
});

writingSpec('W07-16', {
  summary: 'Turn a real-feeling memory into fiction: keep the emotional truth, change every identifying fact.',
  instructions: 'Writers mine memory but bury the address. Take a vivid remembered moment and change names, places, dates and the chain of events until no one in it is recognisable — while keeping the feeling true. First list what you are changing, then draft the fictional version. Do not use real private details about identifiable people. Open-ended work has no answer key.',
  prompts: [
    'Recall the moment privately. List four identifying facts you will change (names, place, time, outcome).',
    'Name the core feeling in one word. That feeling stays; everything else moves.',
    'Draft the fictional scene, keeping the feeling and changing every listed fact.',
    'Note one line where the true feeling shows through the invented facts. Underline it.',
  ],
  sections: [
    F('Memory to fiction', ['Real fact', 'Fictional change'], 4),
    F('Draft: the scene', ['Scene text'], 5),
  ],
});

writingSpec('W07-17', {
  summary: 'Write operating instructions for an imaginary device so clearly that a reader could almost run it — almost.',
  instructions: 'Instruction writing is a craft: warn first, number the steps, name every part. Invent a device gentle enough to exist and strange enough to need instructions — a cloud-napping pillow, a homework-eating desk bell. Your manual must include safety warnings, three numbered steps and a troubleshooting note. Open-ended work has no answer key.',
  prompts: [
    'Invent the device and its one job. Draw or list its named parts.',
    'Write two safety warnings that are funny but also show you understand how it could go wrong.',
    'Write three numbered operating steps a stranger could follow in order.',
    'Add one troubleshooting line for the most likely failure. Underline the step where the device\'s quirk appears.',
  ],
  sections: [
    F('Device plan', ['Part name', 'What it does'], 4),
    F('Manual draft', ['Warnings / steps / fix'], 5),
  ],
});

writingSpec('W07-18', {
  summary: 'Send a character on a journey where every problem is solved — or caused — by the one item they carried.',
  instructions: 'One item, carried from the first line, must earn its place in every episode: it solves one crisis, fails at the next, and surprises at the end. Choose something ordinary with one hidden strength. Map its three appearances before drafting, so the final payoff feels planted, not lucky. Open-ended work has no answer key.',
  prompts: [
    'Choose the traveller, the destination, and the single essential item. Why this item and no other?',
    'Plan three appearances: the item saves the day, the item fails, the item surprises everyone.',
    'Draft the middle crisis where the item fails and the traveller must improvise around it.',
    'Draft the arrival, where the item\'s surprise use matters. Underline the line that pays off the first appearance.',
  ],
  sections: [
    F('Journey map', ['Episode', 'Item\'s role'], 3),
    F('Draft: the journey', ['Scene text'], 5),
  ],
});

writingSpec('W07-19', {
  summary: 'Revise a muddy scene for clarity: name the fog, cut it, and rebuild the passage so a cold reader follows instantly.',
  instructions: 'Clarity problems have names: vague pronouns, buried verbs, missing time markers, unexplained objects. Take the practice passage in prompt one, diagnose its fog in the margin, then rewrite it clean. Keep the events, lose the fog. Open-ended work has no answer key — your rewrite is judged by whether a cold reader gets it first time.',
  prompts: [
    'Read this muddy passage: "He gave it to her after that thing happened near there, and she was not happy when it broke." List three clarity faults.',
    'Rewrite the passage so a reader knows who, what and when without guessing. Keep it under 40 words.',
    'Now draft two sentences of your own scene, then revise them once, replacing every vague pronoun with its noun.',
    'Write the rule you will now obey when drafting. One sentence, pinned above your desk.',
  ],
  sections: [
    F('Fog diagnosis', ['Fault', 'Fix'], 3),
    F('Revised draft', ['Text'], 4),
  ],
});

writingSpec('W07-20', {
  summary: 'Plan and draft a complete flash-fiction story — under 300 words — with a turn the reader did not see coming.',
  instructions: 'Flash fiction is a full story at sprint length: character, want, obstacle, turn, ending. Plan the skeleton first, including the turn, then draft tight. Every sentence must pull weight; if a line only decorates, cut it in revision. Count your words at the end and write the total in the margin. Open-ended work has no answer key.',
  prompts: [
    'Skeleton first: character and want, obstacle, the turn, the final image. One line each.',
    'Draft the story in under 300 words. Start as late as possible, end as early as possible.',
    'Revise: cut one decorative sentence and one repeated idea. Note your new word count.',
    'Test the turn: reread the final line. Underline the earlier sentence it secretly depends on.',
  ],
  sections: [
    F('Skeleton', ['Element', 'Your version'], 4),
    F('Draft: flash fiction', ['Story text (under 300 words)'], 5),
  ],
});

// ------------------------------------------------------------------ W10 specs
// W10 mirrors the reading-log siblings in spirit (use with a text you are
// reading now, record the page or chapter as evidence) with a form activity
// per organizer. No answer key: every entry is the reader's own evidence.
function readingSpec(slotId, { summary, instructions, prompts, sections }) {
  return spec(slotId, {
    summary,
    instructions,
    prompts,
    activity: form(...sections),
    verification: { kind: 'open-response' },
  });
}

const READING_GUIDE = 'Use this organizer with a book, story, article or poem you are reading now, and add the page or chapter for every piece of evidence so you can find it again. Short quotations are fine; long copying is not needed. Skipping a row is allowed when your text truly has nothing for it — note "not in my text" rather than inventing. There is no answer key: the text is your evidence.';

readingSpec('W10-06', {
  summary: 'Track a character\'s key choice and what it costs: the decision, the evidence, and the consequence that follows.',
  instructions: `${READING_GUIDE} Focus on one choice that changes things, not every small decision.`,
  prompts: [
    'Name the character and the choice they face. What are the two options as the character sees them?',
    'Record the choice they make and quote or paraphrase the evidence (page or chapter).',
    'Trace one direct consequence: what happens next because of that choice?',
    'Trace one knock-on consequence later in the text. How is it still connected to the choice?',
  ],
  sections: [
    F('Choice and evidence', ['Choice', 'Evidence (page / chapter)'], 2),
    F('Consequences', ['Consequence', 'Immediate or later?'], 2),
  ],
});

readingSpec('W10-07', {
  summary: 'Analyse how a story\'s setting shapes the action: the place and time, and the pressures they put on characters.',
  instructions: `${READING_GUIDE} Treat the setting as a force, not wallpaper: ask what the place and time make easy, hard or impossible.`,
  prompts: [
    'Describe the setting: where and when, with two details the author gives you (page or chapter).',
    'Pick one action a character takes. How does the setting make that action necessary or dangerous?',
    'Name one thing a character cannot do in this setting. How does that limit the story?',
    'If the same story were set in your town today, what one event would have to change? Explain.',
  ],
  sections: [
    F('Setting evidence', ['Detail', 'Page / chapter'], 3),
    F('Setting and action', ['Action', 'How the setting drives it'], 2),
  ],
});

readingSpec('W10-08', {
  summary: 'Map a story\'s central conflict from spark to resolution, noting who wants what and how the ending settles it.',
  instructions: `${READING_GUIDE} A conflict needs two wills or a will against a force. Name both sides before you judge the ending.`,
  prompts: [
    'State the central conflict in one sentence: who wants what, and what stands in the way?',
    'Find the moment the conflict sharpens (page or chapter). What new pressure arrives?',
    'How is the conflict resolved — won, lost, compromised, or left open? Quote the settling moment.',
    'Judge fairly: does the resolution grow out of earlier events, or arrive by luck? Give evidence.',
  ],
  sections: [
    F('Conflict map', ['Stage', 'What happens', 'Evidence'], 3),
    F('Resolution judgement', ['Fair or lucky?', 'Reason'], 1),
  ],
});

readingSpec('W10-09', {
  summary: 'Compare two characters honestly: what each wants, how each acts under pressure, and where they truly differ.',
  instructions: `${READING_GUIDE} Compare like with like: judge both characters on the same questions so the differences mean something.`,
  prompts: [
    'Name both characters and each one\'s main want at the start of the text.',
    'Find one scene where both face the same kind of pressure. How does each respond? (Evidence for both.)',
    'One trait they share and one trait that separates them — with a page or chapter for each.',
    'Which character changes more by the end? Defend your pick with the strongest evidence you found.',
  ],
  sections: [
    F('Side by side', ['Question', 'Character A', 'Character B'], 4),
  ],
});

readingSpec('W10-10', {
  summary: 'Compare two texts on the same topic: purpose, evidence and tone, and which one earns your trust more.',
  instructions: `${READING_GUIDE} Use two texts you have actually read — articles, stories, poems or chapters. Record titles so the comparison can be checked.`,
  prompts: [
    'Record both texts (titles and authors) and each one\'s purpose in a sentence.',
    'For the point where they agree most, give one piece of evidence from each text.',
    'For the point where they disagree or differ in tone, give one piece of evidence from each.',
    'Which text do you trust more on this topic, and which single piece of evidence decides it?',
  ],
  sections: [
    F('Two texts', ['Aspect', 'Text 1', 'Text 2'], 4),
  ],
});

readingSpec('W10-11', {
  summary: 'Keep a prediction log: log a prediction, the evidence behind it, then honestly mark what the text did next.',
  instructions: `${READING_GUIDE} A prediction is a bet placed before you turn the page, so write it before reading on and never edit it afterwards. Being wrong is data, not failure.`,
  prompts: [
    'Before the turning point, write your prediction: what you think happens next, and the evidence you are betting on.',
    'Read on. Mark the prediction: right, wrong, or half-right. Quote the text that settles it.',
    'Find the detail you overlooked that should have changed your bet. Where was it hiding?',
    'Make one final prediction for the ending and the evidence behind it. You will check it when you finish.',
  ],
  sections: [
    F('Prediction log', ['Your prediction', 'Evidence for it', 'Right / wrong / half'], 3),
    F('Final prediction', ['Prediction', 'Evidence'], 1),
  ],
});

readingSpec('W10-12', {
  summary: 'Separate what the text actually says (evidence) from what you infer from it, and check your inferences against the words.',
  instructions: `${READING_GUIDE} Evidence is what is on the page; inference is the reasonable leap you make from it. Keep them in separate columns so you can audit your own leaps.`,
  prompts: [
    'Pick a passage that matters. Copy one short line of evidence exactly, with its page or chapter.',
    'Write the inference you draw from that line. What makes the leap reasonable?',
    'Find one inference of yours the next pages prove wrong. What evidence should you have trusted?',
    'Write one inference you are confident about and the two evidence lines that hold it up.',
  ],
  sections: [
    F('Evidence and inference', ['Evidence (exact words)', 'Inference', 'Page / chapter'], 3),
  ],
});

readingSpec('W10-13', {
  summary: 'Notice whose eyes the story is told through: what the narrator can and cannot know shapes everything you believe.',
  instructions: `${READING_GUIDE} Ask of every scene: who is telling, and what are they in no position to know? A narrator's blind spot is often the story's engine.`,
  prompts: [
    'Who narrates your text — named character, unnamed teller, or shifting viewpoint? How do you know?',
    'Find one thing the narrator claims to know that they could not have witnessed. How does the text handle it?',
    'Find one moment where the narrator\'s judgement colours the facts. Quote it and name the colour.',
    'What can this narrator never tell you directly? Name one hidden thing and where the text leaks it.',
  ],
  sections: [
    F('Narrator check', ['Question', 'Evidence'], 4),
  ],
});

readingSpec('W10-14', {
  summary: 'Build a theme claim from details: state what the text suggests about life, then stack the evidence that earns it.',
  instructions: `${READING_GUIDE} A theme is not a moral sticker; it is a claim the details must pay for. If your evidence column cannot fill three rows, narrow the claim.`,
  prompts: [
    'Draft your theme claim in one sentence: "This text suggests that..."',
    'Stack three details from different parts of the text that support the claim (page or chapter for each).',
    'Add the strongest detail against your claim, or the moment it wobbles hardest. How do you answer it?',
    'Restate the claim, sharpened by the counter-detail. What changed in your sentence?',
  ],
  sections: [
    F('Theme and evidence', ['Detail', 'Supports which part?', 'Page / chapter'], 4),
  ],
});

readingSpec('W10-15', {
  summary: 'Test a nonfiction writer\'s claim against their evidence: is the evidence strong, recent, and actually about the claim?',
  instructions: `${READING_GUIDE} Nonfiction argues. Find the writer's main claim, then grade each piece of evidence: on-topic, trustworthy, and strong enough for the size of the claim.`,
  prompts: [
    'State the writer\'s main claim in one sentence, with the page or chapter where it appears.',
    'List the two strongest pieces of evidence offered. For each: what does it prove, and what does it leave unproven?',
    'Find one gap: a claim the evidence does not reach. What evidence would close it?',
    'Verdict: proven, partly proven, or asserted? Defend it with the single strongest line from the text.',
  ],
  sections: [
    F('Claim check', ['Item', 'Notes', 'Page / chapter'], 4),
  ],
});

readingSpec('W10-16', {
  summary: 'Check who is speaking in a text: trace quotations to their sources and ask whether the attribution earns trust.',
  instructions: `${READING_GUIDE} Attributions ("according to...") are where bias hides. Trace each quoted voice to its source and ask what that source gains or risks.`,
  prompts: [
    'Pick one important claim in your text. Who is quoted or cited as its source?',
    'What does the source gain or risk from saying this? How does that affect your trust?',
    'Is there a second, independent source for the same claim in the text? Quote both attributions.',
    'Rewrite the claim with honest attribution: who says it, and how certain do they sound?',
  ],
  sections: [
    F('Source trace', ['Claim', 'Source and their stake', 'Trust judgement'], 3),
  ],
});

readingSpec('W10-17', {
  summary: 'Compare a headline\'s promise with the article underneath: does the text deliver, soften, or oversell the headline?',
  instructions: `${READING_GUIDE} Headlines are advertisements for articles, and advertisements exaggerate professionally. Hold the headline in one hand and the evidence in the other.`,
  prompts: [
    'Copy one headline and underline the words that make the strongest promise.',
    'Find the sentence in the text that comes closest to keeping that promise. Quote it (page or chapter).',
    'Find one place where the text is more careful or narrower than the headline. Quote that too.',
    'Verdict in one sentence: fair summary, softened, or oversold — with your best evidence.',
  ],
  sections: [
    F('Headline vs text', ['Headline promise', 'Text evidence'], 3),
  ],
});

readingSpec('W10-18', {
  summary: 'Live inside a poem\'s central image: unpack what it shows, what it hides, and what it does to you as a reader.',
  instructions: `${READING_GUIDE} Poems argue through pictures. Stay with the central image long enough to unpack it before deciding what the poem means.`,
  prompts: [
    'Copy the poem\'s central image (a short phrase) and note where it appears.',
    'Unpack it: what do you literally see? What sounds, textures or movements come with it?',
    'What might the image stand for beyond itself? Give the line that pushes you toward that reading.',
    'Write your honest response in two sentences: what the image does to you, and why the poet repeats or breaks it.',
  ],
  sections: [
    F('Image unpacking', ['Layer', 'Your notes'], 4),
  ],
});

readingSpec('W10-19', {
  summary: 'Read dialogue as character evidence: how a character speaks — and refuses to speak — tells you who they are.',
  instructions: `${READING_GUIDE} Dialogue is behaviour you can quote. Listen for word choice, interruptions and silences, not just information.`,
  prompts: [
    'Choose one exchange of dialogue. Copy the two lines that reveal the most about each speaker (page or chapter).',
    'For each speaker: what does their word choice show about power, honesty or fear?',
    'Find one silence, interruption or subject-change. What work does it do that a statement could not?',
    'Write one character trait per speaker that only the dialogue proves. Defend each with its line.',
  ],
  sections: [
    F('Dialogue evidence', ['Speaker', 'Telling line', 'What it proves'], 3),
  ],
});

readingSpec('W10-20', {
  summary: 'Trace a cause-and-effect chain across a text: each link caused the next, until the ending was almost inevitable.',
  instructions: `${READING_GUIDE} Chains must link, not merely follow: "and then" is not "because". Test every arrow by asking whether removing the earlier event breaks the later one.`,
  prompts: [
    'Start your chain with the earliest cause you can defend. Page or chapter?',
    'Add the next link: the effect that becomes a cause. Test it — if link one vanished, would link two survive?',
    'Add a third link, then mark the weakest arrow in your chain and say how the text could strengthen it.',
    'End the chain at a consequence near the text\'s end. Which single link matters most, and why?',
  ],
  sections: [
    F('Cause and effect chain', ['Link', 'Event', 'Because of (previous link)'], 4),
  ],
});

// ---------------------------------------------------------------------- writer
const EXPECTED_COUNTS = { W02: 18, W06: 18, W07: 18, W10: 15 };
const FIRST_NEW_SLOT = { W02: 3, W06: 3, W07: 3, W10: 6 };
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
const seenClueTexts = new Set();
for (const record of slots) {
  if (seenSlugs.has(record.slug)) throw new Error(`duplicate slug ${record.slug}`);
  seenSlugs.add(record.slug);
  if (seenSummaries.has(record.summary)) throw new Error(`duplicate summary on ${record.slotId}`);
  seenSummaries.add(record.summary);
  if (new Set(record.prompts).size !== record.prompts.length) throw new Error(`${record.slotId}: duplicate prompts within sheet`);
  if (record.activity?.type === 'crossword') {
    for (const clue of record.activity.clues) {
      if (seenClueTexts.has(clue.text)) throw new Error(`${record.slotId}: duplicate clue text "${clue.text}"`);
      seenClueTexts.add(clue.text);
    }
  }
}

slots.sort((a, b) => (a.slotId < b.slotId ? -1 : a.slotId > b.slotId ? 1 : 0));
const outputPath = new URL('../src/content/prompt8-words-language-batch.json', import.meta.url);
const output = `${JSON.stringify({ generatedBy: 'scripts/generate-w02-w06-w07-w10-batches.mjs', sheets: slots }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(outputPath, 'utf8');
  } catch {
    current = '';
  }
  if (current !== output) {
    console.error('prompt8-words-language-batch.json is out of date — re-run: node scripts/generate-w02-w06-w07-w10-batches.mjs');
    process.exit(1);
  }
  console.log(`--check OK: ${slots.length} sheets match the generator`);
} else {
  writeFileSync(outputPath, output);
  console.log(`wrote ${slots.length} sheets to src/content/prompt8-words-language-batch.json`);
}

