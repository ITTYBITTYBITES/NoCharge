// Exact solver for 3×3 tic-tac-toe, used to verify and answer the authored position sheets.
// Boards are 9-character strings in row-major order using '.', 'X' and 'O'.

export function linesFor(size, winLength) {
  const out = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) for (const [dr, dc] of dirs) {
    const cells = [];
    for (let k = 0; k < winLength; k++) {
      const rr = r + dr * k, cc = c + dc * k;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) break;
      cells.push(rr * size + cc);
    }
    if (cells.length === winLength) out.push(cells);
  }
  return out;
}

export const LINES3 = linesFor(3, 3);

export function winnerOf(board) {
  for (const [a, b, c] of LINES3) {
    if (board[a] !== '.' && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

const memo = new Map();

/** Game value from X's point of view: 1 X wins, 0 draw, -1 O wins, under perfect play. */
export function valueOf(board, toMove) {
  const key = `${board}|${toMove}`;
  if (memo.has(key)) return memo.get(key);
  const winner = winnerOf(board);
  let value;
  if (winner) value = winner === 'X' ? 1 : -1;
  else if (!board.includes('.')) value = 0;
  else {
    const next = toMove === 'X' ? 'O' : 'X';
    const values = [];
    for (let i = 0; i < 9; i++) if (board[i] === '.') values.push(valueOf(board.slice(0, i) + toMove + board.slice(i + 1), next));
    value = toMove === 'X' ? Math.max(...values) : Math.min(...values);
  }
  memo.set(key, value);
  return value;
}

/** Cells that achieve the best result for `toMove` under perfect play, in reading order. */
export function bestMoves(board, toMove) {
  const next = toMove === 'X' ? 'O' : 'X';
  const scored = [];
  for (let i = 0; i < 9; i++) if (board[i] === '.') scored.push([i, valueOf(board.slice(0, i) + toMove + board.slice(i + 1), next)]);
  const target = toMove === 'X' ? Math.max(...scored.map(([, v]) => v)) : Math.min(...scored.map(([, v]) => v));
  return scored.filter(([, v]) => v === target).map(([i]) => i);
}

/** Empty cells where `player` would complete a line immediately. */
export function winCells(board, player) {
  const out = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] !== '.') continue;
    const after = board.slice(0, i) + player + board.slice(i + 1);
    if (LINES3.some(line => line.includes(i) && line.every(cell => after[cell] === player))) out.push(i);
  }
  return out;
}

/** Moves for `player` that leave two or more different immediate wins next turn. */
export function forkMoves(board, player) {
  const out = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] !== '.') continue;
    const after = board.slice(0, i) + player + board.slice(i + 1);
    if (winnerOf(after)) continue;
    if (winCells(after, player).length >= 2) out.push(i);
  }
  return out;
}

export const cellName = index => `row ${Math.floor(index / 3) + 1}, column ${(index % 3) + 1}`;
