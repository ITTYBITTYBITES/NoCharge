import { getSectionEntries } from './catalogCache';
import { HOLIDAY_COLLECTION_PATH, HOLIDAY_COLLECTION_SLUGS } from './holidayCollection';
import type { PublishedCatalogEntry, PublishedPrintableItem } from './schemas';

/**
 * Curated kits are slug lists over sheets and guides that already exist, in the
 * same spirit as the winter collection: nothing here mints a printable, asset or
 * guide. `getPrintableKitIssues()` reports every slug that no longer resolves, and
 * the content registry test fails on any issue, so a renamed or unpublished sheet
 * cannot silently shrink a kit.
 */
export interface PrintableKitDefinition {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** Companion guide slug (published guides section). */
  readonly guideSlug: string;
  readonly sheetSlugs: readonly string[];
  /** Optional full-collection page that lists every sheet in the kit. */
  readonly collectionPath?: string;
}

export const PRINTABLE_KIT_DEFINITIONS: readonly PrintableKitDefinition[] = [
  {
    id: 'game-night',
    title: 'Game Night',
    summary: 'Scorecards, brackets, a round-robin schedule and a match record for a table of players. Follow the companion guide to print, set up, play and score.',
    guideSlug: 'game-night-kit',
    sheetSlugs: [
      'game-night-scorecard',
      'tournament-brackets-four-player-single-elimination',
      'tournament-brackets-eight-player-single-elimination',
      'round-robin-schedules-four-participant-single-round-robin',
      'best-of-five-match-sheet',
      'game-night-tie-break-record',
    ],
  },
  {
    id: 'winter',
    title: 'Winter & holiday',
    summary: 'Mazes, mini sudoku, writing prompts, journal pages and one scorecard for slow December evenings. The companion guide explains how to choose and print them.',
    guideSlug: 'winter-holiday-printable-activities',
    sheetSlugs: HOLIDAY_COLLECTION_SLUGS,
    collectionPath: HOLIDAY_COLLECTION_PATH,
  },
  {
    id: 'nonogram-starter',
    title: 'Nonogram Starter Kit',
    summary: 'Six 5×5 picture-logic sheets, from a full-frame starter to a cross-check puzzle that needs one checked guess. The companion guide explains how to read clues and check a guess.',
    guideSlug: 'how-to-solve-nonograms-on-paper',
    sheetSlugs: [
      'flower-garden-nonogram',
      'nonograms-5x5-full-line-starter',
      'nonograms-5x5-overlap-starter',
      'nonograms-5x5-separated-runs',
      'nonograms-5x5-edge-led-deductions',
      'nonograms-5x5-cross-checking-practice',
    ],
  },
  {
    id: 'word-search-kit',
    title: 'Word Search Classroom & Travel Kit',
    summary: 'Six word searches on everyday themes: two 10×10 forward-only starters, three 12×12 grids that read across or down, and the 12×12 space search with all eight directions. The companion guide explains how to choose a grid.',
    guideSlug: 'word-search-classroom-and-travel-guide',
    sheetSlugs: [
      'space-word-search',
      'word-searches-garden-tool-vocabulary',
      'word-searches-woodland-animal-names',
      'word-searches-library-vocabulary',
      'word-searches-everyday-transport-words',
      'word-searches-camping-equipment-words',
    ],
  },
  {
    id: 'dots-and-boxes',
    title: 'Dots & Boxes Kit',
    summary: 'Print-ready Dots & Boxes boards from a 3×3 travel game to a shaped board with a practice position. Score tables, classic, chain-bonus and team rules are included. The companion guide explains sizes, scoring and house rules.',
    guideSlug: 'dots-and-boxes-paper-game-guide',
    sheetSlugs: [
      'dots-and-boxes-pass-and-play',
      'dots-and-boxes-3x3-box-first-game',
      'dots-and-boxes-4x4-box-short-game',
      'dots-and-boxes-5x5-box-standard-game',
      'dots-and-boxes-two-player-match-of-three-board',
      'dots-and-boxes-chain-recognition-practice-position',
      'dots-and-boxes-safe-move-comparison-position',
      'dots-and-boxes-partner-explain-your-move-board',
    ],
  },
  {
    id: 'tic-tac-toe-alignment',
    title: 'Tic-Tac-Toe & Alignment Kit',
    summary: 'Multi-game tic-tac-toe match sheets with win margins, solved position puzzles, 4×4 and misère alignment boards, a nine-board Ultimate layout, and a blitz challenge. The companion guide explains tallies, positions and variants.',
    guideSlug: 'tic-tac-toe-alignment-games-guide',
    sheetSlugs: [
      'tic-tac-toe-classic-three-game-match-sheet',
      'tic-tac-toe-classic-five-game-match-sheet',
      'tic-tac-toe-find-an-immediate-win',
      'tic-tac-toe-block-an-immediate-loss',
      'tic-tac-toe-recognize-a-fork',
      'tic-tac-toe-4x4-connect-three-board',
      'tic-tac-toe-4x4-connect-four-board',
      'tic-tac-toe-misere-alignment-board-with-explicit-rules',
      'ultimate-tic-tac-toe-board',
      'tic-tac-toe-cooperative-draw-challenge',
    ],
  },
  {
    id: 'sketchbook-warm-up',
    title: 'Sketchbook Warm-Up Kit',
    summary: 'Six short drawing sheets for a daily warm-up: three-angle observation, shape building, silhouettes, pencil values, texture and movement. The companion guide explains sheet choice, a ten-minute session and a review checklist.',
    guideSlug: 'sketchbook-warm-up-kit-guide',
    sheetSlugs: [
      'drawing-prompts-observe-one-object-from-three-angles',
      'drawing-prompts-draw-an-object-using-basic-shapes',
      'drawing-prompts-compare-two-object-silhouettes',
      'drawing-prompts-explore-four-pencil-values',
      'drawing-prompts-draw-texture-without-outlining-every-detail',
      'drawing-prompts-show-movement-in-three-sketches',
    ],
  },
  {
    id: 'fleet-night',
    title: 'Fleet Night Kit',
    summary: 'Fleet-grid sheets from a 5x5 first game to a two-player mirrored pack, a no-touching variant and a hidden-obstacle board. The companion guide explains board sizes, fair fleets, shot tracking and teaching a new player.',
    guideSlug: 'fleet-grid-games-guide',
    sheetSlugs: [
      'fleet-grid-battleship',
      'fleet-games-5x5-first-fleet-game',
      'fleet-games-8x8-standard-coordinate-game',
      'fleet-games-no-touching-fleet-variant',
      'fleet-games-two-player-mirrored-board-pack',
      'fleet-games-hidden-obstacle-fleet-variant',
    ],
  },
  {
    id: 'sudoku-and-binary',
    title: 'Sudoku & Binary Kit',
    summary: 'Sudoku from a 4x4 region map to a classic 9x9, and binary puzzles from 4x4 to 10x10 with the three rules printed on each sheet. The companion guide explains grid sizes, regions and checking.',
    guideSlug: 'sudoku-and-binary-kit-guide',
    sheetSlugs: [
      'sudoku-4x4-mixed-region-practice',
      'sudoku-6x6-two-by-three-introduction',
      'sudoku-6x6-hidden-singles',
      'sudoku-9x9-classic-easy-to-hard',
      'binary-puzzles-4x4-equal-count-introduction',
      'binary-puzzles-6x6-paired-symbols',
      'binary-puzzles-8x8-balanced-clue-spread',
      'binary-puzzles-10x10-longer-line-reasoning',
    ],
  },
  {
    id: 'kakuro-and-futoshiki',
    title: 'Kakuro & Futoshiki Kit',
    summary: 'Cross-sum kakuro grids from 3x3 to 8x8 and futoshiki Latin squares from 4x4 to 6x6 with exact inequality signs. The companion guide explains how to read sums and signs and how to check a finished grid.',
    guideSlug: 'kakuro-and-futoshiki-kit-guide',
    sheetSlugs: [
      'kakuro-two-cell-sums-introduction',
      'kakuro-three-cell-sums-introduction',
      'kakuro-5x5-crossing-starter',
      'kakuro-7x7-mixed-combinations',
      'kakuro-8x8-long-run-introduction',
      'futoshiki-4x4-inequality-orientation',
      'futoshiki-5x5-first-latin-square',
      'futoshiki-6x6-row-exclusions',
    ],
  },
  {
    id: 'bridges-and-loops',
    title: 'Bridges & Loops Kit',
    summary: 'Numbered-island bridges from a double-bridge starter to a twelve-island network, and single-loop puzzles from adjacent threes to an 8x8 extended ring. The companion guide explains forced bridges, crossings, and loop clues.',
    guideSlug: 'bridges-and-loops-paper-guide',
    sheetSlugs: [
      'bridges-puzzles-double-bridge-starter',
      'bridges-puzzles-six-island-connected-network',
      'bridges-puzzles-ten-island-no-crossing-focus',
      'bridges-puzzles-twelve-island-mixed-bridges',
      'loop-puzzles-4x4-adjacent-threes',
      'loop-puzzles-5x5-alternating-clues',
      'loop-puzzles-6x6-mixed-deductions',
      'loop-puzzles-8x8-extended-loop',
    ],
  },
  {
    id: 'number-path',
    title: 'Number Path Kit',
    summary: 'Consecutive-number paths from a 3x3 starter to an 8x8 extended path: side-adjacent Numbrix-style sheets, diagonal Hidato-style sheets, blocked-cell routes and a sparse-givens challenge. The companion guide explains anchors, step rules and dead ends.',
    guideSlug: 'number-path-paper-guide',
    sheetSlugs: [
      'number-paths-3x3-consecutive-path-starter',
      'number-paths-4x4-edge-to-center-path',
      'number-paths-5x5-perimeter-led-path',
      'number-paths-5x5-few-givens',
      'number-paths-6x6-ascending-path',
      'number-paths-6x6-blocked-corners',
      'number-paths-7x7-waypoint-chain',
      'number-paths-8x8-extended-number-path',
    ],
  },
  {
    id: 'tournament-night',
    title: 'Tournament Night Kit',
    summary: 'Seeded, bye, double-elimination and consolation brackets, two round-robin schedules, a tie-break record and a cumulative points ledger. The companion guide explains byes, seeding, courts and fair tie-breaks.',
    guideSlug: 'tournament-night-printable-kit-guide',
    sheetSlugs: [
      'tournament-brackets-eight-player-seeded-bracket',
      'tournament-brackets-five-player-bye-bracket',
      'tournament-brackets-eight-player-double-elimination',
      'tournament-brackets-four-team-consolation-bracket',
      'round-robin-schedules-six-participant-single-round-robin',
      'round-robin-schedules-eight-participant-single-round-robin',
      'round-robin-schedules-head-to-head-tie-break-record',
      'scorecards-two-player-cumulative-points-ledger',
    ],
  },
  {
    id: 'cooperative-dice-night',
    title: 'Cooperative Dice Night Kit',
    summary: 'Shared map-repair, allocation, story and describe-and-draw challenges beside push-or-stop and roll-and-mark dice games, a balanced score-table worksheet and a playtest sheet. The companion guide explains shared goals, roles and fair dice pricing.',
    guideSlug: 'cooperative-dice-game-night-guide',
    sheetSlugs: [
      'cooperative-paper-games-shared-map-repair-challenge',
      'cooperative-paper-games-shared-resource-allocation-puzzle',
      'cooperative-paper-games-pass-the-story-goal-game',
      'cooperative-paper-games-describe-and-draw-route-game',
      'cooperative-paper-games-cooperative-game-reflection-sheet',
      'dice-games-push-or-stop-points-game',
      'dice-games-roll-and-mark-a-coordinate',
      'dice-games-create-a-balanced-dice-score-table',
      'game-design-templates-playtest-observation-sheet',
    ],
  },
  {
    id: 'word-ladder-night',
    title: 'Word Ladder Night',
    summary: 'Three-letter starters to five-letter four-step climbs, clue-supported chains, a compare-two-routes sheet, an invalid-ladder repair and a build-your-own ladder. The companion guide explains changed positions, hint pricing and the scramble letter check.',
    guideSlug: 'word-ladder-night-kit-guide',
    sheetSlugs: [
      'word-ladders-three-letter-two-step-chain',
      'word-ladders-four-letter-missing-middle-chain',
      'word-ladders-five-letter-two-step-chain',
      'word-ladders-five-letter-three-step-chain',
      'word-ladders-five-letter-four-step-chain',
      'word-ladders-five-letter-clue-supported-chain',
      'word-ladders-compare-two-valid-ladders',
      'word-ladders-build-and-verify-a-word-ladder',
    ],
  },
  {
    id: 'cryptogram-night',
    title: 'Cryptogram Night',
    summary: 'Caesar shifts from one place to a wraparound exercise, a reverse-alphabet introduction, number-to-letter codes and symbol substitution with full and partial keys. The companion guide explains shifts, mirrors, number strips and deduction, then closes with conversation games.',
    guideSlug: 'cryptogram-night-kit-guide',
    sheetSlugs: [
      'caesar-cipher-cryptogram',
      'cryptograms-caesar-shift-one-introduction',
      'cryptograms-caesar-shift-two-practice',
      'cryptograms-caesar-wraparound-letters',
      'cryptograms-reverse-alphabet-introduction',
      'cryptograms-number-to-letter-code-introduction',
      'cryptograms-symbol-substitution-with-full-key',
      'cryptograms-symbol-substitution-with-partial-key',
    ],
  },
  {
    id: 'crossword-night',
    title: 'Crossword Night',
    summary: 'Twenty mini crosswords in themed sets — everyday objects and the garden to open, weather, kitchen, transport and habitats in the middle rounds, and a compound-word finale. The companion guide explains numbering, crossing-letter checks and how to run a pairs-solving evening.',
    guideSlug: 'crossword-night-kit-guide',
    sheetSlugs: [
      'crosswords-everyday-objects-mini',
      'crosswords-garden-mini',
      'crosswords-weather-mini',
      'crosswords-kitchen-mini',
      'crosswords-transport-mini',
      'crosswords-animal-habitats-mini',
      'crosswords-bookish-words-mini',
      'crosswords-compound-word-crossword',
    ],
  },
  {
    id: 'word-workshop-night',
    title: 'Word Workshop Night',
    summary: 'Sort words and argue the exceptions, map one word\'s many meanings, stretch two opening scenes into stories, then close with reading-response organizers for a text of your own choosing. The companion guide covers synonym scales, context clues and evidence habits.',
    guideSlug: 'word-workshop-night-kit-guide',
    sheetSlugs: [
      'vocabulary-builders-synonym-strength-scale',
      'vocabulary-builders-antonym-pairs-in-context',
      'vocabulary-builders-category-and-exception-sort',
      'vocabulary-builders-multiple-meaning-word-map',
      'creative-writing-a-small-kindness-changes-a-day',
      'creative-writing-open-a-story-with-an-action',
      'reading-response-character-choice-and-consequence',
      'reading-response-compare-two-texts',
    ],
  },
];

/** The kits directory is a screen-only subpage; the hub links to it with a live count. */
export const PRINTABLE_KITS_PATH = '/printables/kits/';

export interface PrintableKit extends PrintableKitDefinition {
  readonly sheets: readonly PublishedPrintableItem[];
  readonly guide: PublishedCatalogEntry | undefined;
}

function printableEntries(): readonly PublishedPrintableItem[] {
  return getSectionEntries('printables').filter((entry): entry is PublishedPrintableItem => entry.kind === 'printable');
}

/** Sheet lookup works with printables alone, so sheet cards on any printable route can read it. */
export function getPrintableKitNamesForSlug(slug: string): readonly string[] {
  return PRINTABLE_KIT_DEFINITIONS
    .filter(kit => kit.sheetSlugs.includes(slug))
    .map(kit => kit.title);
}

/** Hub-only resolver: it also reads the guides section, which the hub route warms. */
export function getPrintableKits(): readonly PrintableKit[] {
  const sheetBySlug = new Map(printableEntries().map(entry => [entry.slug, entry]));
  const guideBySlug = new Map(getSectionEntries('guides').map(entry => [entry.slug, entry]));
  return PRINTABLE_KIT_DEFINITIONS.map(kit => ({
    ...kit,
    sheets: kit.sheetSlugs.map(slug => sheetBySlug.get(slug)).filter((entry): entry is PublishedPrintableItem => Boolean(entry)),
    guide: guideBySlug.get(kit.guideSlug),
  }));
}

/** Returns human-readable problems; an empty array means every kit resolves. */
export function getPrintableKitIssues(): string[] {
  const issues: string[] = [];
  const sheets = new Set(printableEntries().map(entry => entry.slug));
  const guides = new Set(getSectionEntries('guides').map(entry => entry.slug));
  const kitIds = new Set<string>();
  for (const kit of PRINTABLE_KIT_DEFINITIONS) {
    if (kitIds.has(kit.id)) issues.push(`kit id ${kit.id} is duplicated`);
    kitIds.add(kit.id);
    if (new Set(kit.sheetSlugs).size !== kit.sheetSlugs.length) issues.push(`kit ${kit.id} repeats a sheet slug`);
    if (!kit.sheetSlugs.length) issues.push(`kit ${kit.id} has no sheets`);
    for (const slug of kit.sheetSlugs) if (!sheets.has(slug)) issues.push(`kit ${kit.id} sheet ${slug} is not a published printable`);
    if (!guides.has(kit.guideSlug)) issues.push(`kit ${kit.id} guide ${kit.guideSlug} is not a published guide`);
  }
  return issues;
}
