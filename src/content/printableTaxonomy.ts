/** Production taxonomy foundation. Does not publish routes or inflate live catalog counts.
 * Keep in sync with docs/printables/production-plan.json; validated by test:printables-plan.
 * Existing entry.category remains the legacy collection, not a leaf name.
 */
export interface PrintableLeafDefinition {
  readonly id: string;
  readonly collection: string;
  readonly slug: string;
  readonly name: string;
  readonly audiences: readonly string[];
  readonly teacherFocused: boolean;
}

export const plannedPrintableLeaves: readonly PrintableLeafDefinition[] = [
  {
    "id": "P01",
    "collection": "puzzles-logic",
    "slug": "sudoku",
    "name": "Sudoku",
    "audiences": [
      "puzzle-solvers",
      "families",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "P02",
    "collection": "puzzles-logic",
    "slug": "nonograms",
    "name": "Nonograms",
    "audiences": [
      "puzzle-solvers",
      "families",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "P03",
    "collection": "puzzles-logic",
    "slug": "mazes",
    "name": "Mazes",
    "audiences": [
      "families",
      "puzzle-solvers",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "P04",
    "collection": "puzzles-logic",
    "slug": "logic-grids",
    "name": "Logic Grid Puzzles",
    "audiences": [
      "puzzle-solvers",
      "adult-learners",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "P05",
    "collection": "puzzles-logic",
    "slug": "kakuro",
    "name": "Kakuro",
    "audiences": [
      "puzzle-solvers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "P06",
    "collection": "puzzles-logic",
    "slug": "futoshiki",
    "name": "Futoshiki",
    "audiences": [
      "puzzle-solvers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "P07",
    "collection": "puzzles-logic",
    "slug": "binary-puzzles",
    "name": "Binary Logic Puzzles",
    "audiences": [
      "puzzle-solvers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "P08",
    "collection": "puzzles-logic",
    "slug": "bridges-puzzles",
    "name": "Bridges Puzzles",
    "audiences": [
      "puzzle-solvers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "P09",
    "collection": "puzzles-logic",
    "slug": "loop-puzzles",
    "name": "Loop Puzzles",
    "audiences": [
      "puzzle-solvers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "P10",
    "collection": "puzzles-logic",
    "slug": "number-paths",
    "name": "Number Path Puzzles",
    "audiences": [
      "puzzle-solvers",
      "families"
    ],
    "teacherFocused": false
  },
  {
    "id": "W01",
    "collection": "words-language",
    "slug": "word-searches",
    "name": "Word Searches",
    "audiences": [
      "families",
      "teachers",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "W02",
    "collection": "words-language",
    "slug": "crosswords",
    "name": "Crosswords",
    "audiences": [
      "puzzle-solvers",
      "families",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "W03",
    "collection": "words-language",
    "slug": "word-ladders",
    "name": "Word Ladders",
    "audiences": [
      "puzzle-solvers",
      "families",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "W04",
    "collection": "words-language",
    "slug": "anagrams",
    "name": "Anagrams & Word Scrambles",
    "audiences": [
      "puzzle-solvers",
      "families"
    ],
    "teacherFocused": false
  },
  {
    "id": "W05",
    "collection": "words-language",
    "slug": "cryptograms",
    "name": "Cryptograms & Ciphers",
    "audiences": [
      "puzzle-solvers",
      "families",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "W06",
    "collection": "words-language",
    "slug": "vocabulary-builders",
    "name": "Vocabulary Builders",
    "audiences": [
      "adult-learners",
      "families",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "W07",
    "collection": "words-language",
    "slug": "creative-writing",
    "name": "Creative Writing Prompts",
    "audiences": [
      "families",
      "adult-learners",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "W08",
    "collection": "words-language",
    "slug": "poetry",
    "name": "Poetry Writing & Noticing",
    "audiences": [
      "families",
      "adult-learners",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "W09",
    "collection": "words-language",
    "slug": "language-games",
    "name": "Language & Conversation Games",
    "audiences": [
      "families",
      "adult-learners",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "W10",
    "collection": "words-language",
    "slug": "reading-response",
    "name": "Reading Response Organizers",
    "audiences": [
      "families",
      "adult-learners",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "E01",
    "collection": "learning-practice",
    "slug": "number-sense",
    "name": "Number Sense & Place Value",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E02",
    "collection": "learning-practice",
    "slug": "arithmetic-practice",
    "name": "Arithmetic Practice",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E03",
    "collection": "learning-practice",
    "slug": "fractions-decimals",
    "name": "Fractions & Decimals",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E04",
    "collection": "learning-practice",
    "slug": "geometry-measurement",
    "name": "Geometry & Measurement",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E05",
    "collection": "learning-practice",
    "slug": "time-money-data",
    "name": "Time Money & Data",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E06",
    "collection": "learning-practice",
    "slug": "phonics-spelling",
    "name": "Phonics & Spelling Practice",
    "audiences": [
      "teachers",
      "homeschoolers",
      "families"
    ],
    "teacherFocused": true
  },
  {
    "id": "E07",
    "collection": "learning-practice",
    "slug": "reading-comprehension",
    "name": "Reading Comprehension Passages",
    "audiences": [
      "teachers",
      "homeschoolers",
      "families"
    ],
    "teacherFocused": true
  },
  {
    "id": "E08",
    "collection": "learning-practice",
    "slug": "grammar-sentence-writing",
    "name": "Grammar & Sentence Writing",
    "audiences": [
      "teachers",
      "homeschoolers",
      "adult-learners"
    ],
    "teacherFocused": true
  },
  {
    "id": "E09",
    "collection": "learning-practice",
    "slug": "science-observation",
    "name": "Science Observation & Inquiry",
    "audiences": [
      "teachers",
      "homeschoolers",
      "families"
    ],
    "teacherFocused": true
  },
  {
    "id": "E10",
    "collection": "learning-practice",
    "slug": "classroom-organizers",
    "name": "Teacher & Classroom Organizers",
    "audiences": [
      "teachers",
      "homeschoolers",
      "libraries"
    ],
    "teacherFocused": true
  },
  {
    "id": "O01",
    "collection": "planning-logs",
    "slug": "daily-planners",
    "name": "Daily Planners",
    "audiences": [
      "adult-learners",
      "families",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "O02",
    "collection": "planning-logs",
    "slug": "weekly-planners",
    "name": "Weekly Planners",
    "audiences": [
      "families",
      "adult-learners",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "O03",
    "collection": "planning-logs",
    "slug": "monthly-planners",
    "name": "Monthly Planners & Calendars",
    "audiences": [
      "families",
      "adult-learners",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "O04",
    "collection": "planning-logs",
    "slug": "project-planners",
    "name": "Project Planners",
    "audiences": [
      "adult-learners",
      "students",
      "makers"
    ],
    "teacherFocused": false
  },
  {
    "id": "O05",
    "collection": "planning-logs",
    "slug": "reading-logs",
    "name": "Reading Logs & Book Trackers",
    "audiences": [
      "families",
      "adult-learners",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "O06",
    "collection": "planning-logs",
    "slug": "study-planners",
    "name": "Study & Assignment Planners",
    "audiences": [
      "students",
      "adult-learners",
      "homeschoolers"
    ],
    "teacherFocused": false
  },
  {
    "id": "O07",
    "collection": "planning-logs",
    "slug": "practice-logs",
    "name": "Practice & Skill Logs",
    "audiences": [
      "adult-learners",
      "students",
      "families"
    ],
    "teacherFocused": false
  },
  {
    "id": "O08",
    "collection": "planning-logs",
    "slug": "household-checklists",
    "name": "Household Checklists",
    "audiences": [
      "families",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "O09",
    "collection": "planning-logs",
    "slug": "event-planners",
    "name": "Event & Gathering Planners",
    "audiences": [
      "families",
      "libraries",
      "group-hosts"
    ],
    "teacherFocused": false
  },
  {
    "id": "O10",
    "collection": "planning-logs",
    "slug": "reflection-journals",
    "name": "Reflection Journals",
    "audiences": [
      "adult-learners",
      "students",
      "families"
    ],
    "teacherFocused": false
  },
  {
    "id": "A01",
    "collection": "art-design",
    "slug": "graph-paper",
    "name": "Graph & Coordinate Paper",
    "audiences": [
      "makers",
      "students",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "A02",
    "collection": "art-design",
    "slug": "dot-grid-paper",
    "name": "Dot Grid Paper",
    "audiences": [
      "makers",
      "adult-learners",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "A03",
    "collection": "art-design",
    "slug": "lined-paper",
    "name": "Lined & Note Paper",
    "audiences": [
      "students",
      "adult-learners",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "A04",
    "collection": "art-design",
    "slug": "handwriting-practice",
    "name": "Handwriting Practice Paper",
    "audiences": [
      "families",
      "adult-learners",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "A05",
    "collection": "art-design",
    "slug": "symmetry-pattern-design",
    "name": "Symmetry & Pattern Design",
    "audiences": [
      "families",
      "makers",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "A06",
    "collection": "art-design",
    "slug": "drawing-prompts",
    "name": "Drawing & Observation Prompts",
    "audiences": [
      "families",
      "makers",
      "adult-learners"
    ],
    "teacherFocused": false
  },
  {
    "id": "A07",
    "collection": "art-design",
    "slug": "storyboard-templates",
    "name": "Storyboard Templates",
    "audiences": [
      "makers",
      "students",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "A08",
    "collection": "art-design",
    "slug": "comic-templates",
    "name": "Comic Strip Templates",
    "audiences": [
      "families",
      "makers",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "A09",
    "collection": "art-design",
    "slug": "map-design",
    "name": "Map Design & Spatial Planning",
    "audiences": [
      "makers",
      "families",
      "students"
    ],
    "teacherFocused": false
  },
  {
    "id": "A10",
    "collection": "art-design",
    "slug": "game-level-design",
    "name": "Game Level Design",
    "audiences": [
      "makers",
      "students",
      "families"
    ],
    "teacherFocused": false
  },
  {
    "id": "T01",
    "collection": "tabletop-game-night",
    "slug": "dots-and-boxes",
    "name": "Dots & Boxes",
    "audiences": [
      "families",
      "group-hosts",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "T02",
    "collection": "tabletop-game-night",
    "slug": "tic-tac-toe",
    "name": "Tic-Tac-Toe & Alignment Games",
    "audiences": [
      "families",
      "group-hosts"
    ],
    "teacherFocused": false
  },
  {
    "id": "T03",
    "collection": "tabletop-game-night",
    "slug": "fleet-games",
    "name": "Fleet Grid Games",
    "audiences": [
      "families",
      "group-hosts"
    ],
    "teacherFocused": false
  },
  {
    "id": "T04",
    "collection": "tabletop-game-night",
    "slug": "hangman-word-games",
    "name": "Hangman & Letter Guessing Games",
    "audiences": [
      "families",
      "group-hosts",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "T05",
    "collection": "tabletop-game-night",
    "slug": "scorecards",
    "name": "Scorecards & Match Records",
    "audiences": [
      "group-hosts",
      "families",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "T06",
    "collection": "tabletop-game-night",
    "slug": "tournament-brackets",
    "name": "Tournament Brackets",
    "audiences": [
      "group-hosts",
      "libraries",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "T07",
    "collection": "tabletop-game-night",
    "slug": "round-robin-schedules",
    "name": "Round Robin Schedules",
    "audiences": [
      "group-hosts",
      "libraries",
      "teachers"
    ],
    "teacherFocused": false
  },
  {
    "id": "T08",
    "collection": "tabletop-game-night",
    "slug": "dice-games",
    "name": "Dice & Roll-and-Write Games",
    "audiences": [
      "families",
      "group-hosts",
      "libraries"
    ],
    "teacherFocused": false
  },
  {
    "id": "T09",
    "collection": "tabletop-game-night",
    "slug": "cooperative-paper-games",
    "name": "Cooperative Paper Games",
    "audiences": [
      "families",
      "libraries",
      "group-hosts"
    ],
    "teacherFocused": false
  },
  {
    "id": "T10",
    "collection": "tabletop-game-night",
    "slug": "game-design-templates",
    "name": "Make Your Own Tabletop Games",
    "audiences": [
      "makers",
      "group-hosts",
      "students"
    ],
    "teacherFocused": false
  }
];

const legacyLeafAssignments: Readonly<Record<string, string>> = {
  "acorn-4x4-sudoku": "P01",
  "birch-4x4-sudoku": "P01",
  "cedar-4x4-sudoku": "P01",
  "dahlia-4x4-sudoku": "P01",
  "elm-4x4-sudoku": "P01",
  "fern-4x4-sudoku": "P01",
  "grove-4x4-sudoku": "P01",
  "hazel-4x4-sudoku": "P01",
  "garden-path-cipher": "W05",
  "library-shelf-cipher": "W05",
  "rainy-window-cipher": "W05",
  "night-sky-cipher": "W05",
  "river-walk-cipher": "W05",
  "workshop-cipher": "W05",
  "mountain-trail-cipher": "W05",
  "friendly-table-cipher": "W05",
  "doubles-and-near-doubles": "E02",
  "make-one-hundred": "E02",
  "subtract-across-ten": "E02",
  "equal-groups-of-four": "E02",
  "sixes-and-sevens": "E02",
  "sharing-into-equal-groups": "E02",
  "missing-addends": "E02",
  "multiplication-inverse-check": "E02",
  "character-reading-notes": "W10",
  "reading-setting-map": "W10",
  "nonfiction-evidence-log": "W10",
  "weekly-library-plan": "O05",
  "paired-reading-conversation": "W10",
  "poetry-noticing-log": "W08",
  "reading-habit-reflection": "O05",
  "compare-two-texts": "W10",
  "one-room-puzzle-map": "A10",
  "mirror-tile-studio": "A05",
  "four-tone-landscape": "A06",
  "tiny-town-street-plan": "A09",
  "creature-sprite-workshop": "A10",
  "repeating-border-lab": "A05",
  "bridge-route-blueprint": "A10",
  "treasure-island-grid": "A09",
  "cooperative-goal-scorecard": "T05",
  "trick-taking-round-ledger": "T05",
  "word-game-score-ledger": "T05",
  "dice-race-round-tracker": "T05",
  "team-rotation-match-log": "T05",
  "best-of-five-match-sheet": "T05",
  "puzzle-relay-handoff-log": "T05",
  "game-night-tie-break-record": "T05",
  "moonlit-6x6-sudoku": "P01",
  "flower-garden-nonogram": "P02",
  "mini-4x4-sudoku": "P01",
  "garden-path-maze": "P03",
  "space-word-search": "W01",
  "caesar-cipher-cryptogram": "W05",
  "game-level-design-grid": "A10",
  "dots-and-boxes-pass-and-play": "T01",
  "fleet-grid-battleship": "T03",
  "ultimate-tic-tac-toe-board": "T02",
  "two-player-hangman": "T04",
  "game-night-scorecard": "T05",
  "multiplication-mosaic": "E02",
  "weekly-reading-log": "O05"
};

/** Provisional classification only; undefined deliberately includes the retained coloring page. */
export function getProposedPrintableLeaf(slug: string): PrintableLeafDefinition | undefined {
  const id = Object.prototype.hasOwnProperty.call(legacyLeafAssignments, slug) ? legacyLeafAssignments[slug] : undefined;
  return id ? plannedPrintableLeaves.find(leaf => leaf.id === id) : undefined;
}
