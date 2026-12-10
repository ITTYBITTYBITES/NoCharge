export type Direction = 'up' | 'right' | 'down' | 'left';
const delta = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] } as const;
export const warehouseLevels = [
  ['#######', '#     #', '#  .  #', '#  $  #', '#  @  #', '#     #', '#######'],
  ['#######', '#     #', '# . . #', '# $ $ #', '#  @  #', '#     #', '#######'],
  ['#######', '# .   #', '# $  ##', '#   $ #', '# # . #', '# @   #', '#######'],
  ['#######', '#  .  #', '#  $  #', '# # # #', '# $ . #', '# @   #', '#######'],
  ['#######', '# . . #', '#     #', '# $ $ #', '#  #  #', '#  @  #', '#######'],
] as const;
export interface WarehouseState { player: number; crates: readonly number[]; moves: number; pushes: number }
export function warehouseStart(level: readonly string[]): WarehouseState {
  const cells = level.join('');
  return { player: cells.indexOf('@'), crates: [...cells].flatMap((c, i) => c === '$' ? [i] : []), moves: 0, pushes: 0 };
}
export function warehouseWon(level: readonly string[], state: WarehouseState): boolean {
  const cells = level.join('');
  return state.crates.every(index => cells[index] === '.') && state.crates.length > 0;
}
export function warehouseStep(level: readonly string[], state: WarehouseState, direction: Direction): WarehouseState {
  if (warehouseWon(level, state)) return state;
  const width = level[0].length, cells = level.join('');
  const [dr, dc] = delta[direction];
  const adjacent = (index: number) => {
    const r = Math.floor(index / width) + dr, c = index % width + dc;
    return r < 0 || r >= level.length || c < 0 || c >= width ? -1 : r * width + c;
  };
  const target = adjacent(state.player);
  if (target < 0 || cells[target] === '#') return state;
  const crate = state.crates.includes(target);
  const beyond = adjacent(target);
  if (crate && (beyond < 0 || cells[beyond] === '#' || state.crates.includes(beyond))) return state;
  return { player: target, crates: crate ? state.crates.map(index => index === target ? beyond : index) : state.crates, moves: state.moves + 1, pushes: state.pushes + (crate ? 1 : 0) };
}
// Bits: north 1, east 2, south 4, west 8. Every pipe has exactly two openings.
export function rotatePipe(mask: number): number { return ((mask << 1) & 15) | ((mask >> 3) & 1); }
export const pipePaths: readonly (readonly number[])[] = [
  [0,1,2,3,4,9,14,19,24],
  [0,5,10,15,20,21,22,23,24],
  [0,1,6,7,12,13,18,19,24],
  [0,5,6,7,8,13,12,17,22,23,24],
  [0,1,2,7,6,11,16,17,18,13,14,19,24],
];
function opening(from: number, to: number): number { return to === from - 5 ? 1 : to === from + 1 ? 2 : to === from + 5 ? 4 : 8; }
export function pipeSolution(level: number): number[] {
  const path = pipePaths[level];
  const cells: number[] = Array.from({ length: 25 }, (_, i) => i % 2 ? 3 : 5);
  path.forEach((cell, i) => { cells[cell] = (i === 0 ? 8 : opening(cell, path[i - 1])) | (i === path.length - 1 ? 2 : opening(cell, path[i + 1])); });
  return cells;
}
export function pipeStart(level: number): number[] {
  return pipeSolution(level).map((mask, i) => {
    for (let n = 0; n < (i + level) % 3 + 1; n++) mask = rotatePipe(mask);
    return mask;
  });
}
export function connectedPipes(cells: readonly number[]): Set<number> {
  if (!(cells[0] & 8)) return new Set();
  const seen = new Set([0]), queue = [0];
  for (let i = 0; i < queue.length; i++) {
    const from = queue[i];
    for (const [bit, opposite, dr, dc] of [[1,4,-1,0],[2,8,0,1],[4,1,1,0],[8,2,0,-1]]) {
      const row = Math.floor(from / 5) + dr, col = from % 5 + dc, next = row * 5 + col;
      if (row < 0 || row > 4 || col < 0 || col > 4 || !(cells[from] & bit) || !(cells[next] & opposite) || seen.has(next)) continue;
      seen.add(next); queue.push(next);
    }
  }
  return seen;
}
export function pipeWon(cells: readonly number[]): boolean { return Boolean(cells[24] & 2) && connectedPipes(cells).has(24); }
