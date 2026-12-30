// Prompt 6 generator: Tabletop & Game Night leaves T05-T10 completion sheets.
// Run: node scripts/generate-t05-t10-tabletop-batches.mjs
// Writes src/content/tabletop-batch.json with slots T05-10..20, T06-03..20,
// T07-03..20, T08-09..20, T09-03..20 and T10-09..20. Titles and slugs come
// from docs/printables/production-plan.json so the batch can never drift
// from the plan; round-robin pairings and bracket sections are computed
// here and re-derived independently in scripts/t05-t10-tabletop-batch-test.mjs.
import { readFileSync, writeFileSync } from 'node:fs';

const plan = JSON.parse(readFileSync(new URL('../docs/printables/production-plan.json', import.meta.url), 'utf8'));
const planActivity = (slotId) => {
  for (const c of plan.categories) { const a = c.activities.find(x => x.id === slotId); if (a) return a; }
  throw new Error('slot not found: ' + slotId);
};
const seq = (prefix, n, from = 1) => Array.from({ length: n }, (_, i) => `${prefix}${from + i}`);
const numbered = (n, prefix = '', from = 1) => Array.from({ length: n }, (_, i) => `${prefix}${from + i}`);
const F = (heading, columns, rows, labels) => ({ heading, columns, rows, ...(labels ? { labels } : {}) });
const form = (...sections) => ({ type: 'form', sections });

/** Circle-method single round robin: every pair meets once, no participant twice in a round. */
function circleRounds(labels) {
  const teams = labels.length % 2 ? [...labels, null] : [...labels];
  const n = teams.length;
  let arr = [...teams];
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      if (a !== null && b !== null) pairs.push([a, b]);
    }
    rounds.push(pairs);
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }
  return rounds;
}
const mirrorRounds = (rounds) => rounds.map(round => round.map(([a, b]) => [b, a]));
const rrActivity = (labels, extra = {}) => ({ type: 'round-robin', participants: labels, rounds: circleRounds(labels), ...extra });
const rrPairs = (labels) => circleRounds(labels).flat();

const specs = new Map();
function spec(slotId, body) { specs.set(slotId, body); }
function rec(slotId) {
  const body = specs.get(slotId);
  if (!body) throw new Error('missing spec for ' + slotId);
  const planned = planActivity(slotId);
  return {
    leafId: slotId.slice(0, 3), slotId, slug: planned.slug, title: planned.title,
    summary: body.summary, instructions: body.instructions, prompts: body.prompts,
    activity: body.activity, ...(body.answers ? { answers: body.answers } : {}),
    ...(body.layout ? { layout: body.layout } : {}), verification: body.verification,
  };
}

// ================= T05 Scorecards & Match Records (slots 10-20) =================
spec('T05-10', {
  summary: 'A two-player cumulative points ledger over ten rounds, with running totals after every round and a finish check that catches addition slips.',
  instructions: 'Two players, one pencil. Agree on the scoring rule and the round count (ten rounds are printed) before the first round. After each round write both scores, then add running totals in the two total columns; never erase a total, correct it with a single line and the new figure beside it. After round 10 compare totals: the higher total wins, equal totals are a draw unless the group agreed a tie-break round in advance, which is recorded in the Finish section.',
  prompts: [
    'Before round 1, write the agreed scoring rule in the margin so a late joiner scores the same way.',
    'Add each running total twice, once after the round and once in the Finish check, and tick the check column when both match.',
    'If a score is disputed, circle it, agree the correction together, and initial the change in the Finish section.',
  ],
  activity: form(
    F('Ten rounds', ['Round', 'A score', 'B score', 'A running total', 'B running total'], 10, numbered(10)),
    F('Finish check', ['A final total', 'B final total', 'Result or agreed tie-break'], 1),
  ),
  verification: { kind: 'ledger', players: 2, rounds: 10 },
});
spec('T05-11', {
  summary: 'A four-player cumulative points ledger for ten rounds, with a leader column so the table can see who is ahead without mental arithmetic.',
  instructions: 'Four players share one sheet. Play ten rounds with the scoring rule agreed and written at the top. After every round each player enters their score in their own column, and the host updates running totals and circles the current leader. Totals are cumulative, so a player who misses a round scores zero for it rather than skipping the row. After round 10 the highest total wins; a shared highest total is a draw unless the group pre-agreed a play-off round, recorded under Finish.',
  prompts: [
    'Rotate who reads each round score aloud; the player to the left confirms the running total before the next round starts.',
    'Circle the leader after every round, but treat the circle as information only: comebacks stay possible until round 10 ends.',
    'Use the Finish section to record any play-off round agreed before play, not invented after a tie appears.',
  ],
  activity: form(
    F('Ten rounds', ['Round', 'Player 1', 'Player 2', 'Player 3', 'Player 4', 'Leader'], 10, numbered(10)),
    F('Finish', ['Final totals P1–P4', 'Winner or draw', 'Pre-agreed play-off, if any'], 1),
  ),
  verification: { kind: 'ledger', players: 4, rounds: 10 },
});
spec('T05-12', {
  summary: 'A six-player round-score ledger for eight rounds: every player gets a column, and a totals row keeps the final standings honest.',
  instructions: 'Six players, eight rounds. Write player labels across the top before round 1 and keep them fixed. Each round, enter every score in the grid, then update the running order in the margin if the group wants a live standing. A player who sits out a round is marked with a dash and scores zero. After round 8 add each column in the Totals row and check the six totals sum to the sum of all round scores. Highest total wins; tied totals share the result unless a play-off was agreed before play and written in the margin.',
  prompts: [
    'Check one column addition after round 4, not only at the end, so a slip is caught while everyone remembers the rounds.',
    'Use dashes, never blanks, for a missed round: a blank looks like a score that was never entered.',
    'In the Finish row, note the single rule that decided any tie before anyone leaves the table.',
  ],
  activity: form(
    F('Eight rounds', ['Round', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'], 8, numbered(8)),
    F('Totals', ['P1 total', 'P2 total', 'P3 total', 'P4 total', 'P5 total', 'P6 total'], 1),
  ),
  verification: { kind: 'ledger', players: 6, rounds: 8 },
});
spec('T05-13', {
  summary: 'A team-versus-team match log for six matches: rosters, per-match scores, winners and the tie-break that settled any drawn match.',
  instructions: 'Two teams of any size. Write both rosters at the top and note which players sit out each match. Play six matches with the agreed scoring; after each match record both team scores and circle the winning team. A drawn match is marked D and settled immediately by the tie-break agreed before the first match (extra round, target score, or replay), recorded in the tie-break column. After six matches the team with more match wins wins the log; if match wins are level, the team with the higher total points wins, and if that is level too the log is a draw.',
  prompts: [
    'Write the tie-break rule at the top before match 1; inventing one after a draw is how arguments start.',
    'Check-off each roster name as they play so nobody sits out more matches than the rotation intends.',
    'At the end, count match wins out loud from the circled column before totalling points.',
  ],
  activity: form(
    F('Team rosters', ['Team A players', 'Team B players'], 2),
    F('Six matches', ['Match', 'Team A score', 'Team B score', 'Winner', 'Tie-break used'], 6, numbered(6, 'Match ')),
  ),
  verification: { kind: 'ledger', teams: 2, matches: 6 },
});
spec('T05-14', {
  summary: 'A trick-taking bid-and-result ledger for ten hands: each player bids, records tricks won, and scores the difference between bid and result.',
  instructions: 'Two players using any trick-taking game with bids. Each hand, both players write a bid (tricks they expect to win) before cards are dealt, then record tricks actually won. The difference column is the absolute gap between bid and tricks: smaller is better. Agree the points rule before hand 1 (for example, 10 points for an exact bid, then lose the difference). After ten hands the higher points total wins. If a bid is changed mid-hand it no longer counts: cross it out once and write the new bid with the hand number circled.',
  prompts: [
    'Write bids face-down or simultaneously revealed; a bid changed after seeing play is noted as void, not edited quietly.',
    'After each hand, say the difference aloud before writing it: bid 4, tricks 2, difference 2.',
    'In the scoring check row, verify one exact-bid hand and one missed hand against the agreed points rule.',
  ],
  activity: form(
    F('Ten hands', ['Hand', 'Bid A', 'Tricks A', 'Diff A', 'Bid B', 'Tricks B', 'Diff B'], 10, numbered(10)),
    F('Scoring check', ['Points rule agreed', 'Exact-bid hands', 'Final points A / B'], 1),
  ),
  verification: { kind: 'ledger', hands: 10, players: 2 },
});
spec('T05-15', {
  summary: 'A word-game score ledger that records each played word, its letter points and bonus, and a running total for two players over ten rounds.',
  instructions: 'Two players. Each round a player plays one word: write the word, count its letter points from the game in use, add any bonus the play earned (placement, bingo-style bonus, multiplier), and enter the word score. Running totals update every round. Play ten rounds each. The higher running total wins; equal totals are a draw unless a word-off round was agreed before play. If a word is challenged and disallowed, strike the row once, score zero, and note the challenge in the margin rather than erasing the word.',
  prompts: [
    'Say the letter count aloud while adding: the most common ledger error is a word scored from memory, not from its letters.',
    'Separate bonus from letter points in their own columns so a challenged bonus can be removed without redoing the whole row.',
    'After round 5, swap sheets and re-add the other player’s running total as a check.',
  ],
  activity: form(
    F('Ten rounds each', ['Round', 'Player A word and score', 'A running total', 'Player B word and score', 'B running total'], 10, numbered(10)),
    F('Finish', ['A final', 'B final', 'Challenges / result'], 1),
  ),
  verification: { kind: 'ledger', players: 2, rounds: 10 },
});
spec('T05-16', {
  summary: 'A dice-race round tracker to a target of 30: rolls, race totals and busts are recorded for two players across twelve rounds.',
  instructions: 'Two players race to exactly 30 using the dice game in use (roll, then add or keep, as agreed and written at the top). Play twelve rounds maximum. Each round record the roll, the choice, and the new race total. Going over 30 is a bust: the player stops scoring and keeps the bust total as their final figure. The race ends early if a player lands exactly on 30. Otherwise after twelve rounds the non-bust total closest to 30 wins; if both bust, the smaller bust total wins; equal finals tie.',
  prompts: [
    'Announce the exact-finish rule before round 1: landing on 30 ends the race, so nobody adds a victory lap round.',
    'Circle a bust total the moment it happens; a bust discovered three rounds later usually means a total was mis-added.',
    'Use the Finish row to compare finals against the written rules, not against who seemed ahead.',
  ],
  activity: form(
    F('Race to 30 · twelve rounds', ['Round', 'A roll / choice / total', 'B roll / choice / total'], 10, numbered(10)),
    F('Final rounds 11–12 and finish', ['Round', 'A roll / choice / total', 'B roll / choice / total', 'Result'], 2, ['11', '12']),
  ),
  verification: { kind: 'ledger', players: 2, rounds: 12, target: 30 },
});
spec('T05-17', {
  summary: 'A cooperative shared-goal record: team milestones at 10 to 50, who contributed, and a success test the whole table can check together.',
  instructions: 'The whole group shares one goal of 50 points. Agree the goal and how points are earned before play, then write them at the top. Whenever the shared total crosses a printed milestone (10, 20, 30, 40, 50), record who contributed, what they did, and the new shared total. Play continues until the total reaches 50 (team success) or the group agrees to stop (team stops, with the reason recorded). There is no individual winner: the Finish section records whether the goal was met, how many turns it took, and one moment that changed the plan.',
  prompts: [
    'Name the contributor at each milestone, out loud, so quiet contributions are recorded as carefully as loud ones.',
    'If the shared total is ever questioned, recount from the milestone rows rather than from memory.',
    'Agree the stopping rule before play: reaching 50 ends the game, but stopping early is a group decision, not a failure to hide.',
  ],
  activity: form(
    F('Milestones to 50', ['Milestone', 'Contributor', 'What happened', 'Shared total'], 5, ['10', '20', '30', '40', '50']),
    F('Finish', ['Goal met?', 'Turns taken', 'Moment that changed the plan'], 1),
  ),
  verification: { kind: 'cooperative-goal', goal: 50, milestones: [10, 20, 30, 40, 50] },
});
spec('T05-18', {
  summary: 'A best-of-five match sheet for two players: five game slots, running games won, and the first-to-three clinch recorded on the sheet.',
  instructions: 'Two players, best of five games: the first player to win three games takes the match. For each game record both players’ scores or the agreed margin, circle the game winner, and update the running games score. If a player reaches three wins before game 5, stop: mark the remaining games “not needed — match clinched” instead of leaving blanks. A drawn game is replayed or scored as agreed before play and noted. Equal game scores inside a game follow the game’s own tie rule, written in the margin before game 1.',
  prompts: [
    'Write the clinch rule at the top: first to three wins ends the sheet, even with games unplayed.',
    'After each game, update the running score before starting the next game, not from memory at the end.',
    'If a game is replayed, keep the original row struck through once so the match history stays readable.',
  ],
  activity: form(
    F('Five games · first to 3', ['Game', 'A score', 'B score', 'Game winner', 'Running games A–B'], 5, numbered(5, 'Game ')),
    F('Match result', ['Games won A', 'Games won B', 'Match winner / clinched in game'], 1),
  ),
  verification: { kind: 'ledger', players: 2, games: 5, winsNeeded: 3 },
});
spec('T05-19', {
  summary: 'A round-result sheet with its tie-break record built in: six rounds are logged, then the exact tie-break steps used are written down.',
  instructions: 'Two players (or two teams), six rounds. Record each round’s scores and winner. If after six rounds the match is level, use the tie-break record below instead of improvising: first compare rounds won, then compare the best single-round margin, then play one extra round. Write which step settled it and the figures used. If rounds won differ, that is the result and the tie-break section is marked “not needed”. A single drawn round is recorded as a draw and does not count as a round win for either side.',
  prompts: [
    'Agree the three tie-break steps before round 1 and write them in the margin; order matters when steps disagree.',
    'When the tie-break is used, copy the exact round figures into the record section so the decision can be rechecked.',
    'Mark “not needed” explicitly when no tie-break was required; a blank section looks like a step was skipped.',
  ],
  activity: form(
    F('Six rounds', ['Round', 'A score', 'B score', 'Winner'], 6, numbered(6)),
    F('Tie-break record', ['Step used', 'Figures compared', 'Outcome'], 3, ['1 · rounds won', '2 · best margin', '3 · extra round']),
  ),
  verification: { kind: 'ledger', players: 2, rounds: 6, tieBreakSteps: 3 },
});
spec('T05-20', {
  summary: 'A win-draw-loss season log for twelve matches: opponent, result, scores for and against, and a running standing the host can audit.',
  instructions: 'One host keeps the log for a player or team across a twelve-match season. For each match record the opponent label, result (W, D or L from the logged side’s perspective), score for and score against. After every match update the running standing: matches won, drawn, lost, and points using the agreed scheme written at the top (for example 3 for a win, 1 for a draw, 0 for a loss). After twelve matches the standing is the record; there is no automatic champion unless the group agreed a play-off, noted in the totals section. Postponed matches are logged as “P” and played into the next blank row.',
  prompts: [
    'Write the points scheme at the top before match 1; changing it mid-season invalidates the standing column.',
    'Update the running standing after each match, and re-add the points column after match 6 as a mid-season audit.',
    'Keep opponent labels to nicknames or initials so the sheet can be shared without personal details.',
  ],
  activity: form(
    F('Twelve matches', ['Match', 'Opponent', 'Result W/D/L', 'For', 'Against', 'Standing (W–D–L · pts)'], 10, numbered(10)),
    F('Matches 11–12 and season total', ['Match', 'Opponent', 'Result W/D/L', 'For', 'Against', 'Standing (W–D–L · pts)'], 2, ['11', '12']),
  ),
  verification: { kind: 'ledger', matches: 12 },
});

// ================= T06 Tournament Brackets (slots 03-20) =================
const bracketSections = (...sections) => sections.map(([heading, rows, labels]) => ({ heading, rows, ...(labels ? { labels } : {}) }));
const stdInstructions = (what, extras) => `${what} Agree on the game, scoring and tie rule before starting, and write them in the margin. Write one player or team label on each first-round line; use nicknames or initials, never private identifiers. Each match has exactly one advancing winner: record the winner on the connected next-round line and do not reseed between rounds. Both players in a match confirm the result before it is written up. ${extras}`;
const twoPrompts = (a, b) => [a, b];

spec('T06-03', {
  summary: 'A sixteen-player single-elimination bracket: fifteen matches across four rounds, with play-in-free seeding lines from round of 16 to champion.',
  instructions: stdInstructions('Sixteen players, fifteen matches: eight in the round of 16, four quarter-finals, two semi-finals and a final.', 'A loss ends participation in this bracket; no consolation match is implied. If a match is drawn, apply the written tie rule before advancing anyone.'),
  prompts: twoPrompts(
    'Seed the round of 16 before play starts (1 vs 16, 8 vs 9, 4 vs 13, 5 vs 12, 3 vs 14, 6 vs 11, 2 vs 15, 7 vs 10) so later rounds pair correctly.',
    'Check the match count as you go: 8 + 4 + 2 + 1 = 15 matches, ending with exactly one champion.',
  ),
  activity: { type: 'bracket', players: 16, format: 'single-elimination', byes: 0, matchCount: 15, sections: bracketSections(['Round of 16', 8, ['1 vs 16', '8 vs 9', '4 vs 13', '5 vs 12', '3 vs 14', '6 vs 11', '2 vs 15', '7 vs 10']], ['Quarter-finals', 4], ['Semi-finals', 2], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 16, byes: 0, matchCount: 15 },
});
spec('T06-04', {
  summary: 'A three-player bye bracket: seed 1 waits in the final while seeds 2 and 3 play a semi-final, for two matches in total.',
  instructions: stdInstructions('Three players: seed 1 receives the only bye into the final, and seeds 2 and 3 play a semi-final for the right to meet them.', 'Do not add an extra match to “balance” the bracket; with three players a two-match bracket is complete. If the bye player leaves before the final, the final is forfeited or replayed by agreement, recorded in the margin.'),
  prompts: twoPrompts(
    'Write the bye next to seed 1 before the semi-final so nobody thinks a match was missed.',
    'Count the matches: one semi-final plus one final equals two, and the champion has played either one or two matches.',
  ),
  activity: { type: 'bracket', players: 3, format: 'single-elimination', byes: 1, matchCount: 2, sections: bracketSections(['Semi-final · seed 1 bye', 1, ['Seed 2 vs Seed 3']], ['Final', 1, ['Seed 1 vs winner of semi-final']]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 3, byes: 1, matchCount: 2 },
});
spec('T06-05', {
  summary: 'A five-player bye bracket: seeds 1–3 advance automatically, seeds 4 and 5 play in, and four matches settle the champion.',
  instructions: stdInstructions('Five players in an eight-place bracket: seeds 1, 2 and 3 receive byes, and seeds 4 and 5 play the only first-round match.', 'The winner of the play-in meets seed 1 in the semi-finals; seeds 2 and 3 meet in the other semi-final, keeping the bracket halves balanced.'),
  prompts: twoPrompts(
    'List the three byes before play so the empty first-round lines are understood as advances, not missing matches.',
    'Verify the total: 1 play-in + 2 semi-finals + 1 final = 4 matches = players minus one.',
  ),
  activity: { type: 'bracket', players: 5, format: 'single-elimination', byes: 3, matchCount: 4, sections: bracketSections(['Play-in · seeds 1–3 bye', 1, ['Seed 4 vs Seed 5']], ['Semi-finals', 2, ['Seed 1 vs play-in winner', 'Seed 2 vs Seed 3']], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 5, byes: 3, matchCount: 4 },
});
spec('T06-06', {
  summary: 'A six-player bye bracket: seeds 1 and 2 wait while seeds 3–6 play two quarter-finals, for five matches to the title.',
  instructions: stdInstructions('Six players in an eight-place bracket: seeds 1 and 2 receive byes, and the remaining four play two quarter-finals.', 'Quarter-final winners meet seeds 1 and 2 respectively in the semi-finals, so a bye player faces a match-tested winner, never another bye player in the semi-final.'),
  prompts: twoPrompts(
    'Write “bye” beside seeds 1 and 2 in the first-round area before quarter-finals begin.',
    'Count: 2 quarter-finals + 2 semi-finals + 1 final = 5 matches = players minus one.',
  ),
  activity: { type: 'bracket', players: 6, format: 'single-elimination', byes: 2, matchCount: 5, sections: bracketSections(['Quarter-finals · seeds 1–2 bye', 2, ['Seed 3 vs Seed 6', 'Seed 4 vs Seed 5']], ['Semi-finals', 2, ['Seed 1 vs QF winner 1', 'Seed 2 vs QF winner 2']], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 6, byes: 2, matchCount: 5 },
});
spec('T06-07', {
  summary: 'A seven-player bye bracket with a single first-round bye for seed 1, three opening matches, and six matches overall.',
  instructions: stdInstructions('Seven players in an eight-place bracket: only seed 1 receives a bye, and seeds 2–7 play three first-round matches.', 'The play-in winners feed both semi-finals: seed 1 meets the winner of the 4 vs 5 match, and the other two winners meet each other.'),
  prompts: twoPrompts(
    'Mark seed 1’s bye explicitly; every other player must win a first-round match to reach the semi-finals.',
    'Check the arithmetic: 3 + 2 + 1 = 6 matches = players minus one.',
  ),
  activity: { type: 'bracket', players: 7, format: 'single-elimination', byes: 1, matchCount: 6, sections: bracketSections(['First round · seed 1 bye', 3, ['Seed 2 vs Seed 7', 'Seed 3 vs Seed 6', 'Seed 4 vs Seed 5']], ['Semi-finals', 2, ['Seed 1 vs winner of 4 vs 5', 'Winners of 2v7 and 3v6']], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 7, byes: 1, matchCount: 6 },
});
spec('T06-08', {
  summary: 'A nine-player bye bracket in a sixteen-place draw: seven byes, one play-in between seeds 8 and 9, and eight matches to the champion.',
  instructions: stdInstructions('Nine players in a sixteen-place bracket: seeds 1–7 receive byes, and seeds 8 and 9 play the single match of the first round.', 'The play-in winner joins the bye players in a four-match second round on standard seeded lines (1 vs play-in winner, 4 vs 5, 3 vs 6, 2 vs 7), then semi-finals and a final.'),
  prompts: twoPrompts(
    'Write all seven bye names on the bracket before play so the largely empty first round reads as intentional.',
    'Count every match: 1 play-in + 4 + 2 + 1 = 8 = players minus one.',
  ),
  activity: { type: 'bracket', players: 9, format: 'single-elimination', byes: 7, matchCount: 8, sections: bracketSections(['Play-in · seeds 1–7 bye', 1, ['Seed 8 vs Seed 9']], ['Second round', 4, ['Seed 1 vs play-in winner', 'Seed 4 vs Seed 5', 'Seed 3 vs Seed 6', 'Seed 2 vs Seed 7']], ['Semi-finals', 2], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 9, byes: 7, matchCount: 8 },
});
spec('T06-09', {
  summary: 'A ten-player bye bracket: six byes, two play-in matches for seeds 7–10, and nine matches filling a sixteen-place draw.',
  instructions: stdInstructions('Ten players in a sixteen-place bracket: seeds 1–6 receive byes, and seeds 7 vs 10 and 8 vs 9 play two first-round matches.', 'Play-in winners take the correct seeded slots in the second round (seed 1 faces the 8 vs 9 winner; seed 2 faces the 7 vs 10 winner), keeping top seeds apart until the semi-finals.'),
  prompts: twoPrompts(
    'Long fields need the byes written down: list seeds 1–6 as “bye” before the play-ins start.',
    'Verify: 2 play-ins + 4 second-round + 2 semi-finals + 1 final = 9 matches = players minus one.',
  ),
  activity: { type: 'bracket', players: 10, format: 'single-elimination', byes: 6, matchCount: 9, sections: bracketSections(['Play-in · seeds 1–6 bye', 2, ['Seed 7 vs Seed 10', 'Seed 8 vs Seed 9']], ['Second round', 4, ['Seed 1 vs winner of 8 vs 9', 'Seed 4 vs Seed 5', 'Seed 3 vs Seed 6', 'Seed 2 vs winner of 7 vs 10']], ['Semi-finals', 2], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 10, byes: 6, matchCount: 9 },
});
spec('T06-10', {
  summary: 'A twelve-player bye bracket: four byes, four play-in matches, and eleven matches to fill the sixteen places correctly.',
  instructions: stdInstructions('Twelve players in a sixteen-place bracket: seeds 1–4 receive byes, and seeds 5–12 play four first-round matches.', 'Second-round lines keep standard seeding: seed 1 meets the 8 vs 9 winner, seed 4 the 5 vs 12 winner, seed 3 the 6 vs 11 winner, and seed 2 the 7 vs 10 winner.'),
  prompts: twoPrompts(
    'Enter seeds 1–4 as byes in writing; a blank line here later looks like a match nobody played.',
    'Count the full bracket: 4 + 4 + 2 + 1 = 11 matches = players minus one.',
  ),
  activity: { type: 'bracket', players: 12, format: 'single-elimination', byes: 4, matchCount: 11, sections: bracketSections(['First round · seeds 1–4 bye', 4, ['Seed 5 vs Seed 12', 'Seed 6 vs Seed 11', 'Seed 7 vs Seed 10', 'Seed 8 vs Seed 9']], ['Second round', 4, ['Seed 1 vs winner of 8 vs 9', 'Seed 4 vs winner of 5 vs 12', 'Seed 3 vs winner of 6 vs 11', 'Seed 2 vs winner of 7 vs 10']], ['Semi-finals', 2], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'single-elimination', players: 12, byes: 4, matchCount: 11 },
});
spec('T06-11', {
  summary: 'A four-player seeded bracket where seed lines are printed (1 vs 4, 2 vs 3) so strong players cannot meet before the final by accident.',
  instructions: stdInstructions('Four seeded players. The printed seed pairings are part of the format: seed 1 plays seed 4 and seed 2 plays seed 3 in the semi-finals.', 'Write the seed number beside each name when entering the draw. Winners meet in the final; there is no third-place match on this sheet. If a player must be replaced before the semi-finals, the replacement inherits the seed slot, not a new draw.'),
  prompts: twoPrompts(
    'Check that semi-final seed pairs sum to 5 (1+4 and 2+3); any other pairing means the draw was seeded wrong.',
    'Record seeds next to names so a stand-in player cannot quietly take a stronger slot.',
  ),
  activity: { type: 'bracket', players: 4, format: 'seeded-single-elimination', seeded: true, byes: 0, matchCount: 3, sections: bracketSections(['Semi-finals · seeded pairings', 2, ['Seed 1 vs Seed 4', 'Seed 2 vs Seed 3']], ['Final', 1, ['Winners of the semi-finals']]) },
  verification: { kind: 'bracket', format: 'seeded-single-elimination', players: 4, byes: 0, matchCount: 3, seeded: true },
});
spec('T06-12', {
  summary: 'An eight-player seeded bracket with printed seed lines (1 vs 8 through 2 vs 7) and three matches on the road to the final.',
  instructions: stdInstructions('Eight seeded players. First-round pairings are printed from the seeds: 1 vs 8, 4 vs 5, 3 vs 6, 2 vs 7, arranged so the top two seeds can only meet in the final.', 'Enter each player with their seed number. Semi-final winners feed the final in bracket order (winner of match 1 vs winner of match 2; winner of match 3 vs winner of match 4). No reseeding between rounds.'),
  prompts: twoPrompts(
    'Every first-round pair sums to 9; use that check before play starts, not after a mis-seeded match is lost.',
    'Write seeds beside names in the semi-final and final lines too, so the paper trail shows who was favoured by the draw.',
  ),
  activity: { type: 'bracket', players: 8, format: 'seeded-single-elimination', seeded: true, byes: 0, matchCount: 7, sections: bracketSections(['Quarter-finals · seeded pairings', 4, ['Seed 1 vs Seed 8', 'Seed 4 vs Seed 5', 'Seed 3 vs Seed 6', 'Seed 2 vs Seed 7']], ['Semi-finals', 2, ['Winner QF1 vs Winner QF2', 'Winner QF3 vs Winner QF4']], ['Final', 1]) },
  verification: { kind: 'bracket', format: 'seeded-single-elimination', players: 8, byes: 0, matchCount: 7, seeded: true },
});
spec('T06-13', {
  summary: 'A four-team consolation bracket: semi-finals, a championship final, and a third-place match so every team plays at least twice.',
  instructions: stdInstructions('Four teams. Semi-final losers drop into the consolation match for third place instead of leaving after one game.', 'Play the final and the consolation match in the order the host announces; neither counts toward the other. The champion is the final winner and third place belongs to the consolation winner. A team that cannot return for the consolation match forfeits third place by agreement, recorded in the margin.'),
  prompts: twoPrompts(
    'Write semi-final losers into the consolation line immediately; reconstructing them later is where third-place matches get lost.',
    'Count four matches: two semi-finals, the final, and the consolation match.',
  ),
  activity: { type: 'bracket', players: 4, format: 'consolation', byes: 0, matchCount: 4, sections: bracketSections(['Semi-finals', 2], ['Final', 1], ['Consolation · third place', 1, ['Semi-final losers']]) },
  verification: { kind: 'bracket', format: 'consolation', players: 4, byes: 0, matchCount: 4 },
});
spec('T06-14', {
  summary: 'An eight-team consolation bracket: quarter-final losers play a full second bracket for fifth place alongside the title path.',
  instructions: stdInstructions('Eight teams. Semi-final losers drop into the consolation match for third place instead of finishing after their semi-final.', 'Quarter-final losers finish after the quarter-finals unless the host agrees extra placement matches in the margin. Keep the final and the consolation match on separate lines so a score is never written in the wrong match. Every team is guaranteed at least one match, and semi-finalists are guaranteed two.'),
  prompts: ['Copy each quarter-final loser into the consolation lines before the next match starts.', 'Audit the eight matches at the end: four quarter-finals, two semi-finals, the final, and one consolation decider.'].map(t => t),
  activity: { type: 'bracket', players: 8, format: 'consolation', byes: 0, matchCount: 8, sections: bracketSections(['Quarter-finals', 4], ['Semi-finals', 2], ['Final', 1], ['Consolation decider · third place', 1, ['Semi-final losers (or consolation final)']]) },
  verification: { kind: 'bracket', format: 'consolation', players: 8, byes: 0, matchCount: 8 },
});
spec('T06-15', {
  summary: 'A four-player double-elimination bracket: one loss sends a player to the losers bracket, and the grand final may need a reset match.',
  instructions: stdInstructions('Four players, double elimination. A loss moves a player into the losers bracket rather than out of the event; a second loss eliminates them.', 'The winners-bracket champion reaches the grand final undefeated. If the losers-bracket champion wins the grand final, play the printed reset match as the true final. Record which bracket each match belongs to before writing names, because the same two players can meet twice.'),
  prompts: twoPrompts(
    'Label every line WB or LB as you fill it; an unlabelled winner is how double-elimination sheets become unreadable.',
    'Count the guaranteed matches: six, plus one reset match only if the losers-bracket champion wins the grand final.',
  ),
  activity: { type: 'bracket', players: 4, format: 'double-elimination', byes: 0, matchCount: 6, sections: bracketSections(['Winners bracket · round 1', 2, ['WB match 1', 'WB match 2']], ['Winners final', 1], ['Losers bracket · round 1', 1, ['Losers of WB match 1 and 2']], ['Losers final', 1, ['Loser of winners final vs LB round 1 winner']], ['Grand final (+ reset if needed)', 2, ['Winners champion vs losers champion', 'Reset · only if losers champion won']]) },
  verification: { kind: 'bracket', format: 'double-elimination', players: 4, byes: 0, matchCount: 6, conditionalReset: true },
});
spec('T06-16', {
  summary: 'An eight-player double-elimination bracket with winners and losers paths for fourteen guaranteed matches, plus a conditional reset final.',
  instructions: stdInstructions('Eight players, double elimination. The winners bracket runs quarter-finals, semi-finals and a winners final; losers drop into a parallel losers bracket with its own rounds.', 'Losers-bracket rounds alternate: losers of winners round 1 play each other, then meet winners-bracket round 2 losers, and so on. The losers champion meets the winners champion in the grand final, with a reset match only if the losers champion wins it. This format needs time for up to fifteen matches; announce that before play.'),
  prompts: twoPrompts(
    'Keep a running WB/LB label on every result; with fourteen matches, memory alone will mix the brackets up.',
    'Rehearse the flow before play: 7 winners-bracket matches, 6 losers-bracket matches, then the grand final.',
  ),
  activity: { type: 'bracket', players: 8, format: 'double-elimination', byes: 0, matchCount: 14, sections: bracketSections(['Winners · quarter-finals', 4], ['Winners · semi-finals', 2], ['Winners final', 1], ['Losers · round 1', 2, ['Losers of QF 1&2', 'Losers of QF 3&4']], ['Losers · rounds 2–3', 3, ['LB winners vs WB semi losers', 'LB winners vs WB semi losers', 'Losers round 3']], ['Losers final + grand final', 3, ['Losers final', 'Grand final', 'Reset · only if losers champion won the grand final']]) },
  verification: { kind: 'bracket', format: 'double-elimination', players: 8, byes: 0, matchCount: 14, conditionalReset: true },
});
spec('T06-17', {
  summary: 'A two-pool crossover finals bracket: two pools of four play round robins, pool winners and runners-up cross over in semi-finals.',
  instructions: stdInstructions('Eight teams in two pools of four (Pool A and Pool B). Each pool plays a full round robin of six matches; the top two from each pool cross over in the semi-finals (A1 vs B2, B1 vs A2).', 'Pool matches are listed by pairing so no fixture is invented mid-event. Rank each pool by wins, then the group’s agreed tie-break written in the margin. Semi-final winners play the final; semi-final losers may play a third-place match if the host prints time for it in the margin.'),
  prompts: twoPrompts(
    'Finish all twelve pool matches before writing any semi-final line; crossover places depend on final pool standings.',
    'Check the crossover labels twice: A1 meets B2 and B1 meets A2, never two teams from the same pool.',
  ),
  activity: { type: 'bracket', players: 8, format: 'pool-crossover-finals', byes: 0, matchCount: 16, sections: bracketSections(['Pool A · round robin', 6, ['A1 vs A2', 'A3 vs A4', 'A1 vs A3', 'A2 vs A4', 'A1 vs A4', 'A2 vs A3']], ['Pool B · round robin', 6, ['B1 vs B2', 'B3 vs B4', 'B1 vs B3', 'B2 vs B4', 'B1 vs B4', 'B2 vs B3']], ['Semi-finals · crossover', 2, ['A1 vs B2', 'B1 vs A2']], ['Final and third place', 2, ['Semi-final winners', 'Semi-final losers']]) },
  verification: { kind: 'bracket', format: 'pool-crossover-finals', players: 8, byes: 0, matchCount: 16, poolSize: 4, pools: 2 },
});
spec('T06-18', {
  summary: 'A best-of-three match bracket for eight players: every tie is first to two games, with space to record each game score.',
  instructions: stdInstructions('Eight players; every match is best of three games (first to two). Record each game score in the Winner / score column as games won, for example 2–1, so a later reader can see whether a third game was needed.', 'A player who wins the first two games wins the match 2–0 and the slot is closed. If a game is drawn under the game’s rules, replay it and note the replay; the match still ends at two game wins.'),
  prompts: twoPrompts(
    'Write game scores, not only the match winner; 2–1 and 2–0 tell very different stories about a bracket.',
    'Stop each match at two game wins: eight matches, seven match slots, and no match needs a fourth game.',
  ),
  activity: { type: 'bracket', players: 8, format: 'best-of-three', byes: 0, matchCount: 7, sections: bracketSections(['Quarter-finals · best of three', 4], ['Semi-finals · best of three', 2], ['Final · best of three', 1]) },
  verification: { kind: 'bracket', format: 'best-of-three', players: 8, byes: 0, matchCount: 7, gamesNeeded: 2 },
});
spec('T06-19', {
  summary: 'A timed bracket for eight players with court-and-clock slots printed on every match line, so a host can run three rounds back to back.',
  instructions: stdInstructions('Eight players with printed time slots: quarter-finals on two courts, then semi-finals and the final. Each match line carries its court and start time; write the actual finish time beside it when the match ends.', 'If a match overruns, the next slot on that court starts late — note the revised start rather than squeezing the following match. Announce a per-match time limit with the tie rule before the first match so an unfinished match has an agreed ending.'),
  prompts: twoPrompts(
    'Keep one court’s column of slots in order; a missing finish time is usually the first sign the schedule has slipped.',
    'Count seven matches across three rounds: four quarter-finals, two semi-finals, one final.',
  ),
  activity: { type: 'bracket', players: 8, format: 'timed', byes: 0, matchCount: 7, sections: bracketSections(['Quarter-finals · timed slots', 4, ['09:00 · Court 1', '09:00 · Court 2', '09:45 · Court 1', '09:45 · Court 2']], ['Semi-finals · timed slots', 2, ['10:30 · Court 1', '10:30 · Court 2']], ['Final · timed slot', 1, ['11:15 · Court 1']]) },
  verification: { kind: 'bracket', format: 'timed', players: 8, byes: 0, matchCount: 7 },
});
spec('T06-20', {
  summary: 'A host bracket-verification worksheet for a twelve-player draw: the host audits byes, pairings and match counts before anyone plays.',
  instructions: 'Use this sheet before a twelve-player single-elimination event starts. Work through the Draw check section with a pencil: confirm the field size fills a sixteen-place bracket with exactly four byes, then audit every pairing line against standard seeding (pair sums). Next, run the Match audit section: for each round, count the printed match slots and tick them against the expected totals (4 + 4 + 2 + 1 = 11). Only when every check row is ticked should names be written onto the bracket sheet. If any check fails, fix the draw now, while correcting it costs nothing.',
  prompts: [
    'Do the audit with the bracket in front of you and tick each row only after comparing it to the printed lines.',
    'A correct twelve-player draw has four byes, eleven matches, and no seed meeting a higher seed than the seeding table allows.',
    'Sign and date the host line at the bottom only after the final check row is ticked; record any correction made during the audit.',
  ],
  activity: form(
    F('Draw check', ['Check', 'Expected', 'Tick / fix'], 4, ['Field fills 16 places', 'Byes = 16 − 12 = 4', 'Seeds 1–4 receive byes', 'Every pair sums correctly']),
    F('Match audit', ['Round', 'Slots on bracket', 'Tick'], 4, ['First round', 'Second round', 'Semi-finals', 'Final']),
    F('Host sign-off', ['Corrections made', 'Host initials and date'], 1),
  ),
  verification: { kind: 'host-checks', players: 12, byes: 4, matchCount: 11, rounds: [4, 4, 2, 1] },
});

// ================= T07 Round Robin Schedules (slots 03-20) =================
const rrInstructions = (what, extra) => `${what} Assign the printed labels to players or teams before play and write the mapping in the margin. Agree on game, scoring, ties and time limits before starting. Matches in the same round involve disjoint participants, so they may run in parallel where equipment allows; rounds must be played in order. Record results without changing later pairings. ${extra}`;
const rrSpec = (slotId, labels, summary, instructions, prompts, activityExtra = {}, verificationExtra = {}) => spec(slotId, {
  summary, instructions: rrInstructions(instructions.summaryPart, instructions.extra), prompts,
  activity: rrActivity(labels, activityExtra),
  verification: { kind: 'round-robin', double: Boolean(activityExtra.doubleRoundRobin), pairs: rrPairs(labels).length, rounds: circleRounds(labels).length, ...verificationExtra },
});
const letters = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));

rrSpec('T07-03', letters(5),
  'A five-participant single round robin over five rounds: every pair meets once, with one participant resting each round.',
  { summaryPart: 'Five participants, ten matches. With an odd field, one participant rests in each round and the Resting column names them.', extra: 'Standings and tie-breaks are not pre-decided by this sheet; agree them before round 1.' },
  ['Write the label-to-name mapping at the top; with five players, one wrong label corrupts every later round.',
   'Before each round, read the Resting column aloud so the resting participant knows their round is a bye, not a mistake.',
   'After round 5, count ten results: five participants times four matches divided by two.']);
rrSpec('T07-04', letters(6),
  'A six-participant single round robin: five rounds of three simultaneous matches, fifteen fixtures in all, nobody rests.',
  { summaryPart: 'Six participants, fifteen matches, three matches in every round. With an even field nobody rests, so all six labels appear in each round.', extra: 'If only fewer than three courts or devices are available, play the round’s matches in order; the pairings do not change.' },
  ['Check each round uses all six labels exactly once before play starts.',
   'A postponed match keeps its printed round slot; do not fold it into a later round, or the rested-pairing logic breaks.',
   'At the end, fifteen results should be recorded: 6 × 5 ÷ 2 = 15.']);
rrSpec('T07-05', letters(7),
  'A seven-participant single round robin over seven rounds: twenty-one matches with one resting participant per round.',
  { summaryPart: 'Seven participants, twenty-one matches. One participant rests each round, and across the schedule everyone rests exactly once.', extra: 'Seven rounds is a long event; agree a stopping rule (finish the round in play, or stop between rounds) before starting.' },
  ['Tick each participant’s rest round as it passes; after seven rounds every label should rest exactly once.',
   'Use the same rest player as scorekeeper or referee during their bye round, by agreement.',
   'Count results at the end: 7 × 6 ÷ 2 = 21 matches.']);
rrSpec('T07-06', letters(8),
  'An eight-participant single round robin: seven rounds of four parallel matches, twenty-eight fixtures, no rests.',
  { summaryPart: 'Eight participants, twenty-eight matches, four matches per round. The schedule prints in two columns so the whole event fits one sheet.', extra: 'With four simultaneous matches, agree a shared time limit per match so rounds stay in step.' },
  ['Read down the left column of rounds first, then the right; round numbers, not position, define the order.',
   'Before round 1, confirm each participant appears exactly once in every round.',
   'Twenty-eight results complete the schedule: 8 × 7 ÷ 2 = 28.']);
rrSpec('T07-07', letters(9),
  'A nine-participant single round robin: nine rounds, thirty-six matches, one rest per round across a full rotation.',
  { summaryPart: 'Nine participants, thirty-six matches. One participant rests each round; over nine rounds each rests exactly once.', extra: 'This is the longest single round robin on one sheet: plan breaks between rounds and write the agreed stopping rule in the margin.' },
  ['Use the rest round to rotate hosts, referees or scorekeepers so resting feels like a role, not an exclusion.',
   'Check pair uniqueness round by round: no pairing may repeat anywhere in the thirty-six.',
   'Final audit: thirty-six results, each participant played eight matches.']);
rrSpec('T07-08', letters(10),
  'A ten-participant single round robin: nine rounds of five matches, forty-five fixtures, printed in two columns for one-page printing.',
  { summaryPart: 'Ten participants, forty-five matches, five matches per round and nobody rests. Rounds print in two columns to keep the sheet to one page.', extra: 'With five parallel matches, appoint one results collector so scores are not lost between tables.' },
  ['Follow the round numbers across both columns; the right-hand column continues, not restarts, at round 6.',
   'Before play, verify each round lists all ten labels once: that single check prevents most schedule errors.',
   'Close-out count: forty-five results, each participant played nine matches (10 × 9 ÷ 2).']);

spec('T07-09', {
  summary: 'A three-participant double round robin: two full legs over six rounds, so every pair meets twice, once in each leg.',
  instructions: rrInstructions('Three participants play each pair twice: a first leg of three rounds, then a mirrored second leg.', 'The second leg reverses the printed order of each pair. Compare the legs separately as well as combined, and agree before play whether the title uses all six matches or the better leg.'),
  prompts: ['Play the whole first leg before anyone calls the second leg a rematch; the schedule already contains it.',
    'Mark leg 1 and leg 2 results in the same column but note the leg in the margin when a pair meets again.',
    'Six matches in total: three pairs, twice each.'],
  activity: { type: 'round-robin', participants: letters(3), doubleRoundRobin: true, rounds: [...circleRounds(letters(3)), ...mirrorRounds(circleRounds(letters(3)))] },
  verification: { kind: 'round-robin', double: true, pairs: 3, rounds: 6 },
});
spec('T07-10', {
  summary: 'A four-participant double round robin over six rounds: twelve matches, every pair meeting once per leg.',
  instructions: rrInstructions('Four participants, two legs of three rounds each: twelve matches in total, two matches per round.', 'The second leg mirrors the first with pair order reversed. If legs are scored separately, keep two standings; if combined, every participant plays six matches. Agree which before round 1 and write it in the margin.'),
  prompts: ['After round 3 the first leg is complete: pause and check that all six pairings were played exactly once.',
    'In leg 2, resist the urge to “fix” pairings for rivalry; the mirror is the fairness mechanism.',
    'Final count: twelve results, six matches per participant.'],
  activity: { type: 'round-robin', participants: letters(4), doubleRoundRobin: true, rounds: [...circleRounds(letters(4)), ...mirrorRounds(circleRounds(letters(4)))] },
  verification: { kind: 'round-robin', double: true, pairs: 6, rounds: 6 },
});
spec('T07-11', {
  summary: 'A five-participant double round robin: ten rounds and twenty matches, with each pair meeting once in each leg.',
  instructions: rrInstructions('Five participants play a double round robin: two legs of five rounds, twenty matches overall, one resting participant per round.', 'With an odd field the rest rotates through every participant in each leg. Agree whether the event is judged on the combined table or on consistency across both legs, and record the decision before the first match.'),
  prompts: ['Track rests per leg: everyone rests once in leg 1 and once in leg 2.',
    'A shared stopping rule matters at this length; write it down before round 1.',
    'Audit at the close: twenty results, eight matches per participant.'],
  activity: { type: 'round-robin', participants: letters(5), doubleRoundRobin: true, rounds: [...circleRounds(letters(5)), ...mirrorRounds(circleRounds(letters(5)))] },
  verification: { kind: 'round-robin', double: true, pairs: 10, rounds: 10 },
});
spec('T07-12', {
  summary: 'A six-participant double round robin: ten rounds, thirty matches, and a mirrored second leg for a balanced home-and-away feel.',
  instructions: rrInstructions('Six participants, two legs of five rounds: thirty matches, three per round, nobody rests.', 'The second leg mirrors the first. Thirty matches is a full season format; hosts should announce the per-round time limit and the rain-check rule (postponed matches keep their printed round) before play.'),
  prompts: ['Split the sheet’s rounds at the leg boundary after round 5 and check fifteen results before leg 2 begins.',
    'Keep a single results collector across all ten rounds so the combined table stays trustworthy.',
    'Close-out: thirty results, ten matches per participant.'],
  activity: { type: 'round-robin', participants: letters(6), doubleRoundRobin: true, rounds: [...circleRounds(letters(6)), ...mirrorRounds(circleRounds(letters(6)))] },
  verification: { kind: 'round-robin', double: true, pairs: 15, rounds: 10 },
});
rrSpec('T07-13', letters(4),
  'A two-court, four-participant round robin: every round fills both courts, three rounds, six matches, no waiting.',
  { summaryPart: 'Four participants and two courts: both courts are busy in every round, so the event runs three rounds back to back with no idle participant.', extra: 'Winners do not stay on; courts rotate by the printed pairings, not by challenge rules.' },
  ['Assign the two courts before round 1 and reassign by pairing each round, never by who won.',
   'Three rounds × two courts = six matches; count drawn results per court as the check.',
   'Agree the court time limit before play so the two courts finish rounds together.'],
  { courts: 2 });
rrSpec('T07-14', letters(6),
  'A two-court, six-participant schedule: five rounds on two courts, with the third match of each round following on a freed court.',
  { summaryPart: 'Six participants, two courts, five rounds of three matches. Each round needs two court slots: two matches start together and the third starts on the first free court.', extra: 'Participants resting in the first slot of a round have the longest wait, so rotate which match goes third each round by the printed match order.' },
  ['Write the court order for matches 1–3 beside each round before play; improvising the order mid-round breeds disputes.',
   'Fifteen matches across five rounds: each participant plays five matches and rests five court-slots.',
   'Keep one shared clock for both courts so “first free court” is objective.'],
  { courts: 2 });
rrSpec('T07-15', letters(8),
  'A two-court, eight-participant schedule: seven rounds, four matches per round played as two waves on two courts.',
  { summaryPart: 'Eight participants on two courts: each of the seven rounds holds four matches, played as two waves of two simultaneous matches.', extra: 'A participant’s wave can change between rounds; announce waves with the round pairings so nobody warms up for the wrong slot.' },
  ['Label waves 1 and 2 for every round in the margin before play starts.',
   'Twenty-eight matches on two courts means fourteen court-times; use that to estimate the event length honestly.',
   'Results collector matters even more here: chase wave results before the next wave starts.'],
  { courts: 2 });
rrSpec('T07-16', letters(6),
  'A three-court, six-participant round robin: all three courts busy every round, five rounds, fifteen matches, nobody waits.',
  { summaryPart: 'Six participants and three courts: the three matches of each round run simultaneously, so five rounds complete with no resting slots at all.', extra: 'Synchronised rounds need a common time limit; agree it in advance and appoint a timekeeper who is not playing.' },
  ['Number the courts 1–3 before round 1 and keep participants moving by pairing, not by winner-stays-on.',
   'Fifteen matches, three per round, five rounds: the arithmetic check for a complete sheet.',
   'If a court match overruns, the round waits for it; note the agreed overrun rule before play.'],
  { courts: 3 });
{
  const poolA = ['A1', 'A2', 'A3', 'A4'], poolB = ['B1', 'B2', 'B3', 'B4'];
  const poolRounds = circleRounds(poolA).map((round, i) => [...round, ...circleRounds(poolB)[i]]);
  spec('T07-17', {
    summary: 'Two pools of four on one schedule sheet: each pool plays its own three-round round robin before any crossover is discussed.',
    instructions: rrInstructions('Eight participants split into Pool A (A1–A4) and Pool B (B1–B4). The three rounds interleave both pools so pool matches run in parallel on shared tables.', 'No pairings cross pools on this sheet. Rank each pool separately by wins, then the agreed tie-break; only then may pool winners and runners-up be crossed over in a separate final, if the host has planned one.'),
    prompts: ['Keep pool standings in two separate lists; a combined table would reward the weaker pool’s schedule.',
      'Twelve pool matches in total: six per pool, three rounds each.',
      'Write the crossover plan (A1 vs B2, B1 vs A2) in the margin only after both pools are complete.'],
    activity: { type: 'round-robin', participants: [...poolA, ...poolB], courts: 4, pools: [{ name: 'Pool A', participants: poolA }, { name: 'Pool B', participants: poolB }], rounds: poolRounds },
    verification: { kind: 'round-robin', double: false, pairs: 12, rounds: 3, pools: [{ name: 'Pool A', participants: poolA }, { name: 'Pool B', participants: poolB }] },
  });
}
{
  const labels6 = letters(6);
  const pairs6 = rrPairs(labels6);
  spec('T07-18', {
    summary: 'A six-participant round-robin schedule with a wins-draws-losses standings table printed beneath the fixtures.',
    instructions: rrInstructions('Six participants play a single round robin (fifteen matches), then the standings table converts results to the agreed points scheme.', 'Write the points scheme (for example 3 for a win, 1 for a draw, 0 for a loss, or 2/1/0) at the top before round 1. After each round update only the participants who played. At the close, check that total wins equal total losses and every participant’s played column shows five matches. Tie-breaks are not printed on the sheet: agree and record them in the margin before play.'),
    prompts: ['Update standings after each round, not at the end; a running table catches a mis-recorded result while witnesses remember it.',
      'Audit column sums before declaring final places: points totals must reconcile with the fifteen results.',
      'If two participants tie on points, use the margin tie-break already agreed, not a rule invented at the finish.'],
    activity: form(
      F('Fixtures · rounds 1–3', ['Round', 'Match', 'Result'], 8, pairs6.slice(0, 8).map(([a, b]) => `${a} vs ${b}`)),
      F('Fixtures · rounds 4–5', ['Round', 'Match', 'Result'], 7, pairs6.slice(8).map(([a, b]) => `${a} vs ${b}`)),
      F('Standings', ['Participant', 'Played', 'Won', 'Drawn', 'Lost', 'Points'], 6, labels6),
    ),
    verification: { kind: 'standings-schedule', participants: labels6, pairs: pairs6.map(([a, b]) => [a, b]), pointsSchemes: ['3-1-0', '2-1-0'] },
  });
  spec('T07-19', {
    summary: 'A head-to-head tie-break record for a five-participant league: fixtures, the tied pair’s direct match, and the steps that separate them.',
    instructions: 'Five participants play a single round robin (ten matches). The fixture section is split so the sheet stays readable. If the final standings tie two or more participants on points, work the Tie-break record in order: step 1 compares points earned in matches among the tied participants only (head-to-head), step 2 compares overall points difference in match scores if the game produces them, step 3 is a play-off round agreed before the event. Copy the exact results used into the record rows so the decision can be audited. A tie-break is never applied to participants separated by points.',
    prompts: ['Compute the head-to-head mini-table from the tied participants’ matches only; overall results must not leak into step 1.',
      'Write the figures for each step even when step 1 settles it, marking later steps “not needed”.',
      'Agree all three steps before round 1 and write them at the top of the sheet.'],
    activity: form(
      F('Fixtures · first five matches', ['Match', 'Result'], 5, pairs6.slice(0, 0).concat(rrPairs(letters(5)).slice(0, 5)).map(([a, b]) => `${a} vs ${b}`)),
      F('Fixtures · final five matches', ['Match', 'Result'], 5, rrPairs(letters(5)).slice(5).map(([a, b]) => `${a} vs ${b}`)),
      F('Tie-break record', ['Step', 'Figures compared', 'Outcome'], 3, ['1 · head-to-head points', '2 · score difference', '3 · play-off round']),
    ),
    verification: { kind: 'tiebreak-record', participants: letters(5), pairs: rrPairs(letters(5)).map(([a, b]) => [a, b]), steps: 3 },
  });
}
spec('T07-20', {
  summary: 'A schedule fairness review checklist: the host audits pairings, rests, court balance and tie-breaks before the first match is played.',
  instructions: 'Use this sheet to review a round-robin schedule before the event, not after a dispute. Work through the Pairing audit row by row against the schedule in use: confirm every pair meets the planned number of times, counts each participant’s matches and rests, and checks that no participant rests twice before everyone has rested once (odd fields). Then complete the fairness review: rests and court waves rotate, the tie-break is written down, and a postponement rule exists. Any row that fails is fixed on the schedule first; only then is the event announced.',
  prompts: ['Audit with the printed schedule in hand and tick each row only after counting, not after glancing.',
      'Unequal rests are the most common hidden unfairness in odd-sized fields; count them explicitly.',
      'Record corrections in the Fix column beside the failed check, so the final schedule is the audited one.'],
  activity: form(
    F('Pairing audit', ['Check', 'Count found', 'Tick / fix'], 5, ['Every pair meets as planned', 'Matches per participant equal', 'Rests per participant equal', 'No repeat pairing', 'Rounds in printed order']),
    F('Fairness review', ['Check', 'Yes / fix', 'Note'], 5, ['Tie-break written down', 'Postponement rule agreed', 'Court waves rotated', 'Time limit announced', 'Results collector named']),
  ),
  verification: { kind: 'fairness-checks', checks: 10 },
});

// ================= T08 Dice & Roll-and-Write Games (slots 09-20) =================
spec('T08-09', {
  summary: 'A push-or-stop dice game over eight turns each: keep rolling into the turn pile or bank it, but snake eyes busts the pile.',
  instructions: 'Two players, two dice. On your turn, roll both dice and add the sum to your turn pile, then choose: roll again to grow the pile, or stop and bank the pile into your score. Rolling doubles busts the turn: the pile is lost and nothing is banked. You may bank after any roll, including the first. Play eight turns each; the higher banked total wins, and equal totals tie. There is no catch-up roll after a bust: the turn simply ends.',
  prompts: ['Say your bank-or-roll decision out loud before touching the dice again; a decision made mid-reach does not count.',
    'Circle a bust the moment doubles fall, then clear the pile column so the next turn starts visibly empty.',
    'Eight turns each is the whole game: count turn labels before the final bank.'],
  activity: form(
    F('Eight turns each', ['Turn', 'A rolls and decision', 'A banked total', 'B rolls and decision', 'B banked total'], 8, numbered(8)),
    F('Finish', ['A final banked', 'B final banked', 'Result'], 1),
  ),
  verification: { kind: 'dice-turns', players: 2, turnsEach: 8, bustRule: 'doubles-lose-pile' },
});
spec('T08-10', {
  summary: 'A two-dice path-movement race across a 24-space track: move by the dice sum, with exact-finish and bounce-back rules at the far end.',
  instructions: 'Two players share the track spaces 1–24. On a turn roll two dice and move your counter forward by the sum. Overshooting space 24 bounces back: move to 24, then step backward by the overshoot, so the counter ends inside the track. Landing exactly on 24 finishes and wins immediately. Landing on a space your opponent occupies sends the opponent back to the start, unless that space is a printed safe space (1 and 12). Play at most ten turns each; if nobody finishes exactly, the counter on the higher space wins.',
  prompts: ['Count moves out loud space by space; two-dice sums are mis-added most often at the bounce-back end.',
    'Mark safe spaces 1 and 12 on the track before play so a capture dispute never hinges on memory.',
    'If a counter is sent back to start, move it physically before the next roll, not at the end of the round.'],
  activity: form(
    F('Track · write the route 1–24', ['Spaces 1–6', 'Spaces 7–12', 'Spaces 13–18', 'Spaces 19–24'], 1),
    F('Ten turns each', ['Turn', 'A sum and lands on', 'B sum and lands on'], 10, numbered(10)),
  ),
  verification: { kind: 'dice-path', trackSpaces: 24, turnsEach: 10, dice: 2, safeSpaces: [1, 12], exactFinish: true },
});
spec('T08-11', {
  summary: 'A roll-and-mark coordinate game on a 6×6 grid: two dice name a column and row, and the first player to mark five in a line wins.',
  instructions: 'Two players share the 6×6 grid. Each turn roll two dice: the first die picks the column (1 = A … 6 = F), the second picks the row (1–6). Mark the cell with your symbol (X or O). If the cell is already marked by either player, the mark goes to the next unmarked cell to the right in the same row (wrapping to the next row), and the shift is noted in the turn log. Five of your symbols in a row, column or diagonal wins immediately. Play at most nine turns per player on the log; if nobody completes five, the player with more marked cells wins.',
  prompts: ['Read coordinates as letter-then-number (C4) before marking; swapped dice are the classic error in this game.',
    'When a shift happens, write the final cell in the log so both players agree where the mark went.',
    'Check diagonals after every mark: five-in-a-row usually ends on a diagonal nobody was watching.'],
  activity: form(
    F('6×6 coordinate grid', ['A', 'B', 'C', 'D', 'E', 'F'], 6, numbered(6)),
    F('Nine turns each', ['Turn', 'Die 1 → column', 'Die 2 → row', 'Final cell marked'], 9, numbered(9)),
  ),
  verification: { kind: 'dice-coordinates', grid: 6, turnsEach: 9, winLength: 5 },
});
spec('T08-12', {
  summary: 'A roll-and-build shape game: dice rolls place the five squares of a pentomino on a 5×5 board, one racing shape at a time.',
  instructions: 'Each player builds the same pentomino shape (the five cells listed in the recipe) on their own half of the 5×5 grid. Roll one die: the result names the next cell to fill from the recipe list, in order. If you roll a number whose cell is already filled, the roll is spent and nothing is placed — that risk is the game. First to fill all five recipe cells wins; if both finish on the same turn count, the player who needed fewer rolls wins. Play at most twelve rolls each on the log.',
  prompts: ['Tick recipe cells off in the log as they fill; an unticked filled cell gets rolled for twice.',
    'The recipe order is fixed: you may not place a later cell early even if you roll its number.',
    'Colour or initial your five cells so a finished shape can be verified at a glance.'],
  activity: form(
    F('Pentomino board · your five recipe cells', ['A', 'B', 'C', 'D', 'E'], 5, numbered(5)),
    F('Recipe and up to twelve rolls', ['Roll', 'Die', 'Cell filled / spent', 'Recipe progress'], 8, numbered(8)),
  ),
  verification: { kind: 'dice-shape', pentomino: [[2, 0], [2, 1], [2, 2], [2, 3], [3, 3]], maxRolls: 12 },
});
spec('T08-13', {
  summary: 'A roll-to-complete-the-sequence race: sums from 2 to 12 must fall in order, and twelve turns each may not be enough for everyone.',
  instructions: 'Two players race to complete the sequence 2, 3, 4 … 12 in order. Roll two dice per turn. If the sum equals your next needed number, tick it and advance; any other sum is recorded and wasted. The first player to tick 12 wins immediately. If neither completes the sequence in twelve turns each, the player who ticked more numbers wins; if tied, the player whose next needed number is smaller wins (they have more of the sequence done).',
  prompts: ['Write your next needed number at the top of your column each turn so a wasted roll is obviously wasted.',
    'Call the needed number before rolling; rolling first and hunting for a match afterwards is not allowed.',
    'When a player completes the sequence mid-round, stop immediately: the win is theirs, not shared.'],
  activity: form(
    F('Sequence 2 → 12', ['Needed', 'A tick / wasted sum', 'B tick / wasted sum'], 10, numbered(10, '', 2)),
    F('Final numbers 11–12 and finish', ['Needed', 'A tick / wasted sum', 'B tick / wasted sum', 'Result'], 2, ['11', '12']),
  ),
  verification: { kind: 'dice-sequence', sequence: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], turnsEach: 12 },
});
spec('T08-14', {
  summary: 'An odd-even prediction game over ten rounds: call the parity before rolling two dice, and score only the rounds you call correctly.',
  instructions: 'Two players, ten rounds. Before each round both players secretly write ODD or EVEN (or reveal simultaneously): the bet is on the sum of two dice together. Roll, total the dice, and circle correct predictions. A correct call scores 1 point; there is no bonus for margin. After ten rounds the higher score wins. Ties are possible and stand as draws unless the group agreed before play that a sudden-death round breaks them, recorded in the Finish row.',
  prompts: ['Write predictions before the dice are touched; a prediction changed after seeing a die voids the round.',
    'Reveal predictions together on the count of three so neither player anchors on the other.',
    'Sum aloud (4 + 3 = 7, odd) before circling anything: parity errors hide in fast addition.'],
  activity: form(
    F('Ten rounds', ['Round', 'A calls odd/even', 'Dice and sum', 'B calls odd/even', 'Points A / B'], 10, numbered(10)),
    F('Finish', ['A correct calls', 'B correct calls', 'Result'], 1),
  ),
  verification: { kind: 'dice-prediction', rounds: 10, dice: 2 },
});
spec('T08-15', {
  summary: 'A choose-a-scoring-row dice game: four target rows (5, 7, 9, 11), ten turns to fill three hits in a row you commit to each turn.',
  instructions: 'Four scoring rows are printed in the log by their target sums: 5, 7, 9 and 11. Each turn, before rolling two dice, announce which row you are playing for and write it down. If your sum hits the chosen row’s target exactly, mark one hit in that row; otherwise the turn is spent. First player to collect three hits in a single row wins immediately. If nobody manages three-in-a-row in ten turns each, the player with the most hits in their best row wins, then the most hits overall.',
  prompts: ['Announce the row before rolling: switching rows after seeing the sum would make the game trivial.',
    'Keep a running hits tally per row in the margin: three-in-a-row ends the game the moment it happens.',
    'If a player changes rows mid-game, earlier hits stay banked in their rows; only the current turn’s row must be announced.'],
  activity: form(
    F('Ten turns each · choose a row first', ['Turn', 'A row chosen', 'A sum / hit?', 'B row chosen', 'B sum / hit?'], 10, numbered(10)),
    F('Row tallies and finish', ['Row', 'A hits', 'B hits'], 4, ['5', '7', '9', '11']),
  ),
  verification: { kind: 'dice-rows', rows: [5, 7, 9, 11], hitsToWin: 3, turnsEach: 10 },
});
spec('T08-16', {
  summary: 'A shared-pool dice draft: roll into a common pool, draft values into five scoring zones, and beat the table with the best set.',
  instructions: 'Two to four players share one pool. Each of the ten draft rounds, roll two dice and place both values in the shared pool. In turn order, players draft one pooled value each and write it into one of their five scoring zones; a value may only enter a zone once per zone. After ten rounds everyone has drafted according to the player count in use (announce the final number of rounds before play and cross out unused rows). Score zones at the end by the agreed zone rules written at the top (for example: a zone scores its values only if all five zones are filled). Highest zone total wins.',
  prompts: ['Agree zone scoring before the first draft; inventing zone rules after seeing everyone’s values invites disputes.',
    'Announce each draft aloud (“B takes the 6 into Zone 3”) so the pool contents stay public and trusted.',
    'Cross out draft rows you will not use for your player count before play, so the log matches the agreed length.'],
  activity: form(
    F('Draft rounds', ['Round', 'Pool rolled', 'Drafts taken (player: value → zone)'], 10, numbered(10)),
    F('Scoring zones', ['Zone', 'Values drafted', 'Zone score'], 5, numbered(5, 'Zone ')),
  ),
  verification: { kind: 'dice-draft', zones: 5, rounds: 10 },
});
spec('T08-17', {
  summary: 'A three-round arithmetic duel: roll two dice, combine them with the round’s operation, and answer before the opponent finishes writing.',
  instructions: 'Two players, three rounds. Each round has a printed operation: round 1 add the dice, round 2 multiply them, round 3 add then multiply by 2. Both players roll one die each (or share the two rolled dice, as agreed). Compute your own answer under the round operation and write it face-down or covered. Reveal together. A correct answer scores 1 point; if both are correct, the round is drawn and nobody scores. After three rounds the higher score wins; equal scores tie. Worked check: dice 4 and 3 in round 2 give 4 × 3 = 12.',
  prompts: ['Keep answers covered until the reveal; an uncovered answer poaches the opponent’s thinking time.',
    'Show the working (4 × 3 = 12), not only the answer: correct answers with wrong workings are challenged and rescored.',
    'Round 3’s operation is two steps: add first, then double the total, and write both steps.'],
  activity: form(
    F('Three-round duel', ['Round', 'Operation', 'A dice and working', 'B dice and working', 'Point to'], 3, ['1', '2', '3']),
    F('Finish', ['A points', 'B points', 'Result'], 1),
  ),
  verification: { kind: 'dice-arithmetic', rounds: 3, operations: ['add', 'multiply', 'add-then-double'], example: { dice: [4, 3], round2: 12 } },
});
spec('T08-18', {
  summary: 'A balanced dice score-table builder: count the 36 ways two dice can fall, turn them into chances, and use the table to set fair payouts.',
  instructions: 'Work through the eleven sums (2–12) before playing any dice game that pays out on sums. For each sum, count its combinations out of 36 (the answer key lists them for checking after you count). Write the count and the chance as a fraction over 36. Then set a payout for the sum your game uses: a fair payout is roughly 36 ÷ (number of ways) points per unit staked, rounded in the players’ favour and written in the last column. Check that your eleven counts sum to 36 before using the table; if they do not, recount the largest row first.',
  prompts: ['Count combinations systematically (first die 1–6 across the top) instead of guessing which sums are “common”.',
    'The middle sum 7 has six ways — the most of any row — and should be the hardest sum to profit from.',
    'Verify the column total is 36 before setting any payout; a table that does not sum to 36 will misprice every row.'],
  answers: ['Ways out of 36 for sums 2–12: 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1. Fair payout per unit ≈ 36 ÷ ways, rounded as agreed.'],
  activity: form(
    F('Two-dice sums · count the 36 outcomes', ['Sum', 'Ways out of 36', 'Chance', 'Fair payout'], 10, numbered(10, '', 2)),
    F('Final sum and check', ['Sum', 'Ways out of 36', 'Chance', 'Fair payout'], 1, ['12']),
  ),
  verification: { kind: 'dice-frequencies', sums: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ways: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1] },
});
spec('T08-19', {
  summary: 'A strategy-comparison sheet: play the same eight recorded turns under a cautious bank-early rule and a bold keep-rolling rule, then compare endings.',
  instructions: 'Use one set of recorded rolls for both strategies so the comparison is fair. Play eight turns: each turn note the dice rolled in the shared column. Strategy A (cautious) banks its turn pile after the first roll every turn. Strategy B (bold) rolls one extra time into the pile and must then bank, busting the pile on doubles. Run the same rolls through both columns turn by turn, then compare final banked totals. The better strategy for this set of rolls is whichever column ends higher; record the margin and one turn where the choice mattered most. Repeat with fresh rolls if the group wants a rematch comparison.',
  prompts: ['Rolls are written once and copied into both strategy columns; re-rolling for one strategy would rig the test.',
    'Mark the turn where the strategies diverged in score: that turn, not the final total, is the lesson.',
    'Eight turns is a small sample: note in the verdict whether the margin looks like luck or a real edge.'],
  activity: form(
    F('Same eight turns · two strategies', ['Turn', 'Shared rolls', 'A cautious banked', 'B bold banked'], 8, numbered(8)),
    F('Verdict', ['A final', 'B final', 'Turn that mattered'], 1),
  ),
  verification: { kind: 'dice-strategies', turns: 8, strategies: ['bank-after-first-roll', 'one-extra-roll-doubles-bust'] },
});
spec('T08-20', {
  summary: 'A design-and-test worksheet for your own dice rule: draft the rule, run six test rolls against it, and revise before anyone plays a full game.',
  instructions: 'Design one small dice rule (what to roll, what the numbers mean, what ends a turn). Write the rule in the draft section in words a new player could follow without asking you. Then test it: run six test rolls, applying your rule exactly as written each time, and log the outcome. After six tests, use the verdict row to keep, tweak or scrap the rule: if two testers would apply it differently, the wording — not the players — needs fixing. A rule that survives six logged tests with no invented exceptions is ready for a full game.',
  prompts: ['Write the rule before the first test roll; a rule edited during testing proves nothing about the original wording.',
    'Log surprising outcomes instead of re-rolling them away: surprises are exactly what playtesting is for.',
    'In the verdict, quote the rule as finally written so the sheet carries the tested version, not an earlier draft.'],
  activity: form(
    F('Rule draft', ['Dice used', 'What the numbers mean', 'What ends a turn'], 3, ['Dice', 'Meanings', 'Turn end']),
    F('Six test rolls', ['Test', 'Roll', 'Rule applied', 'Outcome'], 6, numbered(6)),
    F('Verdict', ['Keep / tweak / scrap', 'Rule as finally written'], 1),
  ),
  verification: { kind: 'dice-rule-design', tests: 6 },
});

// ================= T09 Cooperative Paper Games (slots 03-20) =================
const coopIntro = 'Play co-operatively: there is one shared success test and no individual winner. ';
spec('T09-03', {
  summary: 'A cooperative word web: six linked words must each connect to the last by a stated link type before the web is complete.',
  instructions: coopIntro + 'Start from the seed word written by the group. Each turn a player adds a word connected to any existing word, and states the link type (category, rhyme, association, opposite, or part-to-whole). Write the link type beside the word; a word without a stated link does not count. Complete six words to finish the web. If the group gets stuck for two turns, any player may add a “bridge” word with two stated links and the stuck counter resets. Finish by reading the web aloud as a chain of links.',
  prompts: ['Say the link type before writing the word, not after; post-hoc links are how webs quietly fall apart.',
    'A bridge word needs two stated links — point to both words it connects.',
    'Read the finished web as sentences (“seed → word because category…”) to check every link sounds true.'],
  activity: { type: 'form', sections: [
    F('Word web · seed word first', ['Word added', 'Links to', 'Link type'], 6, numbered(6)),
    F('Finish', ['Web complete? (6 linked words)', 'Favourite link and why'], 1),
  ] },
  verification: { kind: 'coop-list', entries: 6, linkTypes: ['category', 'rhyme', 'association', 'opposite', 'part-to-whole'] },
});
spec('T09-04', {
  summary: 'A describe-and-draw route game on a 5×5 map: one partner describes a route turn by turn, the other draws it blind, then they compare.',
  instructions: coopIntro + 'Label columns A–E and rows 1–5 and secretly mark the goal (for example E4) for the describer only. The describer gives one step at a time (“from B2, move right to C2”); the drawer marks each step without looking at the describer’s map. Blocked cells C3 and D3 are announced by the describer when approached. Six describer turns are printed in the log. Success is the drawn route reaching the goal without entering a blocked cell; compare maps afterwards and count correct steps before discussing what went wrong.',
  prompts: ['Agree step words (right, up, down, left) before play; “that way” is not a direction.',
    'The drawer repeats each instruction back before drawing it; hearing the repeat catches most mix-ups.',
    'Compare maps cell by cell at the end and score the route honestly: safe arrival, wrong turn, or blocked entry.'],
  activity: form(
    F('Shared 5×5 map', ['A', 'B', 'C', 'D', 'E'], 5),
    F('Six describer turns', ['Turn', 'Instruction given', 'Drawer repeat-back'], 6, numbered(6)),
  ),
  verification: { kind: 'coop-route', grid: 5, blocked: [[2, 2], [3, 2]], goal: [4, 3], turns: 6, route: [[1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3]] },
});
spec('T09-05', {
  summary: 'A shared map-repair challenge on a 6×6 grid: a barrier of six blocked cells cuts the map, and up to six repair tokens must reopen the route to F6.',
  instructions: coopIntro + 'Blocks are printed in the instructions: C1, C2, D3, D4, D5 and D6 form a barrier from the top edge to the bottom edge, so no side-stepping route from A1 to F6 exists. The group has up to six repair tokens. Each turn a player spends one token to clear one blocked cell. After each repair, test whether a route now exists; stop as soon as it does, spending only the tokens the route needs. Success is a continuous route using only unblocked cells, with every spent token logged. A single well-chosen breach can be enough — finding it is the puzzle.',
  prompts: ['Trace a pencil route on a corner of the sheet before spending tokens: the cheapest breach is found by looking, not by clearing.',
    'Name the cell aloud (“repairing D3”) before erasing it, so everyone tracks the token count.',
    'After repairs, walk the route finger-first from A1 to F6; a route you cannot walk is not a route.'],
  activity: form(
    F('6×6 map · blocks at C1 C2 D3 D4 D5 D6', ['A', 'B', 'C', 'D', 'E', 'F'], 6),
    F('Up to six repairs', ['Repair', 'Cell cleared', 'Why this cell'], 6, numbered(6)),
  ),
  verification: { kind: 'coop-repair', grid: 6, blocked: [[2, 0], [2, 1], [3, 2], [3, 3], [3, 4], [3, 5]], start: [0, 0], goal: [5, 5], repairs: 6 },
});
spec('T09-06', {
  summary: 'A pass-the-story goal game: six story rounds, each adding a sentence that must use the round’s goal keyword to advance the tale.',
  instructions: coopIntro + 'Write the story goal in the first row, for example “reach the lighthouse before the storm”. Each round the next player adds one sentence that uses that round’s keyword (printed in the log labels) and moves the story toward the goal. A sentence that misses its keyword is rewritten once by the same player, with the group’s help. After six rounds the story must have reached the goal in the final sentence. Finish by reading the whole story aloud, keywords underlined.',
  prompts: ['Plan the ending at round 1: the last sentence must land the goal, so steer from the start.',
    'Underline each keyword as it lands; a keyword buried in a long sentence still counts only if it is used naturally.',
    'If a round stalls, the next player may offer one hint word — help is part of co-operative play, not a penalty.'],
  activity: form(
    F('Six story rounds', ['Round', 'Keyword', 'Sentence added'], 6, ['1 · door', '2 · river', '3 · key', '4 · storm', '5 · light', '6 · home']),
    F('Finish', ['Goal reached in final sentence?', 'Best sentence'], 1),
  ),
  verification: { kind: 'coop-list', entries: 6, keywords: ['door', 'river', 'key', 'storm', 'light', 'home'] },
});
spec('T09-07', {
  summary: 'A silent instruction-ordering game: six step cards must be sequenced by gesture and writing alone, with no talking until the order is checked.',
  instructions: coopIntro + 'Write the six step cards (labels in the log) on separate slips or in the card column, shuffled face-down. Without speaking, the group lays them in the order the whole process needs (for this sheet: prepare the workspace first, finish with tidy-up last). Each player may move any card on their turn, silently. When the group agrees the order is final, one player says “check” and the order is compared with the answer key. Success is the full correct order; a single swap is discussed and replayed with new cards.',
  prompts: ['Pointing and rearranging are allowed; mouthing words or whisper-writing notes breaks the silent rule.',
    'Anyone may move any card on their turn — silence is not a reason to let one confident player own the order.',
    'Before calling check, walk the order as a story: first this, then that, finally this.'],
  answers: ['Correct order: gather materials → lay out workspace → measure twice → cut once → assemble → tidy up.'],
  activity: form(
    F('Step cards · write your final order', ['Card', 'Your position', 'Team check'], 6, ['cut once', 'tidy up', 'assemble', 'gather materials', 'measure twice', 'lay out workspace']),
  ),
  verification: { kind: 'coop-order', cards: ['cut once', 'tidy up', 'assemble', 'gather materials', 'measure twice', 'lay out workspace'], answer: ['gather materials', 'lay out workspace', 'measure twice', 'cut once', 'assemble', 'tidy up'] },
});
spec('T09-08', {
  summary: 'A team clue-sorting challenge: eight clues sorted into three categories by argument, with an answer key for the final check.',
  instructions: coopIntro + 'Read the eight clues in the log labels and sort each into one category: Living things, Made things, or Ideas you cannot touch. The sorter for each clue states a one-sentence reason the group must accept or challenge. Disagreements are settled by the category definitions written at the top of the sheet, not by voting. When all eight are sorted, check against the answer key: a sort is successful as a team exercise when the group can explain every correction without argument about the definitions.',
  prompts: ['Define the three categories out loud before sorting; most clue disputes are definition disputes.',
    'The challenger must offer an alternative category with a reason, not merely disagree.',
    'Borderline clues (a seed, a song) are the lesson: record why the team placed them where they did.'],
  answers: ['Sorting: oak tree → Living things; hammer → Made things; melody → Ideas; salmon → Living things; bicycle → Made things; kindness → Ideas; mushroom → Living things; bridge → Made things.'],
  activity: form(
    F('Eight clues', ['Clue', 'Category', 'Reason accepted'], 8, ['oak tree', 'hammer', 'melody', 'salmon', 'bicycle', 'kindness', 'mushroom', 'bridge']),
  ),
  verification: { kind: 'coop-sort', clues: ['oak tree', 'hammer', 'melody', 'salmon', 'bicycle', 'kindness', 'mushroom', 'bridge'], answer: ['living', 'made', 'idea', 'living', 'made', 'idea', 'living', 'made'] },
});
spec('T09-09', {
  summary: 'A paper-bridge planning game: plan four spans on paper, predict the load each fold can carry, then test against a coin-weight check.',
  instructions: coopIntro + 'The river is four spans wide on the log. For each span, sketch the bridge profile (folded strip, accordion, tube or arch — the group chooses) and predict how many coins it can hold before sagging to the table. Build the paper bridge across the printed spans using only the sheet provided, then test each span with coins added one at a time, counting the actual load. Success is a bridge across all four spans holding at least the group’s agreed total (write the target before testing). Record prediction versus actual for every span; the most accurate prediction is celebrated as much as the strongest bridge.',
  prompts: ['Write predictions before building; a prediction added after testing is just a score.',
    'Test one span at a time and count coins aloud, so a collapse is attributed to the right span.',
    'If a span fails at zero coins, the design — not the tester — is revised and retested once.'],
  activity: form(
    F('Four spans · plan and predict', ['Span', 'Bridge profile', 'Predicted coins'], 4, ['Span 1', 'Span 2', 'Span 3', 'Span 4']),
    F('Test log', ['Span', 'Actual coins held', 'Prediction close?'], 4, ['Span 1', 'Span 2', 'Span 3', 'Span 4']),
  ),
  verification: { kind: 'coop-list', entries: 4, spans: 4 },
});
spec('T09-10', {
  summary: 'A shared-resource allocation puzzle: twelve tokens must satisfy four project minimums with exactly the tokens given, and no project starved.',
  instructions: coopIntro + 'The group holds exactly 12 tokens for four projects with printed minimums: Garden needs at least 3, Library at least 2, Band at least 4, and Messy Desk at least 1. Allocate every token in the log so each minimum is met and no token is left unspent. The puzzle is the spare tokens: after minimums (10 used), agree where the last 2 go and state the shared reason. Success is a written allocation meeting all minimums with all 12 tokens placed; there is no single right answer for the spares, but every minimum must hold.',
  prompts: ['Place minimums first, in the open, before arguing about spares.',
    'Sum your allocation twice: once per project and once against the 12-token total.',
    'A spare token needs a spoken reason (“the Garden feeds the others”), recorded beside it.'],
  answers: ['One valid allocation: Garden 4, Library 3, Band 4, Messy Desk 1 = 12 tokens, all minimums met. Any allocation meeting the minimums and totalling 12 succeeds.'],
  activity: form(
    F('Allocate 12 tokens', ['Project', 'Minimum', 'Tokens given'], 4, ['Garden', 'Library', 'Band', 'Messy Desk']),
    F('Spare tokens', ['Spare token', 'Goes to', 'Shared reason'], 2, ['Spare 1', 'Spare 2']),
  ),
  verification: { kind: 'coop-allocation', total: 12, projects: ['Garden', 'Library', 'Band', 'Messy Desk'], minimums: [3, 2, 4, 1], example: [4, 3, 4, 1] },
});
spec('T09-11', {
  summary: 'A pair coordinate-navigation game on a 6×6 harbour grid: the navigator calls bearings, the sailor plots, and six legs must avoid the rocks.',
  instructions: coopIntro + 'Label columns A–F and rows 1–6. The navigator secretly chooses a destination cell; the sailor starts at A1. The navigator gives one bearing-and-distance instruction per turn (“east 2”, “north 1” — rows increase downward on this sheet, agreed in advance). The sailor plots each leg in the log and marks it on the grid. Rocks at C3, D3 and D4 are announced by position only when a leg would enter them, and that leg is replanned together. Six legs are printed; success is landing exactly on the navigator’s destination within six legs without entering a rock cell.',
  prompts: ['Agree the row direction (downward) before leg 1; half of all navigation disputes are upside-down maps.',
    'The sailor repeats each instruction and the resulting cell before marking it.',
    'When a leg hits a rock, replan from the last safe cell, not from the rock.'],
  activity: form(
    F('Harbour grid · rocks at C3 D3 D4', ['A', 'B', 'C', 'D', 'E', 'F'], 6),
    F('Six legs', ['Leg', 'Instruction given', 'Cell landed on'], 6, numbered(6)),
  ),
  verification: { kind: 'coop-route', grid: 6, blocked: [[2, 2], [3, 2], [3, 3]], start: [0, 0], turns: 6 },
});
spec('T09-12', {
  summary: 'A team pattern-continuation game: six number and shape patterns, each continued by two terms the group must justify together.',
  instructions: coopIntro + 'Each row shows a pattern and asks for the next two terms. Discuss each pattern until the group can state the rule in one sentence (“add 4, then add 2, repeat”), then write the next two terms and the rule. Patterns mix counting, alternating and growing steps; one pattern per row. Check against the answer key only after all six rows are attempted. Success is at least five correct continuations with a stated rule for every row; a wrong continuation with a clear rule is discussed, not silently corrected.',
  prompts: ['State the rule before writing the next terms; numbers without a rule are guesses.',
    'For alternating patterns, say both sub-rules (“odd places +2, even places +5”).',
    'When the group splits, test the rival rules against the terms already printed — the printed terms arbitrate.'],
  answers: ['Continuations: 2, 7, 12, 17 → 22, 27 (add 5). 3, 6, 11, 18 → 27, 38 (add 3, 5, 7, 9…). 1, 2, 4, 8 → 16, 32 (double). 10, 9, 7, 4 → 0, −5 (subtract 1, 2, 3, 4…). 5, 10, 6, 12 → 7, 14 (×2, −4, ×2, −4…). 4, 9, 15, 22 → 30, 39 (add 5, 6, 7, 8…).'],
  activity: form(
    F('Six patterns · continue by two terms', ['Pattern', 'Next two terms', 'Rule in one sentence'], 6, ['2, 7, 12, 17', '3, 6, 11, 18', '1, 2, 4, 8', '10, 9, 7, 4', '5, 10, 6, 12', '4, 9, 15, 22']),
  ),
  verification: { kind: 'coop-patterns', patterns: [[2, 7, 12, 17], [3, 6, 11, 18], [1, 2, 4, 8], [10, 9, 7, 4], [5, 10, 6, 12], [4, 9, 15, 22]], next: [[22, 27], [27, 38], [16, 32], [0, -5], [7, 14], [30, 39]] },
});
spec('T09-13', {
  summary: 'A cooperative memory-sketch game in four panels: study, sketch, recall from memory, and compare — as a team, with no scoring.',
  instructions: coopIntro + 'Panel 1: one player studies a simple object or scene for thirty seconds while others look away. Panel 2: the studiers sketch it from memory together. Panel 3: the lookers describe what they remember of a second object while a drawer sketches their combined description. Panel 4: compare both sketches with the originals and annotate what changed. There is no winner: success is an honest comparison, with every difference found and named in the final panel. Rotate the object-owner each round if the group plays again.',
  prompts: ['Thirty seconds means thirty seconds: a timer or a counted-down ten beats a “nearly done” sketch.',
    'Memory sketches must be drawn without peeking; a peeked sketch teaches nothing about memory.',
    'In the comparison panel, label each difference kindly and specifically (“windows merged”, not “wrong”).'],
  activity: { type: 'panels', columns: 2, captions: ['1 · Study the object (30 seconds)', '2 · Sketch from memory together', '3 · Describe and draw the second object', '4 · Compare and annotate differences', '5 · What the team remembered best', '6 · What to practise next time'] },
  verification: { kind: 'coop-panels', panels: 6, columns: 2 },
});
spec('T09-14', {
  summary: 'A group sequence-reconstruction game: eight shuffled story cards must be restored to their true order using only the clues on the cards.',
  instructions: coopIntro + 'The eight card labels in the log are shuffled. Read each card’s opening words (the group may invent a one-line clue per card if playing with physical slips). Propose an order, then defend it link by link: every card after the first must connect to the previous one with a stated reason. When the group settles, write your order in the Position column and check against the answer key. Success is the exact true order; two cards swapped is the most common near-miss, so the final two links deserve a second look.',
  prompts: ['Defend each link (“this card ends by mentioning rain, and the next card opens in rain”), not the whole order at once.',
    'Cards that could go in two places are the puzzle: list both options before choosing.',
    'Call the check only when every link has a spoken reason; a silent consensus order is usually a hopeful one.'],
  answers: ['True order: wake-up alarm → train platform → missed connection → rainy walk → found umbrella → borrowed map → lighthouse path → arrived home.'],
  activity: form(
    F('Eight shuffled cards', ['Card', 'Your position', 'Link reason'], 8, ['missed connection', 'arrived home', 'train platform', 'borrowed map', 'wake-up alarm', 'rainy walk', 'lighthouse path', 'found umbrella']),
  ),
  verification: { kind: 'coop-order', cards: ['missed connection', 'arrived home', 'train platform', 'borrowed map', 'wake-up alarm', 'rainy walk', 'lighthouse path', 'found umbrella'], answer: ['wake-up alarm', 'train platform', 'missed connection', 'rainy walk', 'found umbrella', 'borrowed map', 'lighthouse path', 'arrived home'] },
});
spec('T09-15', {
  summary: 'A shared-glossary building game: six given terms each get a team definition and an everyday example before the glossary counts as finished.',
  instructions: coopIntro + 'The six terms in the log labels are the team’s founding vocabulary (for this sheet: habitat, harvest, compass, chorus, bicycle, recipe). For each term, the team agrees a definition a ten-year-old could use, then adds one everyday example from the group’s own week. Definitions must be written by consensus: if two wordings compete, merge them or pick the clearer one and note the loser’s idea in the margin. The glossary is finished when all six terms have a definition and an example read aloud without objection.',
  prompts: ['Test each definition by using it in the example sentence; a definition that cannot be demonstrated is unfinished.',
    'Everyday examples beat textbook ones: the team’s own week is the source material.',
    'Read the finished glossary top to bottom; terms defined consistently with each other are the quiet quality check.'],
  activity: form(
    F('Team glossary · six terms', ['Term', 'Team definition', 'Everyday example'], 6, ['habitat', 'harvest', 'compass', 'chorus', 'bicycle', 'recipe']),
  ),
  verification: { kind: 'coop-list', entries: 6, terms: ['habitat', 'harvest', 'compass', 'chorus', 'bicycle', 'recipe'] },
});
spec('T09-16', {
  summary: 'A shared maze-design relay in five legs: each player designs one section, passes the sheet on, and the team solves the finished maze together.',
  instructions: coopIntro + 'Use the grid in the second table as the maze area (label a start and a finish together first). Legs 1–5 in the log: each player in turn designs one section — walls for their section only — then passes the sheet clockwise. A designer may not block the start or finish, and must leave at least their own section solvable to its far edge. After leg 5, the team solves the finished maze: trace the route in pencil, and if the maze is unsolvable, the last designer opens exactly one wall and notes which leg trapped the route. Success is a solvable maze or a diagnosed trap with its fix recorded.',
  prompts: ['Each designer leaves the far edge open: a section that dead-ends the relay makes the next leg impossible.',
    'Initial your section in the log; when the maze traps the team, the log shows where the trap was designed.',
    'Solve with a finger first, pencil second: finger-solving keeps wrong routes erasable.'],
  activity: form(
    F('Relay legs · design one section each', ['Leg', 'Designer', 'Section built · exit left open?'], 5, numbered(5)),
    F('Shared maze area · mark Start and Finish together before leg 1', ['A', 'B', 'C', 'D', 'E'], 5),
  ),
  verification: { kind: 'coop-list', entries: 5, legs: 5 },
});
spec('T09-17', {
  summary: 'A question-building challenge: five starter words each become a team question with a stated answer type, not just better trivia.',
  instructions: coopIntro + 'Each row starts from a printed starter word. As a team, build one genuine question from it and label its answer type: one-word fact, estimate, story, or opinion. The question must be answerable by someone at the table without a book, and interesting enough that the answerer wants to respond. Five questions complete the sheet. Finish by asking and answering two of the questions aloud; a question nobody wants to answer gets rebuilt once, with the rebuild noted.',
  prompts: ['“What is a compass?” is a definition, not a building: aim for questions with a person or a place in them.',
    'Label the answer type before asking: it tells the answerer whether a one-word reply is a triumph or a dodge.',
    'A rebuilt question is progress, not failure — note what made the first version flat.'],
  activity: form(
    F('Five starter words', ['Starter word', 'Team question', 'Answer type'], 5, ['bridge', 'winter', 'recipe', 'shadow', 'journey']),
  ),
  verification: { kind: 'coop-list', entries: 5, starters: ['bridge', 'winter', 'recipe', 'shadow', 'journey'] },
});
spec('T09-18', {
  summary: 'A collaborative comic-sequence game in six panels: each player draws one panel continuing the story, with a shared ending planned first.',
  instructions: coopIntro + 'Before drawing, the group agrees the final panel’s ending in one sentence and writes it in the Finish row. Panels 1–6 are then drawn in order, one per player turn: each artist continues the story toward the agreed ending and adds a caption line. An artist may not contradict an earlier panel; if upset, they must resolve it by the next panel. After panel 6, read the comic aloud panel by panel. Success is a readable story whose final panel lands the agreed ending; the caption test is whether a stranger could follow every transition.',
  prompts: ['Agreeing the ending first is what makes six artists one story instead of six drawings.',
    'Each caption should answer “and then?” — if it only describes the picture, the next artist starts cold.',
    'Read the finished strip to someone who did not draw: their paraphrase is the true continuity check.'],
  activity: { type: 'panels', columns: 2, captions: ['1 · Opening panel', '2 · Story moves forward', '3 · A turn or surprise', '4 · Rising problem', '5 · Turning point', '6 · Agreed ending panel'] },
  verification: { kind: 'coop-panels', panels: 6, columns: 2 },
});
spec('T09-19', {
  summary: 'A team rules-clarification exercise: six house-rule snippets are reread, their ambiguities exposed, and each rewritten until two readings agree.',
  instructions: coopIntro + 'Each row label is a snippet of a house rule as groups typically write it. For each snippet, the team finds the ambiguity by arguing both readings aloud, writes the agreed reading, and rewrites the rule in one unambiguous sentence. A rewrite passes when a player who did not write it can predict how three sample situations would be ruled. Six clarifications complete the exercise; the rewritten rulebook section at the bottom is the keepable result for the group’s future games.',
  prompts: ['Argue both readings sincerely: the ambiguity is real only if a reasonable player could hold each one.',
    'Test rewrites with invented situations, not with the original dispute that prompted them.',
    'One sentence per rewrite: a rule needing three sentences is usually two rules hiding as one.'],
  activity: form(
    F('Six rule snippets', ['Rule snippet', 'Two readings', 'Agreed rewrite'], 6, ['First player goes', 'No take-backs', 'Winner counts points', 'Sharing turns is allowed', 'Ties replay', 'Sore losers sit out']),
  ),
  verification: { kind: 'coop-list', entries: 6 },
});
spec('T09-20', {
  summary: 'A cooperative game reflection sheet: five reflection rows after the session, ending with a play-again decision the whole team owns.',
  instructions: coopIntro + 'After any cooperative game, each player (or pair) completes the reflection rows in turn: the moment the plan changed, a contribution that went unnoticed at first, a rule that helped, a rule that hindered, and one change for next time. Rows are answered briefly and read aloud without rebuttal — this is reflection, not a post-match review. The final decision row records whether the group would play again, with what change, and who suggested it. A sheet filled honestly is a successful reflection whatever the decision.',
  prompts: ['Read answers aloud without rebuttal; the sheet captures perceptions, and perceptions are the data.',
    'Name specific moments (“when the bridge failed”) rather than general praise (“it was fun”) for rows 1–4.',
    'The play-again decision belongs to the whole team: record dissent as well as the majority view.'],
  activity: form(
    F('After the game · reflect in turn', ['Reflection', 'Answer'], 5, ['Moment the plan changed', 'Unnoticed contribution', 'Rule that helped', 'Rule that hindered', 'One change for next time']),
    F('Decision', ['Play again?', 'With what change', 'Suggested by'], 1),
  ),
  verification: { kind: 'coop-list', entries: 5, rows: 6 },
});

// ================= T10 Make Your Own Tabletop Games (slots 09-20) =================
const designIntro = 'Design one small original game with common materials (paper, counters, one die). ';
spec('T10-09', {
  summary: 'A luck-versus-choice balance worksheet: six turn types are audited for how much is decided by dice and how much by the player.',
  instructions: designIntro + 'List six kinds of turn from a game you know or are designing. For each, write where luck enters (dice, draw, spin) and where the player chooses, then judge the balance in the last column: too luck-driven turns frustrate, too choice-driven turns can stall. The finished worksheet should show at least one turn of each kind, or a deliberate decision that the game is a pure-luck or pure-choice design, with the reason written in the verdict rows.',
  prompts: ['A turn with a choice that does not change the outcome is luck in disguise: name it honestly.',
    'Balance is per game, not per turn: six turns of mixed kinds can still average out unfairly for early players.',
    'Use the verdict rows to move exactly one element (add a choice, remove a die) and note the expected effect.'],
  activity: form(
    F('Six turn types', ['Turn type', 'Luck element', 'Choice element', 'Balance judgement'], 6, numbered(6)),
    F('Verdict', ['Turns that feel luck-heavy', 'One element to move', 'Expected effect'], 2, ['Luck-heavy turns', 'Choice-heavy turns']),
  ),
  verification: { kind: 'design-list', entries: 6 },
});
spec('T10-10', {
  summary: 'A two-player interaction map: six ways the players affect each other, from direct blocking to indirect race pressure, each with a counterplay.',
  instructions: designIntro + 'Map six interaction types for a two-player game: direct blocking, capturing, bidding against, racing to shared resources, information hiding, and turn-order pressure are starting suggestions. For each type write how it happens in rules language and what counterplay the other player has. An interaction with no counterplay is a design warning: record its fix (a defence, a cost, or a limit) in the counterplay column. The map is complete when every interaction row names both the pressure and the response.',
  prompts: ['“Players interact” is not a map entry: name the verb (block, steal, bid, rush) for every row.',
    'Counterplay must be a move the rules actually allow, not sportsmanship the rules merely hope for.',
    'If one interaction dominates the map, the verdict section decides whether that dominance is the game’s identity or a flaw.'],
  activity: form(
    F('Six interaction types', ['Interaction', 'How it happens', 'Counterplay'], 6, ['Direct blocking', 'Capturing', 'Bidding against', 'Race pressure', 'Hidden information', 'Turn-order pressure']),
    F('Verdict', ['Dominant interaction', 'Keep, limit or fix'], 1),
  ),
  verification: { kind: 'design-list', entries: 6, interactions: 6 },
});
spec('T10-11', {
  summary: 'A cooperative-roles design sheet: four roles with unique responsibilities and rotation rules, so no player is only ever the dice-roller.',
  instructions: designIntro + 'Design four cooperative roles (names are yours; the labels suggest functions: leader, builder, checker and wild card). Each role gets one responsibility only they perform, one decision only they may make, and a rotation rule so roles change between rounds or sessions. A role whose responsibility duplicates another’s is merged or cut. Test the sheet by assigning the roles to the actual group: if a role would sit idle with your player count, write the adjustment (shared role, rotating duty) in the rotation column.',
  prompts: ['A role is a responsibility plus a decision: “in charge of morale” is neither.',
    'Rotation is the fairness mechanism: write when roles change before play, not when someone complains.',
    'Check the idle-player risk at your real player count and record the adjustment on the sheet.'],
  activity: form(
    F('Four roles', ['Role', 'Only they perform', 'Only they decide', 'Rotation rule'], 4, ['Leader', 'Builder', 'Checker', 'Wild card']),
  ),
  verification: { kind: 'design-list', entries: 4, roles: 4 },
});
spec('T10-12', {
  summary: 'A solo-challenge rules planner: a goal, a five-step challenge ladder, and fail-forward consequences that keep a solo session moving.',
  instructions: designIntro + 'Plan a solo game: state the win goal and the session length first. Build a five-step challenge ladder (each step states the condition to pass it and what improves when passed), then write fail-forward consequences: when a solo challenge fails, the session advances in a worse position rather than resetting. A solo design is complete when a player alone can start, fail, recover and finish without inventing any rule mid-session. Use the log rows to record one real or imagined fail-forward moment for each of the first three steps.',
  prompts: ['Fail-forward is the solo-health rule: a failure that resets progress usually ends the session.',
    'Each ladder step needs a pass condition a stranger could judge without you in the room.',
    'Write the session length down: solo challenges without a clock quietly become marathons.'],
  activity: form(
    F('Goal and session', ['Win goal', 'Session length', 'Fail-forward principle'], 1),
    F('Challenge ladder', ['Step', 'Condition to pass', 'Improvement when passed'], 5, numbered(5)),
    F('Fail-forward log', ['Step', 'What failure looks like', 'How play continues'], 3, numbered(3)),
  ),
  verification: { kind: 'design-list', steps: 5 },
});
spec('T10-13', {
  summary: 'A rule example-and-exception sheet: five rules each get a worked example and a named exception, so edge cases are designed, not discovered.',
  instructions: designIntro + 'For each of five core rules, write the rule in one sentence, a worked example with concrete numbers or positions, and one exception (a situation where the rule bends or stops). Then add the edge case the exception creates and its ruling. A rule with no example is a slogan; a rule with no exception is a future argument. The sheet is complete when all five rules have examples a new player could imitate and exceptions the whole group can state without the sheet.',
  prompts: ['Examples need concrete numbers (“rolls 4, banks 4”) — “for example, a good roll” teaches nothing.',
    'An exception without its own edge case just moves the argument one step later.',
    'If an exception swallows the rule (applies more often than the rule), rewrite the rule around the exception.'],
  activity: form(
    F('Five rules', ['Rule', 'Worked example', 'Exception', 'Edge case ruling'], 5, numbered(5, 'Rule ')),
  ),
  verification: { kind: 'design-list', entries: 5 },
});
spec('T10-14', {
  summary: 'A first-play teaching checklist of eight steps: teach in a fixed order, check understanding at the marked points, then start with support.',
  instructions: designIntro + 'Write the eight teaching steps in the order a first-time player should meet them: components, goal, a single turn, then complications, then scoring, then the end condition. At the two marked check steps, write the exact question you will ask (“show me your first move”) rather than assuming nods mean understanding. Finish with the supported first round: who helps, and when help withdraws. A checklist is complete when a second host could teach the game from it without the designer present.',
  prompts: ['Teach one turn completely before mentioning scoring: new players retain actions, not point tables.',
    'The check questions are the checklist: replace “they understood” with an observed move.',
    'Plan the help withdrawal before starting: supported first rounds fail when nobody knows when support ends.'],
  activity: form(
    F('Eight teaching steps', ['Step', 'Taught / done?', 'Check question or note'], 8, ['Components', 'Goal', 'One full turn', 'Check: first move', 'Complications', 'Scoring', 'Check: end condition', 'Supported first round']),
  ),
  verification: { kind: 'design-checklist', steps: 8, checkSteps: 2 },
});
spec('T10-15', {
  summary: 'A playtest observation sheet for six observation windows: what was seen, what it might mean, and the change it earns — kept separate.',
  instructions: designIntro + 'During a playtest, use one row per observation window (the labels are minutes or turn counts; adapt the labels before play). In the Observed column write only what happened, with no interpretation. In the Interpretation column write what you think it means, labelled as a guess. In the Change column write the single design change that observation earns — or “none yet” when one window is not enough evidence. Keeping the three columns separate is the discipline: most playtest sheets fail by recording conclusions as if they were observations.',
  prompts: ['Observed means camera facts (“turned the card face-down twice”), not moods (“seemed bored”).',
    'One observation earns at most one change: a row producing three changes is three rows of evidence asking to be split.',
    'Adapt the window labels to your game before play (minutes for timed games, rounds for turn-based ones).'],
  activity: form(
    F('Six observation windows', ['Window', 'Observed (facts only)', 'Interpretation (guess)', 'Change earned'], 6, ['Window 1', 'Window 2', 'Window 3', 'Window 4', 'Window 5', 'Window 6']),
  ),
  verification: { kind: 'design-list', entries: 6 },
});
spec('T10-16', {
  summary: 'A player-feedback worksheet with five fixed questions: answers are recorded verbatim, then grouped into themes before any redesign.',
  instructions: designIntro + 'Ask the five questions exactly as printed, in order, and write answers verbatim (short notes are fine; paraphrase is not). Ask one player at a time, and accept “I don’t know” as a complete answer. After all players respond, use the theme row to group answers: a theme raised by two or more players is a redesign candidate, a theme raised once is a note. Designing from single loud opinions is the failure this sheet prevents; the grouping step is where feedback becomes evidence.',
  prompts: ['Read the questions as printed, including the awkward ones; leading questions manufacture the praise they ask for.',
    'Verbatim beats tidy: “the cards were confusing” is evidence, “they had fun” is your interpretation.',
    'Do not defend the game during feedback rounds; explanations belong after the last answer is written.'],
  activity: form(
    F('Five feedback questions', ['Question', 'Player answers (verbatim)'], 5, ['What did you do on your first turn?', 'Where did you hesitate?', 'What felt unfair, if anything?', 'What would you change first?', 'Would you play again? Why?']),
    F('Themes', ['Theme (2+ players)', 'Redesign candidate?', 'Players who raised it'], 2),
  ),
  verification: { kind: 'design-list', questions: 5 },
});
spec('T10-17', {
  summary: 'A rule-ambiguity review for six phrases: each phrase gets its two readings, the chosen reading, and an example that proves the choice.',
  instructions: designIntro + 'Take six phrases from a draft rulebook (the labels are the kinds of phrase that cause disputes). For each, write the two readings reasonable players could hold, choose one reading as the house ruling, and give an example situation that distinguishes them. Rewrite the phrase so the rejected reading is no longer available. The review is done when a fresh reader, given only your rewrites, predicts the ruling for three new situations the same way the group does.',
  prompts: ['Both readings must be defensible by a reasonable player; a straw-man reading wastes the row.',
    'The example must separate the readings: if both readings agree on your example, choose a better example.',
    'Rewrite the phrase, not just the ruling: future players meet the phrase, not your intentions.'],
  activity: form(
    F('Six ambiguous phrases', ['Phrase', 'Reading A', 'Reading B', 'Chosen reading', 'Deciding example'], 6, ['“Immediately”', '“May” versus “must”', '“Adjacent”', '“You may look”', '“First” ties', '“Until end of turn”']),
  ),
  verification: { kind: 'design-list', entries: 6 },
});
spec('T10-18', {
  summary: 'A game-length estimation record: start, end and player count logged across four plays so the box’s promised length is measured, not guessed.',
  instructions: designIntro + 'Before play one, write the length the game claims (for example “about 30 minutes”) in the estimate row. For each of four plays, log players, start and end times, and compute the minutes. After four plays, compare: the honest length is the range you actually observed, written in the verdict row, with the player count that produced the longest and shortest games. A game whose observed range contradicts its box loses no dignity — an unmeasured claim does. Note in the verdict which player counts changed the length most.',
  prompts: ['Time the whole session including teaching, or state plainly that teaching is excluded: honesty lives in that footnote.',
    'Four plays is a minimum sample: a single fast game is an anecdote, not an estimate.',
    'Record the player count that produced each extreme; length claims without player counts mislead the next host.'],
  activity: form(
    F('Four recorded plays', ['Play', 'Players', 'Start', 'End', 'Minutes'], 4, numbered(4, 'Play ')),
    F('Estimate and verdict', ['Box claim', 'Observed range', 'Player count effect'], 1),
  ),
  verification: { kind: 'design-list', plays: 4 },
});
spec('T10-19', {
  summary: 'A revision-priority worksheet: five playtest issues scored for player impact and fix cost, so the next revision tackles the right problem first.',
  instructions: designIntro + 'List five issues from playtesting (one per row). Score each for player impact (1 = cosmetic, 3 = spoils games) and fix cost (1 = one line, 3 = redesign a component). Priority order is usually highest impact divided by lowest cost first, but the Priority column is your judgement: write the rank you will actually work in and a one-clause reason. The first revision tackles the top-ranked issue only; fixing everything at once makes the next playtest uninterpretable, because nobody knows which fix helped.',
  prompts: ['Impact is judged by players’ sessions, not by how embarrassing the issue is to the designer.',
    'A cost-3 fix ranked first needs a written reason: desperation is not a ranking strategy.',
    'Revise one ranked issue, then retest: sheets that fix five things at once learn nothing.'],
  activity: form(
    F('Five issues ranked', ['Issue', 'Impact 1–3', 'Fix cost 1–3', 'Priority rank and reason'], 5, numbered(5, 'Issue ')),
    F('First revision', ['Issue tackled first', 'Exact change', 'Retest plan'], 1),
  ),
  verification: { kind: 'design-list', issues: 5 },
});
spec('T10-20', {
  summary: 'A print-and-play release checklist of eight checks: print test, cut lines, component counts, licence note and credits before sharing the game.',
  instructions: designIntro + 'Before sharing a print-and-play game, work the eight checks in order: print one test page at 100% and measure a known edge, confirm cut lines survive home printers, count every component against the inventory, check back-to-back alignment if cards are double-sided, and confirm the licence note and credits lines. Each check gets a tick only when actually performed — “looks fine” is not a check. The credits section records designer, playtesters and artist credits exactly as they will appear on the shared file, so nobody is credited from memory afterwards.',
  prompts: ['Measure the test page with a ruler: printers routinely scale to 94%, and a game designed at 100% breaks quietly.',
    'Component counts come from the physical pile, not from the design document that the pile was built from.',
    'Write credits now, while playtesters are remembered: gratitude reconstructed later always forgets someone.'],
  activity: form(
    F('Eight release checks', ['Check', 'Done?', 'Note / measurement'], 8, ['Test page at 100%', 'Cut lines clear', 'Component count matches', 'Back-to-back alignment', 'Rules fit one booklet', 'Licence note present', 'File name and version', 'Credits written']),
    F('Credits', ['Designer', 'Playtesters and other credits'], 1),
  ),
  verification: { kind: 'design-checklist', steps: 8 },
});

// ================= Emit =================
const slotRange = (leaf, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${leaf}-${String(from + i).padStart(2, '0')}`);
const slots = [
  ...slotRange('T05', 10, 20),
  ...slotRange('T06', 3, 20),
  ...slotRange('T07', 3, 20),
  ...slotRange('T08', 9, 20),
  ...slotRange('T09', 3, 20),
  ...slotRange('T10', 9, 20),
];
const records = slots.map(rec);
if (records.length !== 89) throw new Error(`expected 89 records, got ${records.length}`);
const summaries = new Set(records.map(r => r.summary));
if (summaries.size !== records.length) throw new Error('summaries must be unique');
const serialized = `${JSON.stringify(records, null, 1)}\n`;
if (process.argv.includes('--check')) {
  const onDisk = readFileSync(new URL('../src/content/tabletop-batch.json', import.meta.url), 'utf8');
  if (onDisk !== serialized) throw new Error('src/content/tabletop-batch.json is stale; rerun node scripts/generate-t05-t10-tabletop-batches.mjs');
  console.log(`tabletop-batch.json is current (${records.length} sheets)`);
} else {
  writeFileSync(new URL('../src/content/tabletop-batch.json', import.meta.url), serialized, 'utf8');
  console.log(`Wrote ${records.length} Tabletop & Game Night sheets to src/content/tabletop-batch.json`);
}





