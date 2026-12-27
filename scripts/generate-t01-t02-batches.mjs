// Builds the authored T01 Dots & Boxes and T02 Tic-Tac-Toe & Alignment batches. Every answer is computed:
// Dots & Boxes exercises use the claimable-box and safe-move rules; tic-tac-toe positions are solved exactly
// with minimax, and every position has its category (win, block, fork, defend, draw, forced) verified.
// Run with --check to fail when the committed JSON is stale.
import { readFileSync, writeFileSync } from 'node:fs';
import { analyzeDots, boxName, dotsGeometry } from './lib/dots-boxes-geometry.mjs';
import { bestMoves, cellName, forkMoves, valueOf, winCells, winnerOf } from './lib/tic-tac-toe-solver.mjs';

const DOTS_OUT = new URL('../src/content/dots-boxes-batch.json', import.meta.url);
const TTT_OUT = new URL('../src/content/tic-tac-toe-batch.json', import.meta.url);
const CHECK = process.argv.includes('--check');

function mulberry32(seed) {
  return function next() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const rows = (count, text) => Array.from({ length: count }, () => text);

// ---------- Dots & Boxes (T01) ----------
const DOTS_SEED_ROOT = 20261225;

/** Random legal lines: never closes a box; optionally allows a third side (so a box can be claimable). */
function randomDrawn(geo, rng, target, allowThirdSide) {
  const drawn = new Set();
  for (let guard = 0; drawn.size < target && guard < 4000; guard++) {
    const id = Math.floor(rng() * geo.edges.length);
    if (drawn.has(id)) continue;
    const sidesBefore = geo.boxesOfEdge[id].map(b => geo.boxes[b].edgeIds.filter(x => drawn.has(x)).length);
    if (sidesBefore.some(n => n >= 3)) continue;
    if (!allowThirdSide && sidesBefore.some(n => n >= 2)) continue;
    drawn.add(id);
  }
  return drawn;
}

/** Keep adding random safe lines until none remain: the endgame shape where every line gives a box. */
function greedySafe(geo, rng, target = Infinity) {
  const drawn = new Set();
  for (;;) {
    const { safeMoves } = analyzeDots(geo, drawn);
    if (!safeMoves.length || drawn.size >= target) return drawn;
    drawn.add(pick(rng, safeMoves));
  }
}

const edgeJson = edge => ({ orientation: edge.orientation, row: edge.row, column: edge.column });

function buildDotsPosition(spec) {
  const geo = dotsGeometry(spec.mask);
  const rng = mulberry32(DOTS_SEED_ROOT + spec.seed);
  for (let attempt = 0; attempt < 20000; attempt++) {
    let drawn;
    if (spec.position === 'claim') drawn = randomDrawn(geo, rng, spec.drawn, true);
    else if (spec.position === 'candidates') drawn = randomDrawn(geo, rng, spec.drawn, false);
    else if (spec.position === 'endgame') drawn = greedySafe(geo, rng);
    else if (spec.position === 'partner') drawn = greedySafe(geo, rng, spec.drawn);
    else throw new Error(`unknown position ${spec.position}`);
    const analysis = analyzeDots(geo, drawn);
    if (spec.position === 'claim' && (analysis.claimable.length < 2 || analysis.claimable.length > 4 || analysis.safeMoves.length < 1)) continue;
    if (spec.position === 'candidates') {
      if (analysis.claimable.length || analysis.undrawn.length < 4) continue;
      const safe = analysis.undrawn.filter(analysis.safe), unsafe = analysis.undrawn.filter(id => !analysis.safe(id));
      if (safe.length < 2 || unsafe.length < 2) continue;
      const chosen = [...shuffle(rng, safe).slice(0, 2), ...shuffle(rng, unsafe).slice(0, 2)];
      const ordered = shuffle(rng, chosen);
      const candidates = ordered.map((id, i) => ({ label: 'ABCD'[i], edge: edgeJson(geo.edges[id]), id }));
      return finish(spec, geo, drawn, candidates);
    }
    if (spec.position === 'endgame') {
      if (analysis.safeMoves.length || analysis.claimable.length || drawn.size < 8 || analysis.undrawn.length > 34) continue;
      return finish(spec, geo, drawn, []);
    }
    if (spec.position === 'partner' && analysis.claimable.length) continue;
    return finish(spec, geo, drawn, []);
  }
  throw new Error(`no dots position found for ${spec.slot}`);
}

function finish(spec, geo, drawn, candidates) {
  const analysis = analyzeDots(geo, drawn);
  const drawnEdges = [...drawn].sort((a, b) => a - b).map(id => edgeJson(geo.edges[id]));
  const activity = {
    type: 'dots-and-boxes', tier: spec.tier, variant: spec.variant, heading: spec.heading, mask: spec.mask,
    drawn: drawnEdges, tracker: spec.tracker, rounds: spec.rounds,
  };
  if (candidates.length) activity.candidates = candidates.map(({ label, edge }) => ({ label, edge }));
  const answers = [];
  if (spec.position === 'claim') {
    answers.push(`Boxes with three sides: ${analysis.claimable.map(boxName).join('; ')}. Claim each by drawing its fourth side.`);
    answers.push(`Safe moves (no box gets a third side): ${analysis.safeMoves.length}.`);
  }
  if (spec.position === 'candidates') {
    for (const candidate of candidates) {
      const id = geo.idOf(candidate.edge);
      if (analysis.safe(id)) answers.push(`${candidate.label}: safe. Every box it touches still has at most one drawn side.`);
      else {
        const touched = geo.boxesOfEdge[id].map(b => geo.boxes[b]).filter(box => box.edgeIds.filter(x => drawn.has(x)).length === 2);
        answers.push(`${candidate.label}: gives a box away. It gives ${touched.map(boxName).join(' and ')} a third side.`);
      }
    }
  }
  if (spec.position === 'endgame') {
    answers.push(`Safe moves: 0. Undrawn lines: ${analysis.undrawn.length}. Every remaining line gives a box to the opponent, so the first player to move here must give one away.`);
  }
  return { activity, answers };
}

const five = count => rows(count, '#'.repeat(5));
const ring = ['#####', '#...#', '#...#', '#...#', '#####'];

const DOTS = [
  { slot: 'T01-01', slug: 'dots-and-boxes-pass-and-play', title: 'Dots & Boxes Pass-and-Play', featured: true, seed: 1, mask: five(5), tier: 'standard', variant: 'classic', tracker: 'score-rounds', rounds: 3, position: 'blank', heading: 'Claim the most boxes',
    summary: 'A two-player 5×5 box board with clear turn notes and room to record each player’s score. Take turns drawing one edge and claim a box by closing its fourth side.',
    instructions: 'Two players share the board and alternate drawing one horizontal or vertical edge between neighboring dots. The player who draws a box’s fourth side writes their initial inside it and takes another turn. When every box is claimed, count initials; the larger total wins.',
    prompts: ['Write each round’s box count for Player A and Player B in the score table.', 'Round 2 and 3 switch which player draws first.', 'The winner is the player with more boxes across all three rounds.'] },
  { slot: 'T01-02', slug: 'dots-and-boxes-3x3-box-first-game', title: 'Dots & Boxes: 3×3-Box First Game', seed: 2, mask: rows(3, '###'), tier: 'starter', variant: 'classic', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'Nine boxes, two quick rounds',
    summary: 'A 3×3-box travel board with nine boxes, a two-round score table, and one turn rule for a first game that fits on a single sheet.',
    instructions: 'Players alternate drawing one line between neighboring dots. Completing a box claims it and gives you another line. Play two rounds, swapping the first player, and add the boxes each player claimed.',
    prompts: ['Round 1: Player A draws first. Round 2: Player B draws first.', 'Write the boxes each player claims in the round row, then total them in the final column.', 'The round ends when all nine boxes are claimed; the higher total wins the match.'] },
  { slot: 'T01-03', slug: 'dots-and-boxes-4x4-box-short-game', title: 'Dots & Boxes: 4×4-Box Short Game', seed: 3, mask: rows(4, '####'), tier: 'standard', variant: 'chain-bonus', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'Chain bonus on a 4×4 board',
    summary: 'A 4×4-box short game with a chain-bonus rule and a score table that keeps box counts and bonus points on separate lines.',
    instructions: 'Play the classic rule with one addition: when a single turn claims two or more boxes in a row, the player earns a +1 chain bonus. Play two rounds and total boxes plus bonuses.',
    prompts: ['A chain is a run of two or more boxes claimed in one turn; record one bonus per chain.', 'Write box counts in the Boxes row and bonus points in the Bonus row.', 'Score = boxes + bonuses. Compare the totals after round 2.'] },
  { slot: 'T01-04', slug: 'dots-and-boxes-5x5-box-standard-game', title: 'Dots & Boxes: 5×5-Box Standard Game', seed: 4, mask: five(5), tier: 'standard', variant: 'team', tracker: 'team-par', rounds: 2, position: 'blank', heading: 'Teams of two on a 5×5 board',
    summary: 'A team version of the 5×5 standard game for two pairs of players, with a par line that shows what an even split of the 25 boxes looks like.',
    instructions: 'Two teams of two take turns, one line at a time. Partners on a team may discuss each move, but they alternate lines with their teammate. Claiming a box gives the same team another line. Record each team’s boxes against par.',
    prompts: ['Par is half of the 25 boxes, which is 12.5. Write each team’s boxes in its row.', 'Partners alternate lines within a team; write the initial of the partner who drew each line.', 'The team with more boxes wins; a tie shares the win.'] },
  { slot: 'T01-05', slug: 'dots-and-boxes-long-narrow-corridor-board', title: 'Dots & Boxes: Long Narrow Corridor Board', seed: 5, mask: rows(2, '#######'), tier: 'standard', variant: 'classic', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'A 2×7 corridor of 14 boxes',
    summary: 'A narrow two-by-seven corridor board where long chains form quickly. Record each round and watch where the first safe line disappears.',
    instructions: 'Play the classic rules on a narrow corridor of 14 boxes. Every turn you can claim a box or make a line that gives one away. Play two rounds and record the boxes each player claims.',
    prompts: ['Find the first line that gives a box away; that choice decides who runs out of safe moves.', 'Write each round’s box count in the score table.', 'Each round uses the full 14-box corridor, so a round’s box total is at most 14.'] },
  { slot: 'T01-06', slug: 'dots-and-boxes-wide-shallow-board', title: 'Dots & Boxes: Wide Shallow Board', seed: 6, mask: rows(3, '########'), tier: 'standard', variant: 'chain-bonus', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'Three rows of eight boxes',
    summary: 'A wide, shallow 3×8 board with 24 boxes, a chain bonus, and a two-round score table for families who want a longer evening game.',
    instructions: 'Use the chain-bonus rule: claim boxes as usual, and add one bonus point for each run of two or more boxes claimed in one turn. Play two rounds on the 3×8 board.',
    prompts: ['The board has 24 boxes: count three rows of eight before you start.', 'Record each chain bonus next to the turn that earned it.', 'Round totals are boxes plus bonuses. Compare them after round 2.'] },
  { slot: 'T01-07', slug: 'dots-and-boxes-l-shaped-board', title: 'Dots & Boxes: L-Shaped Board', seed: 7, mask: ['#.....', '#.....', '#.....', '######'], tier: 'starter', variant: 'classic', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'An L-shaped board of nine boxes',
    summary: 'A nine-box L-shaped board where the bend changes which lines are safe. Score two rounds and compare how each arm fills in.',
    instructions: 'Play the classic rules on the L-shaped board of nine boxes. Only dots inside or on the edge of the L can be joined. Record each round in the score table.',
    prompts: ['Count before you play: three boxes stand above the corner and six run along the foot, including the corner.', 'Check that no line starts outside the L; only dots around the shape are used.', 'The round is over when all nine boxes are claimed.'] },
  { slot: 'T01-08', slug: 'dots-and-boxes-cross-shaped-board', title: 'Dots & Boxes: Cross-Shaped Board', seed: 8, mask: ['..#..', '.###.', '#####', '.###.', '..#..'], tier: 'challenge', variant: 'classic', tracker: 'score-rounds', rounds: 3, position: 'blank', heading: 'A cross of thirteen boxes',
    summary: 'A thirteen-box cross on a 5×5 grid. Its arms create short chains and a centre that is easy to claim late, so plan each line.',
    instructions: 'Play the classic rules on the cross-shaped board. Only boxes inside the cross exist. Play three rounds and record each player’s boxes after every round.',
    prompts: ['Count the boxes row by row: 1, 3, 5, 3, 1, which makes 13 in all.', 'Note which line gives away a short arm before you draw in the centre.', 'Each round uses the same 13 boxes, so three rounds total at most 39 boxes.'] },
  { slot: 'T01-09', slug: 'dots-and-boxes-ring-shaped-board-with-blocked-center', title: 'Dots & Boxes: Ring-Shaped Board with Blocked Center', seed: 9, mask: ring, tier: 'challenge', variant: 'chain-bonus', tracker: 'score-rounds', rounds: 3, position: 'blank', heading: 'A ring of sixteen boxes around a blocked centre',
    summary: 'A sixteen-box ring with a blocked centre. Lines never cross the middle, so every chain runs around the outside and bonuses come quickly.',
    instructions: 'Play the chain-bonus rules on the ring. The middle three-by-three is blocked: no line may be drawn inside the ring. Record boxes and bonuses over three rounds.',
    prompts: ['Lines cannot enter the blocked centre; draw only on the outer ring of boxes.', 'Each run of two or more boxes claimed in one turn scores +1 bonus.', 'Each round has 16 boxes; bonuses are added on top of the box count.'] },
  { slot: 'T01-10', slug: 'dots-and-boxes-two-region-connected-board', title: 'Dots & Boxes: Two-Region Connected Board', seed: 10, mask: ['###.###', '###.###', '#######'], tier: 'standard', variant: 'classic', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'Two blocks joined by one full row',
    summary: 'Two blocks of boxes joined only by a full bottom row. Claims in the bridge row decide which block stays open, so watch the connection.',
    instructions: 'Play the classic rules on the two-region board. The two upper blocks connect only through the full bottom row, which is the bridge. Record each round in the table.',
    prompts: ['The bridge row is the full bottom row of seven boxes; the upper blocks have six boxes between them.', 'Before you claim a bridge box, check which block it leaves cut off.', 'Each round has 19 boxes; bonuses do not change that count.'] },
  { slot: 'T01-11', slug: 'dots-and-boxes-stepped-outline-board', title: 'Dots & Boxes: Stepped Outline Board', seed: 11, mask: ['#.....', '##....', '###...', '####..', '#####.', '######'], tier: 'challenge', variant: 'chain-bonus', tracker: 'score-rounds', rounds: 3, position: 'blank', heading: 'A staircase of twenty-one boxes',
    summary: 'A 6×6 stepped outline with twenty-one boxes. Each step makes its own short chain, so the chain bonus matters from the first turn.',
    instructions: 'Play the chain-bonus rules on the stepped board. Each row is one box longer than the row above it. Play three rounds and record boxes and bonuses separately.',
    prompts: ['Count the staircase: row 1 has one box, row 6 has six, so the board holds 21 boxes.', 'Look for steps where two claims would form a chain of three.', 'Each round has 21 boxes; add the bonuses on top to get the round total.'] },
  { slot: 'T01-12', slug: 'dots-and-boxes-symmetric-notched-board', title: 'Dots & Boxes: Symmetric Notched Board', seed: 12, mask: ['##..##', '######', '######', '######', '######', '##..##'], tier: 'challenge', variant: 'classic', tracker: 'score-rounds', rounds: 3, position: 'blank', heading: 'A notched 6×6 with a mirror-image outline',
    summary: 'A 6×6 board with matching notches at top and bottom: thirty-two boxes that look the same when turned over, so mirror moves are easy to spot.',
    instructions: 'Play the classic rules on the symmetric notched board of 32 boxes. The notches at top and bottom are mirror images. Play three rounds and record each player’s boxes.',
    prompts: ['Count the boxes row by row: 4, 6, 6, 6, 6, 4.', 'Notice that a line and its mirror-image line can change who has the extra turn.', 'Record three rounds; the totals should not exceed 32 boxes per round.'] },
  { slot: 'T01-13', slug: 'dots-and-boxes-asymmetric-notched-board', title: 'Dots & Boxes: Asymmetric Notched Board', seed: 13, mask: ['######', '#####.', '######', '.#####', '######'], tier: 'challenge', variant: 'chain-bonus', tracker: 'score-rounds', rounds: 2, position: 'blank', heading: 'Notches on different sides',
    summary: 'A five-by-six board with notches on opposite sides. The shape is not symmetric, so copying a move from one side does not work.',
    instructions: 'Play the chain-bonus rules on the asymmetric board of 28 boxes. Notches are on different sides, so a mirror-copy strategy does not work. Play two rounds.',
    prompts: ['Count the boxes row by row: 6, 5, 6, 5, 6.', 'Before you play, mark the two notches and note which edge each one leaves open.', 'Record each round with its bonus points and boxes.'] },
  { slot: 'T01-14', slug: 'dots-and-boxes-four-corner-extension-board', title: 'Dots & Boxes: Four-Corner Extension Board', seed: 14, mask: ['##..##', '.####.', '.####.', '.####.', '.####.', '##..##'], tier: 'challenge', variant: 'team', tracker: 'team-par', rounds: 2, position: 'blank', heading: 'Four corners extend a central block',
    summary: 'A central block with a two-box extension at each corner: twenty-four boxes that reward teamwork on the corner chains.',
    instructions: 'Two teams of two alternate lines. Partners discuss each move but alternate who draws. Claiming a box keeps the turn with the same team. Record each team’s boxes against par over two rounds.',
    prompts: ['Par is half of 24 boxes, which is 12. Write each team’s score against it.', 'Each corner extension has two boxes; check corner chains before you draw there.', 'Each round has 24 boxes; the team total cannot exceed 24 per round.'] },
  { slot: 'T01-15', slug: 'dots-and-boxes-two-player-match-of-three-board', title: 'Dots & Boxes: Two-Player Match of Three', seed: 15, mask: rows(4, '####'), tier: 'standard', variant: 'classic', tracker: 'match-of-three', rounds: 3, position: 'blank', heading: 'Three games, one winner',
    summary: 'A 4×4 two-player match: play three games and record the winner of each in a match table, so the best-of-three result stays on paper.',
    instructions: 'Play three separate 4×4 games. Each game is won by the player with more boxes. Record each game’s winner in the match table; the player who wins two games takes the match.',
    prompts: ['Games 1 and 3: Player A starts. Game 2: Player B starts.', 'Write each game’s final box counts, then mark the winner.', 'The match is decided after the first player wins two games.'] },
  { slot: 'T01-16', slug: 'dots-and-boxes-chain-recognition-practice-position', title: 'Dots & Boxes: Chain Recognition Practice Position', seed: 16, mask: rows(4, '####'), tier: 'challenge', variant: 'classic', tracker: 'explain', rounds: 0, position: 'claim', drawn: 15, heading: 'Find the claimable boxes', answerKey: true,
    summary: 'A 4×4 practice position with lines already drawn. Find every box with three sides, count the safe lines, and check your reading against the answer key.',
    instructions: 'The lines already drawn are part of the puzzle. Answer each prompt on paper: list the boxes you can claim now, count the safe lines, and then use the answer key to check.',
    prompts: ['List every box that has three sides drawn. Those boxes can be claimed now.', 'Count the lines that give no box away; these are the safe moves.', 'Write one sentence explaining which claim you would make first.'] },
  { slot: 'T01-17', slug: 'dots-and-boxes-safe-move-comparison-position', title: 'Dots & Boxes: Safe Move Comparison Position', seed: 17, mask: rows(3, '###'), tier: 'standard', variant: 'classic', tracker: 'explain', rounds: 0, position: 'candidates', drawn: 6, heading: 'Compare four lettered lines', answerKey: true,
    summary: 'A 3×3 practice position with four lettered candidate lines. Decide which ones are safe, then check the reasoning against the answer key.',
    instructions: 'Four candidate lines are labelled A to D on the board. For each letter, decide whether drawing that line gives a box to the opponent. Write one reason per letter, then check the key.',
    prompts: ['For each letter, decide if drawing it leaves every touched box with at most two sides.', 'Circle the letters that are safe for you to draw.', 'Write one sentence explaining the riskiest candidate.'] },
  { slot: 'T01-18', slug: 'dots-and-boxes-endgame-chain-practice-position', title: 'Dots & Boxes: Endgame Chain Practice Position', seed: 18, mask: five(5), tier: 'challenge', variant: 'classic', tracker: 'explain', rounds: 0, position: 'endgame', heading: 'No safe lines remain', answerKey: true,
    summary: 'A 5×5 endgame position where no safe line remains. Count the undrawn lines and decide which move gives away the fewest boxes.',
    instructions: 'The board is in an endgame: every line left gives a box away. Use the prompts to count the remaining lines and decide what the best sacrifice is, then compare with the answer key.',
    prompts: ['Count the lines that are still undrawn across the board.', 'Check whether any line gives no box away; if none does, every move is a sacrifice.', 'Write the line you would give away first and how many boxes it opens.'] },
  { slot: 'T01-19', slug: 'dots-and-boxes-partner-explain-your-move-board', title: 'Dots & Boxes: Partner Explain-Your-Move Board', seed: 19, mask: rows(4, '####'), tier: 'standard', variant: 'team', tracker: 'explain', rounds: 0, position: 'partner', drawn: 8, heading: 'Name the move and say why',
    summary: 'A 4×4 partner board with a starting position. One partner names a safe line and the other explains why it is safe before the line is drawn.',
    instructions: 'Two partners share one board. The first partner chooses a safe line and the second explains why it is safe. Swap roles after each turn, and write each explanation on the lines below.',
    prompts: ['Choose a safe line that gives no box away and say which boxes it touches.', 'The listening partner checks the explanation and draws the line if it is correct.', 'Write one reason per turn on the response lines.'] },
  { slot: 'T01-20', slug: 'dots-and-boxes-design-a-connected-dot-board', title: 'Dots & Boxes: Design a Connected Dot Board', seed: 20, mask: five(5), tier: 'standard', variant: 'classic', tracker: 'design', rounds: 0, position: 'blank', heading: 'Outline a connected board',
    summary: 'A 5×5 dot template for designing your own board. Outline a connected shape, count its boxes, and write the rules you would use to play it.',
    instructions: 'Use the dot template to outline your own board. Join dots around the boxes you want, keep every box connected through a shared side, then count the boxes and write the rules.',
    prompts: ['Outline a shape on the dots; keep every box connected through a shared side.', 'Write the box count and the number of dots you used.', 'Name one rule that makes your board different from a standard square board.'] },
];

function buildDots() {
  return DOTS.map(spec => {
    const { activity, answers } = spec.position === 'blank'
      ? finish(spec, dotsGeometry(spec.mask), new Set(), [])
      : buildDotsPosition({ ...spec, drawn: spec.drawn ?? 0, seed: spec.seed });
    const record = {
      slotId: spec.slot, slug: spec.slug, title: spec.title, summary: spec.summary, featured: Boolean(spec.featured),
      tier: spec.tier, instructions: spec.instructions, prompts: spec.prompts, answerKeyAvailable: Boolean(spec.answerKey),
      activity,
    };
    if (spec.answerKey) record.answers = answers;
    return record;
  });
}

// ---------- Tic-tac-toe & alignment (T02) ----------
const blank = () => '.........';
const toRows = board => [0, 1, 2].map(r => board.slice(r * 3, r * 3 + 3));
const outcomeWord = (value, toMove) => {
  const forMover = toMove === 'X' ? value : -value;
  return forMover > 0 ? 'wins' : forMover === 0 ? 'draws' : 'loses';
};
const cellList = cells => cells.map(cellName).join('; ');

function randomPosition(rng, plies) {
  let board = blank(), player = 'X';
  for (let i = 0; i < plies; i++) {
    const empties = [...board].map((ch, idx) => (ch === '.' ? idx : -1)).filter(idx => idx >= 0);
    const cell = pick(rng, empties);
    board = board.slice(0, cell) + player + board.slice(cell + 1);
    if (winnerOf(board)) return null;
    player = player === 'X' ? 'O' : 'X';
  }
  return { board, toMove: player };
}

/** Find `count` distinct 3×3 positions for which `accept(board, toMove)` holds. Deterministic from `seed`. */
function findPositions(seed, count, accept) {
  const rng = mulberry32(seed);
  const found = [], seen = new Set();
  for (let attempt = 0; attempt < 400000 && found.length < count; attempt++) {
    const position = randomPosition(rng, 2 + Math.floor(rng() * 6));
    if (!position || seen.has(position.board + position.toMove)) continue;
    if (!accept(position.board, position.toMove)) continue;
    seen.add(position.board + position.toMove);
    found.push(position);
  }
  if (found.length < count) throw new Error(`only ${found.length}/${count} positions for seed ${seed}`);
  return found;
}

const opp = p => (p === 'X' ? 'O' : 'X');
const noImmediate = (board, p) => winCells(board, p).length === 0;

const POSITION_RULES = {
  win: (board, mover) => winCells(board, mover).length > 0,
  block: (board, mover) => noImmediate(board, mover) && winCells(board, opp(mover)).length === 1,
  fork: (board, mover) => noImmediate(board, mover) && noImmediate(board, opp(mover)) && forkMoves(board, mover).length > 0,
  defend: (board, mover) => noImmediate(board, mover) && noImmediate(board, opp(mover)) && forkMoves(board, opp(mover)).length > 0
    && bestMoves(board, mover).length < [...board].filter(c => c === '.').length,
  draw: (board, mover) => valueOf(board, mover) === 0 && bestMoves(board, mover).length < [...board].filter(c => c === '.').length,
  forced: (board, mover) => valueOf(board, mover) === (mover === 'X' ? 1 : -1) && bestMoves(board, mover).length < [...board].filter(c => c === '.').length,
};

function positionBoards(category, count, seed) {
  const found = findPositions(seed, count, POSITION_RULES[category]);
  return found.map(({ board, toMove }, index) => {
    const label = `Position ${index + 1}`;
    let answer;
    if (category === 'win') answer = `${label}: ${toMove} wins at ${cellList(winCells(board, toMove))}.`;
    if (category === 'block') answer = `${label}: ${toMove} must block at ${cellList(winCells(board, opp(toMove)))}.`;
    if (category === 'fork') answer = `${label}: ${toMove} creates two threats at ${cellList(forkMoves(board, toMove))}.`;
    if (category === 'defend') answer = `${label}: ${toMove} stops ${opp(toMove)}’s fork only at ${cellList(bestMoves(board, toMove))}.`;
    if (category === 'draw') answer = `${label}: ${toMove} keeps the draw at ${cellList(bestMoves(board, toMove))}; other moves lose.`;
    if (category === 'forced') answer = `${label}: ${toMove} forces a win at ${cellList(bestMoves(board, toMove))}.`;
    return { label, toMove, cells: toRows(board), answer };
  });
}

function openingBoards() {
  return [
    { label: 'Centre opening', toMove: 'O', board: '....X....' },
    { label: 'Corner opening', toMove: 'O', board: 'X........' },
  ].map(({ label, toMove, board }) => {
    const replies = bestMoves(board, toMove);
    return {
      label, toMove, cells: toRows(board),
      answer: `${label}: O’s best replies are ${cellList(replies)}; with perfect play the game ${outcomeWord(valueOf(board, toMove), toMove) === 'draws' ? 'is a draw' : 'is decided'}.`,
    };
  });
}

const blankBoards = (count, prefix = 'Game') => Array.from({ length: count }, (_, i) => ({ label: `${prefix} ${i + 1}`, cells: rows(3, '...') }));
const blankGrid = (count, size, prefix) => Array.from({ length: count }, (_, i) => ({ label: `${prefix} ${i + 1}`, cells: rows(size, '.'.repeat(size)) }));
const ultimateBoards = () => Array.from({ length: 9 }, (_, i) => ({ label: `Mini-board ${i + 1}`, cells: rows(3, '...') }));

const TTT = [
  { slot: 'T02-01', slug: 'ultimate-tic-tac-toe-board', title: 'Ultimate Tic-Tac-Toe Board', seed: 1, featured: false, format: 'ultimate', panel: 'macro', size: 3, winLength: 3, misere: false,
    heading: 'Win three small boards in a row', tier: 'challenge', boards: ultimateBoards(),
    summary: 'Nine small tic-tac-toe boards combine into one larger strategy game. Use the macro tracker for won mini-boards and follow the forced-board rule as play unfolds.',
    instructions: 'Two players alternate X and O in any open cell. Your move sends your opponent to the small board in the matching position; if that board is already won or drawn, they may choose any unfinished board. Win a small board with three in a row, then win the large game by taking three small boards in a row. Mark each finished mini-board in the tracker.',
    prompts: ['Mark each won or drawn mini-board in the macro tracker with W or D.', 'Write the mini-board number a move sends your opponent to, next to the cell you played.', 'Win the match by taking three mini-boards in a row across, down, or diagonally.'] },
  { slot: 'T02-02', slug: 'tic-tac-toe-classic-three-game-match-sheet', title: 'Tic-Tac-Toe & Alignment Games: Classic Three-Game Match Sheet', format: 'multi', panel: 'tally', size: 3, winLength: 3, misere: false, boards: blankBoards(3),
    heading: 'Three games, one running margin', tier: 'starter',
    summary: 'Three blank 3×3 boards for a short tic-tac-toe match, with a running tally that shows each game result and the lead after every game.',
    instructions: 'Play three games on the three boards, one game per board. X starts game 1 and game 3; O starts game 2. Record each result in the tally and keep the margin (X wins minus O wins) after every game.',
    prompts: ['Three in a row across, down, or diagonally wins a game; a full board with no line is a draw.', 'After each game, write the running X and O totals and the margin (X minus O).', 'The match winner is the player with more game wins; a margin of zero is a tie.'] },
  { slot: 'T02-03', slug: 'tic-tac-toe-classic-five-game-match-sheet', title: 'Tic-Tac-Toe & Alignment Games: Classic Five-Game Match Sheet', format: 'multi', panel: 'tally', size: 3, winLength: 3, misere: false, boards: blankBoards(5),
    heading: 'Five games with a running margin', tier: 'standard',
    summary: 'Five blank 3×3 boards for a best-of-five tic-tac-toe match, with a margin row that shows the lead after each game.',
    instructions: 'Play five games in order on the five boards. Players alternate who starts each game, beginning with X in game 1. Record the winner of each game and the margin after it. The first player to three game wins takes the match.',
    prompts: ['Game order: X starts games 1, 3 and 5; O starts games 2 and 4.', 'Write each game result, then the margin (X wins minus O wins) after it.', 'Stop as soon as one player has three wins; mark the remaining boards as not played.'] },
  { slot: 'T02-04', slug: 'tic-tac-toe-classic-nine-game-match-sheet', title: 'Tic-Tac-Toe & Alignment Games: Classic Nine-Game Match Sheet', format: 'multi', panel: 'tally', size: 3, winLength: 3, misere: false, boards: blankBoards(9),
    heading: 'Nine boards, nine games, one margin', tier: 'challenge',
    summary: 'Nine blank 3×3 boards for a full nine-game tic-tac-toe session with a tally that tracks wins, draws and the margin after every game.',
    instructions: 'Play all nine games on the boards in order. X starts odd-numbered games and O starts even-numbered games. Record each result in the tally and keep the running margin, then compare the totals at the end.',
    prompts: ['Odd games: X starts. Even games: O starts.', 'Write each result in the tally and count draws separately from wins.', 'The margin after game nine tells you the overall lead; a margin of zero means a tie.'] },
  { slot: 'T02-05', slug: 'tic-tac-toe-find-an-immediate-win', title: 'Tic-Tac-Toe & Alignment Games: Find an Immediate Win', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'starter',
    heading: 'Spot the winning cell', boards: positionBoards('win', 4, 5005),
    summary: 'Four 3×3 positions where the player to move has a winning cell. Find it, mark it, and check your reading with the answer key.',
    instructions: 'Each board shows a position and whose turn it is. Find every cell where the player to move completes three in a row right now. Mark it on the board, then compare with the answer key.',
    prompts: ['Find the cell that completes three in a row for the player to move.', 'Check each row, column, and diagonal that already holds two of that player’s marks.', 'Write the row and column of the winning cell for each board.'] },
  { slot: 'T02-06', slug: 'tic-tac-toe-block-an-immediate-loss', title: 'Tic-Tac-Toe & Alignment Games: Block an Immediate Loss', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'starter',
    heading: 'Stop the three-in-a-row', boards: positionBoards('block', 4, 6006),
    summary: 'Four 3×3 positions where the opponent threatens to win next move. Block the threat before you try anything else.',
    instructions: 'On each board, the opponent has one open line of two. Block it by placing your mark on the empty cell that completes their line. Check your answer against the key.',
    prompts: ['Look for any line where the opponent already has two marks and one empty cell.', 'Block that cell before you try to build your own line.', 'Write the row and column of the block for each board.'] },
  { slot: 'T02-07', slug: 'tic-tac-toe-recognize-a-fork', title: 'Tic-Tac-Toe & Alignment Games: Recognize a Fork', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'standard',
    heading: 'Find the fork', boards: positionBoards('fork', 4, 7007),
    summary: 'Four 3×3 positions where one move creates two separate winning threats. Recognize the fork and explain why the opponent cannot block both.',
    instructions: 'Neither player can win on the next move. Find the cell that creates two different winning cells for the player to move, so the opponent can block only one. Check the key for the fork cells.',
    prompts: ['Check whether any move creates two open lines with two marks each.', 'Write the fork cell for each board.', 'Explain in one sentence why the opponent cannot block both threats.'] },
  { slot: 'T02-08', slug: 'tic-tac-toe-defend-against-a-fork', title: 'Tic-Tac-Toe & Alignment Games: Defend Against a Fork', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'standard',
    heading: 'Prevent the fork', boards: positionBoards('defend', 4, 8008),
    summary: 'Four 3×3 positions where the opponent threatens a fork next move. Find the defences that stop it, and check which moves fail.',
    instructions: 'The opponent can create two threats with one move if you do nothing. Find every move that stops the fork without losing, and compare your choice with the answer key.',
    prompts: ['Find the cell where the opponent would create a fork if you pass.', 'Check that your move stops the fork and does not leave an immediate loss.', 'Write the defending cells for each board.'] },
  { slot: 'T02-09', slug: 'tic-tac-toe-compare-center-and-corner-openings', title: 'Tic-Tac-Toe & Alignment Games: Compare Center and Corner Openings', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'standard',
    heading: 'Centre or corner first', boards: openingBoards(),
    summary: 'Two openings side by side: X in the centre and X in a corner. Compare O’s best replies and see why the centre opening limits O more.',
    instructions: 'Each board starts with one X and O to move. Compare the replies and decide which O moves keep the game level. Write one sentence on each opening and check the key.',
    prompts: ['For each opening, list the replies that keep the game a draw.', 'Count how many of O’s replies lose on each board.', 'Write one sentence comparing the two openings.'] },
  { slot: 'T02-10', slug: 'tic-tac-toe-complete-a-draw-position', title: 'Tic-Tac-Toe & Alignment Games: Complete a Draw Position', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'challenge',
    heading: 'Keep the draw', boards: positionBoards('draw', 4, 9009),
    summary: 'Four 3×3 positions where careful play ends in a draw. Pick the moves that keep the draw and avoid the ones that lose.',
    instructions: 'Each board has a draw with correct play, but some moves lose. Mark every move that keeps the draw, then compare with the answer key.',
    prompts: ['Find the moves that keep the game a draw; other moves lose.', 'Check each candidate by looking for an opponent line you would allow.', 'Write the drawing cells for each board.'] },
  { slot: 'T02-11', slug: 'tic-tac-toe-explain-a-forced-result', title: 'Tic-Tac-Toe & Alignment Games: Explain a Forced Result', format: 'position', panel: 'none', size: 3, winLength: 3, misere: false, tier: 'challenge',
    heading: 'Explain the forced win', boards: positionBoards('forced', 3, 10010),
    summary: 'Three 3×3 positions where the player to move forces a win. Find the winning moves and write the reason in your own words.',
    instructions: 'Each board has a forced win for the player to move. Find the moves that force the win, then write one short explanation for each board.',
    prompts: ['Find each move that forces a win.', 'Write the threat that the winning move creates.', 'Explain in two sentences why the opponent cannot stop it.'] },
  { slot: 'T02-12', slug: 'tic-tac-toe-4x4-connect-three-board', title: 'Tic-Tac-Toe & Alignment Games: 4×4 Connect-Three Board', format: 'alignment', panel: 'tally', size: 4, winLength: 3, misere: false, tier: 'standard',
    heading: 'Three in a row on a 4×4 board', boards: blankGrid(1, 4, 'Play'),
    summary: 'A 4×4 alignment board where three in a row wins. More lines fit on the grid than on 3×3, so every move opens new options.',
    instructions: 'Players alternate X and O. Three in a row across, down, or diagonally wins. The board holds 16 cells; record each game in the tally and keep the running margin.',
    prompts: ['Three in a row wins; any run of three inside a longer line also counts.', 'Write each game result and the margin (X wins minus O wins) below the board.', 'If the board fills with no line, the game is a draw.'] },
  { slot: 'T02-13', slug: 'tic-tac-toe-4x4-connect-four-board', title: 'Tic-Tac-Toe & Alignment Games: 4×4 Connect-Four Board', format: 'alignment', panel: 'tally', size: 4, winLength: 4, misere: false, tier: 'standard',
    heading: 'Four in a row on a 4×4 board', boards: blankGrid(1, 4, 'Play'),
    summary: 'A 4×4 board where four in a row wins: the full row, column, or diagonal across the whole grid. Track each game and the margin.',
    instructions: 'Players alternate X and O. Four in a row across, down, or diagonally on the 4×4 board wins. Record each game in the tally and keep the margin after every game.',
    prompts: ['Four in a row across the full board is the only way to win on this grid.', 'Write each result in the tally and the margin after it.', 'A full board with no four in a row is a draw.'] },
  { slot: 'T02-14', slug: 'tic-tac-toe-5x5-connect-four-board', title: 'Tic-Tac-Toe & Alignment Games: 5×5 Connect-Four Board', format: 'alignment', panel: 'tally', size: 5, winLength: 4, misere: false, tier: 'challenge',
    heading: 'Four in a row on a 5×5 board', boards: blankGrid(1, 5, 'Play'),
    summary: 'A 5×5 alignment board where four in a row wins. The extra row and column allow many four-cell lines that cross the middle.',
    instructions: 'Players alternate X and O on the 5×5 grid. Four in a row across, down, or diagonally wins. Record each game in the tally and keep the margin.',
    prompts: ['Four in a row wins; a run of five contains four, so it also wins.', 'Write each result and the margin after it.', 'A full board with no four in a row is a draw.'] },
  { slot: 'T02-15', slug: 'tic-tac-toe-misere-alignment-board-with-explicit-rules', title: 'Tic-Tac-Toe & Alignment Games: Misère Alignment Board with Explicit Rules', format: 'alignment', panel: 'tally', size: 4, winLength: 3, misere: true, tier: 'challenge',
    heading: 'Misère: the line-maker loses', boards: blankGrid(1, 4, 'Play'),
    summary: 'A 4×4 misère board: the player who completes three in a row loses. Read the explicit rules, then track wins and margins.',
    instructions: 'Misère reverses the goal. Players alternate X and O; the player who completes three in a row loses, and the other player wins. Record each game in the tally and keep the margin.',
    prompts: ['Misère: completing three in a row loses the game for the player who completes it.', 'Write each result, marking the winner as the player who did not complete a line.', 'A full board with no completed line is a draw.'] },
  { slot: 'T02-16', slug: 'tic-tac-toe-ultimate-board-introduction', title: 'Tic-Tac-Toe & Alignment Games: Ultimate Board Introduction', format: 'ultimate', panel: 'macro', size: 3, winLength: 3, misere: false, tier: 'starter', boards: ultimateBoards(),
    heading: 'Nine boards, one large game', summary: 'An introduction to Ultimate tic-tac-toe on nine small boards, with a macro tracker and step-by-step first moves.',
    instructions: 'Two players alternate on nine small boards. The cell you pick chooses the board your opponent must play on next. Win three small boards in a row to win the large game.',
    prompts: ['Your first move can go anywhere; after that, the cell you pick sends your opponent to the matching board.', 'Mark each won or drawn mini-board in the macro tracker.', 'Win by taking three mini-boards in a row across, down, or diagonally.'] },
  { slot: 'T02-17', slug: 'tic-tac-toe-ultimate-board-with-routing-reminder', title: 'Tic-Tac-Toe & Alignment Games: Ultimate Board with Routing Reminder', format: 'ultimate', panel: 'routing', size: 3, winLength: 3, misere: false, tier: 'challenge', boards: ultimateBoards(),
    heading: 'Follow the routing chart', summary: 'Nine Ultimate tic-tac-toe boards with a routing chart that records where each move sends your opponent, so forced moves are never missed.',
    instructions: 'Play Ultimate tic-tac-toe on nine boards. Your move in a cell sends your opponent to the board with the same number. Use the routing chart to note each send, and follow the finished-board rule.',
    prompts: ['Write the board number each move sends your opponent to in the routing chart.', 'If a sent board is already finished, the opponent may choose any unfinished board.', 'Check the routing chart before each turn so no forced board is missed.'] },
  { slot: 'T02-18', slug: 'tic-tac-toe-ultimate-match-record', title: 'Tic-Tac-Toe & Alignment Games: Ultimate Match Record', format: 'ultimate', panel: 'tally', size: 3, winLength: 3, misere: false, tier: 'challenge', boards: ultimateBoards(),
    heading: 'Record each Ultimate match', summary: 'A match record for Ultimate tic-tac-toe, with mini-board results and a running margin after each large game.',
    instructions: 'Play Ultimate tic-tac-toe, then record the outcome of the large game. Write each mini-board result and the running margin (X large wins minus O large wins) in the match record.',
    prompts: ['Write W, L, or D for each mini-board you finish.', 'Record the large-game winner and the running margin after each match.', 'The margin changes by one for each large-game win.'] },
  { slot: 'T02-19', slug: 'tic-tac-toe-cooperative-draw-challenge', title: 'Tic-Tac-Toe & Alignment Games: Cooperative Draw Challenge', format: 'multi', panel: 'blitz', size: 3, winLength: 3, misere: false, blitzSeconds: 10, tier: 'challenge', boards: blankBoards(3),
    heading: 'Blitz draws: 10 seconds a move', summary: 'A cooperative blitz challenge on three 3×3 boards: both players aim for a draw, and every move must land within 10 seconds.',
    instructions: 'Both players try to finish all three boards as draws. Each move must be made within 10 seconds; mark any late move in the blitz column. The pair succeeds only if every board is a draw and no move is late.',
    prompts: ['Set a 10-second clock for each move, using a phone timer or a shared count.', 'Mark late moves in the blitz column; a late move ends that board as a team loss.', 'Success means three draws with no late moves.'] },
  { slot: 'T02-20', slug: 'tic-tac-toe-create-an-alignment-variant', title: 'Tic-Tac-Toe & Alignment Games: Create an Alignment Variant', format: 'alignment', panel: 'design', size: 5, winLength: 4, misere: false, tier: 'challenge',
    heading: 'Design a new alignment rule', boards: blankGrid(1, 5, 'Design'),
    summary: 'A blank 5×5 board for designing your own alignment variant. Choose a win length, write the rules, and test two quick games before you print copies.',
    instructions: 'Choose the win length (3, 4 or 5), write the rules in the design box, and test the variant in two quick games. Record what changed and whether a draw became easier or harder.',
    prompts: ['Choose a win length from 3 to 5 and write it in the design box.', 'Write one rule that changes how a player wins or draws.', 'Play two test games and note whether the variant was balanced.'] },
];

function buildTtt() {
  return TTT.map(spec => {
    const boards = spec.boards;
    const activity = {
      type: 'tic-tac-toe', format: spec.format, panel: spec.panel, heading: spec.heading, size: spec.size, winLength: spec.winLength,
      misere: spec.misere, boards: boards.map(({ label, toMove, cells }) => ({ label, ...(toMove ? { toMove } : {}), cells: [...cells] })),
    };
    if (spec.blitzSeconds) activity.blitzSeconds = spec.blitzSeconds;
    const record = {
      slotId: spec.slot, slug: spec.slug, title: spec.title, summary: spec.summary, featured: Boolean(spec.featured),
      tier: spec.tier, instructions: spec.instructions, prompts: spec.prompts, answerKeyAvailable: spec.format === 'position',
      activity,
    };
    if (spec.format === 'position') record.answers = boards.map(board => board.answer);
    return record;
  });
}

const dotsRecords = buildDots();
const tttRecords = buildTtt();
const serialise = value => `${JSON.stringify(value, null, 2)}\n`;

if (CHECK) {
  const stale = [];
  for (const [url, records] of [[DOTS_OUT, dotsRecords], [TTT_OUT, tttRecords]]) {
    if (readFileSync(url, 'utf8') !== serialise(records)) stale.push(url.pathname);
  }
  if (stale.length) { console.error(`Stale batch JSON: ${stale.join(', ')}. Run node scripts/generate-t01-t02-batches.mjs`); process.exit(1); }
  console.log(`T01 ${dotsRecords.length} dots records and T02 ${tttRecords.length} tic-tac-toe records are current.`);
} else {
  writeFileSync(DOTS_OUT, serialise(dotsRecords));
  writeFileSync(TTT_OUT, serialise(tttRecords));
  console.log(`Wrote ${dotsRecords.length} dots and ${tttRecords.length} tic-tac-toe records.`);
}
