/** Kalah: six pits per side, four stones per pit. Store 6 belongs to P1; 13 to P2. */
export type MancalaState = { pits: number[]; turn: 1 | 2; moves: number; complete: boolean; last: number; captured: number };
export const mancalaStart = (): MancalaState => ({ pits: Array.from({ length: 14 }, (_, i) => i === 6 || i === 13 ? 0 : 4), turn: 1, moves: 0, complete: false, last: -1, captured: 0 });
export function mancalaMove(state: MancalaState, pit: number): MancalaState {
  const own = (i: number) => state.turn === 1 ? i >= 0 && i < 6 : i > 6 && i < 13;
  if (state.complete || !Number.isInteger(pit) || !own(pit) || !state.pits[pit]) return state;
  const pits = [...state.pits], store = state.turn === 1 ? 6 : 13, skip = state.turn === 1 ? 13 : 6;
  let stones = pits[pit], last = pit, captured = 0; pits[pit] = 0;
  while (stones) { last = (last + 1) % 14; if (last === skip) continue; pits[last]++; stones--; }
  if (own(last) && pits[last] === 1 && pits[12 - last] > 0) {
    captured = pits[12 - last] + 1; pits[store] += captured; pits[last] = 0; pits[12 - last] = 0;
  }
  const complete = pits.slice(0, 6).every(n => n === 0) || pits.slice(7, 13).every(n => n === 0);
  if (complete) for (let i = 0; i < 6; i++) { pits[6] += pits[i]; pits[i] = 0; pits[13] += pits[i + 7]; pits[i + 7] = 0; }
  return { pits, turn: last === store ? state.turn : state.turn === 1 ? 2 : 1, moves: state.moves + 1, complete, last, captured };
}
export const loopRows = 2, loopColumns = 3;
export const edges: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 9 }, (_, i) => { const a = Math.floor(i / 3) * 4 + i % 3; return [a, a + 1] as const; }),
  ...Array.from({ length: 8 }, (_, i) => [i, i + 4] as const),
];
export function cellEdges(cell: number): number[] { const r = Math.floor(cell / 3), c = cell % 3; return [r * 3 + c, (r + 1) * 3 + c, 9 + r * 4 + c, 10 + r * 4 + c]; }
export function singleLoop(selected: readonly number[]): boolean {
  const used = edges.flatMap(([a,b],i) => selected[i] === 1 ? [a,b] : []);
  if (!used.length) return false;
  const vertices = [...new Set(used)];
  if (vertices.some(v => used.filter(n => n === v).length !== 2)) return false;
  const seen = new Set<number>(), pending = [vertices[0]];
  while (pending.length) { const v = pending.pop()!; if (seen.has(v)) continue; seen.add(v); edges.forEach(([a,b],i) => { if (selected[i] === 1 && (a === v || b === v)) pending.push(a === v ? b : a); }); }
  return seen.size === vertices.length;
}
export const loopPuzzles = [
  { name: 'Around the garden', clues: [2,1,2,2,1,2] },
  { name: 'Corner path', clues: [2,3,1,3,2,0] },
  { name: 'Little courtyard', clues: [3,3,1,1,1,0] },
];
export function loopSolved(selected: readonly number[], clues: readonly number[]): boolean { return clues.every((n,c) => cellEdges(c).filter(i => selected[i] === 1).length === n) && singleLoop(selected); }
