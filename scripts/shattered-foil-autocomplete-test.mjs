import assert from 'node:assert/strict';
import {
  canGoToFoundation,
  evaluateAutoComplete,
  findFoundationMove
} from '../src/modules/experiences/shatteredFoilAutoComplete.js';

/**
 * Shattered Foil Auto-Complete: eligibility and foundation-only planning.
 *
 * The rules are pure, so this runs without a browser. The browser test covers
 * the animated cascade, cancellation and the win transition.
 */

const SUIT_INDEX = { S: 0, H: 1, D: 2, C: 3 };
const RANK_NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
let nextId = 0;

// Card codes such as "AS", "10H", "KD": rank then suit letter.
function card(code, { faceUp = true } = {}) {
  const suitIndex = SUIT_INDEX[code.slice(-1)];
  const rank = code.slice(0, -1);
  return { id: `c${nextId++}`, suitIndex, rankIndex: RANK_NAMES.indexOf(rank) + 1, rank, isRed: suitIndex === 1 || suitIndex === 2, isFaceUp: faceUp };
}

function state({ tableau = [], foundations = [[], [], [], []], stock = [], waste = [], freeCells = [null, null, null, null], mode = 'klondike', won = false } = {}) {
  return {
    mode, won, stock, waste, freeCells,
    tableau: tableau.map(col => col.map(code => (typeof code === 'string' ? card(code) : code))),
    foundations: foundations.map(col => col.map(code => card(code)))
  };
}

// Every foundation holds its suit's cards from the Ace up to the given rank.
function foundationPile(suitIndex, topRank) {
  const codes = [];
  for (let r = 1; r <= topRank; r++) codes.push(RANK_NAMES[r - 1] + 'SHDC'[suitIndex]);
  return codes;
}

// --- Rules for a single foundation move ---
{
  assert.equal(canGoToFoundation(card('AS'), [], 0), true, 'an Ace starts its foundation');
  assert.equal(canGoToFoundation(card('2S'), [], 0), false, 'a 2 cannot start a foundation');
  assert.equal(canGoToFoundation(card('2H'), [card('AH')], 1), true, 'next rank of the same suit');
  assert.equal(canGoToFoundation(card('3H'), [card('AH')], 1), false, 'no skipping ranks');
  assert.equal(canGoToFoundation(card('AD'), [], 0), false, 'a card only goes to its own suit');
}

// --- A clean position with the whole deal face up is eligible ---
{
  // Columns run bottom to top, so each top card is the next one its foundation needs.
  const s = state({
    tableau: [['3S', '2S', 'AS'], ['2H', 'AH'], ['AD']],
    foundations: [[], [], [], []]
  });
  const verdict = evaluateAutoComplete(s);
  assert.equal(verdict.eligible, true);
  assert.equal(verdict.reason, 'ready');
  assert.equal(verdict.remaining, 6);
  assert.equal(verdict.moves.length, 6, 'one planned move per remaining card');
}

// --- Rejections, one reason each ---
{
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], stock: [card('KH')] })).reason, 'stock', 'stock still holds cards');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], waste: [card('KH')] })).reason, 'waste', 'waste still holds cards');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS', card('KH', { faceUp: false })]] })).reason, 'face-down', 'a face-down card blocks the cascade');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], freeCells: [card('2C'), null, null, null] })).reason, 'free-cells', 'a card in a free cell is not clean');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], mode: 'spider' })).reason, 'mode', 'Spider has no four-foundation finish');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], mode: 'tripeaks' })).reason, 'mode', 'TriPeaks is not eligible');
  assert.equal(evaluateAutoComplete(state({ tableau: [['AS']], won: true })).reason, 'won', 'a won game is never eligible');
  assert.equal(evaluateAutoComplete(state({ tableau: [[], [], []] })).reason, 'done', 'nothing left to cascade');
}

// --- A blocked position is not eligible, even though it is clean ---
{
  // The Ace sits under a King that can never go to a foundation first.
  const verdict = evaluateAutoComplete(state({ tableau: [['AS', 'KD']] }));
  assert.equal(verdict.eligible, false);
  assert.equal(verdict.reason, 'blocked');
  assert.equal(verdict.remaining, 2);
  assert.equal(findFoundationMove(state({ tableau: [['AS', 'KD']] })), null, 'no move is offered from a blocked column');
}

// --- Planning never mutates the caller's state ---
{
  const s = state({ tableau: [['KS', 'AS', '2S'], ['AH']], foundations: [[], [], [], []] });
  const before = JSON.stringify(s);
  evaluateAutoComplete(s);
  findFoundationMove(s);
  assert.equal(JSON.stringify(s), before, 'evaluate and find leave the state untouched');
}

// --- Foundation counts start from existing piles ---
{
  // Spades already reaches 4S, so 5S is the only legal move and 6S follows it.
  const s = state({
    foundations: [foundationPile(0, 4), [], [], []],
    tableau: [['6S', '5S']]
  });
  const verdict = evaluateAutoComplete(s);
  assert.equal(verdict.eligible, true);
  assert.equal(verdict.moves.length, 2);
  assert.deepEqual(verdict.moves.map(m => m.fnd), [0, 0], 'both moves go to the spade foundation');
  assert.equal(verdict.moves[0].fnd, 0);
}

// --- Order independence on constructed and random deals ---
// Foundation moves only remove cards from play, so any order of legal foundation
// moves reaches the same final position. Eligibility therefore never depends on
// the order the engine happens to pick.
function seededRandom(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    return x / 0x100000000;
  };
}

// Cascade-winnable by construction: put every card on its foundation, then deal
// the cards back onto random columns in reverse. Reversing a foundation sequence
// yields a forward play in which each card is the top of its column when played.
function constructedWinnableDeal(rand) {
  const piles = [[], [], [], []];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) piles[s].push(RANK_NAMES[r - 1] + 'SHDC'[s]);
  const cols = Array.from({ length: 7 }, () => []);
  let left = 52;
  while (left > 0) {
    const f = Math.floor(rand() * 4);
    if (piles[f].length === 0) continue;
    cols[Math.floor(rand() * 7)].push(piles[f].pop());
    left--;
  }
  return cols.filter(col => col.length > 0);
}

function randomDeal(rand) {
  const deck = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push(RANK_NAMES[r - 1] + 'SHDC'[s]);
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const cols = Array.from({ length: 7 }, () => []);
  deck.forEach((code, i) => cols[i % 7].push(code));
  return cols;
}

function playRandomClosure(tableauCodes, rand) {
  const tableau = tableauCodes.map(col => col.map(code => card(code)));
  const foundations = [[], [], [], []];
  for (;;) {
    const options = [];
    tableau.forEach((col, c) => {
      if (col.length === 0) return;
      const top = col[col.length - 1];
      for (let f = 0; f < 4; f++) if (canGoToFoundation(top, foundations[f], f)) options.push({ c, f });
    });
    if (options.length === 0) break;
    const pick = options[Math.floor(rand() * options.length)];
    foundations[pick.f].push(tableau[pick.c].pop());
  }
  return { foundationCounts: foundations.map(p => p.length), remaining: tableau.reduce((n, col) => n + col.length, 0) };
}

{
  const rand = seededRandom(0x5eed);
  let winnable = 0, blocked = 0;
  for (let trial = 0; trial < 300; trial++) {
    const constructed = constructedWinnableDeal(rand);
    const v1 = evaluateAutoComplete(state({ tableau: constructed }));
    assert.equal(v1.eligible, true, `constructed trial ${trial}: a constructed deal is eligible`);
    assert.equal(v1.moves.length, 52, `constructed trial ${trial}: every card is planned`);
    for (let k = 0; k < 3; k++) {
      const ref = playRandomClosure(constructed, rand);
      assert.deepEqual(ref.foundationCounts, [13, 13, 13, 13], `constructed trial ${trial}: any order finishes`);
    }
    winnable++;

    const dealt = randomDeal(rand);
    const v2 = evaluateAutoComplete(state({ tableau: dealt }));
    const ref = playRandomClosure(dealt, rand);
    assert.equal(v2.eligible, ref.remaining === 0, `random trial ${trial}: verdict matches a different play order`);
    if (!v2.eligible) { blocked++; assert.equal(v2.reason, 'blocked'); }
    for (let k = 0; k < 3; k++) {
      assert.deepEqual(playRandomClosure(dealt, rand).foundationCounts, ref.foundationCounts, `random trial ${trial}: order-independent foundations`);
    }
  }
  assert.ok(winnable === 300 && blocked > 0, 'the sweep covers both winnable and blocked deals');
  console.log(`order-independence: 300 constructed winnable deals, ${blocked}/300 random deals blocked`);
}

console.log('shattered-foil-autocomplete-test: ok');
