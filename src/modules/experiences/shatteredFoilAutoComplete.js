// Pure eligibility and planning rules for Shattered Foil's Auto-Complete.
// No DOM, no timers, no mutation: the engine owns animation and state changes.
//
// A position is "clean" when the stock and waste are empty, every tableau card
// is face up and no free cell holds a card. From a clean position the only
// remaining work is foundation moves. Each foundation move only removes a card
// from play, so it can never block another foundation move. The greedy
// closure of foundation moves therefore has the same final result whatever
// order it is played in, which makes eligibility exact rather than heuristic.

export const AUTO_COMPLETE_MODES = Object.freeze(['klondike', 'freecell']);
export const FOUNDATION_COUNT = 4;

export function canGoToFoundation(card, pile, fnd) {
  if (!card || card.suitIndex !== fnd) return false;
  if (pile.length === 0) return card.rankIndex === 1;
  return card.rankIndex === pile[pile.length - 1].rankIndex + 1;
}

// First foundation move available on the given state, or null. Scans columns
// left to right so the cascade visibly sweeps the board in a stable order.
export function findFoundationMove(state) {
  const { tableau, foundations } = state;
  for (let col = 0; col < tableau.length; col++) {
    const pile = tableau[col];
    if (pile.length === 0) continue;
    const top = pile[pile.length - 1];
    if (!top.isFaceUp) continue;
    for (let fnd = 0; fnd < FOUNDATION_COUNT; fnd++) {
      if (canGoToFoundation(top, foundations[fnd], fnd)) return { col, fnd, cardId: top.id };
    }
  }
  return null;
}

function freeCellsEmpty(freeCells) {
  return !Array.isArray(freeCells) || freeCells.every(cell => cell == null);
}

// Returns { eligible, reason, remaining, moves }. Never mutates the input.
// `reason` is one of: 'won', 'mode', 'stock', 'waste', 'face-down',
// 'free-cells', 'done', 'blocked', 'ready'.
export function evaluateAutoComplete(state) {
  const fail = (reason, remaining = 0) => ({ eligible: false, reason, remaining, moves: [] });
  if (state.won) return fail('won');
  if (!AUTO_COMPLETE_MODES.includes(state.mode)) return fail('mode');
  if (state.stock.length > 0) return fail('stock');
  if (state.waste.length > 0) return fail('waste');
  if (!freeCellsEmpty(state.freeCells)) return fail('free-cells');
  if (state.tableau.some(pile => pile.some(card => !card.isFaceUp))) return fail('face-down');

  let remaining = 0;
  for (const pile of state.tableau) remaining += pile.length;
  if (remaining === 0) return fail('done');

  // Simulate on a shallow copy so the caller's arrays are untouched.
  const tableau = state.tableau.map(pile => pile.slice());
  const foundations = state.foundations.map(pile => pile.slice());
  const moves = [];
  for (;;) {
    const move = findFoundationMove({ tableau, foundations });
    if (!move) break;
    foundations[move.fnd].push(tableau[move.col].pop());
    moves.push(move);
  }

  if (moves.length !== remaining) return fail('blocked', remaining);
  return { eligible: true, reason: 'ready', remaining, moves };
}
