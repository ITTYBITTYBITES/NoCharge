// Dots & Boxes geometry for the authored printable batches. Mirrors dotsBoardGeometry() in
// src/content/paperActivities.ts: '#' cells are playable boxes, every box corner is a dot, and an
// edge exists wherever at least one neighbouring box is playable. Positions are analysed with the
// standard rules: a box is claimable when three sides are drawn, and a move is "safe" when every box
// it touches already has at most one drawn side (so it hands no box to the opponent).

export function dotsGeometry(mask) {
  const rows = mask.length;
  const columns = mask[0].length;
  const playable = (r, c) => r >= 0 && c >= 0 && r < rows && c < columns && mask[r][c] === '#';
  const edges = [];
  const index = new Map();
  const add = (orientation, row, column) => {
    index.set(`${orientation}${row},${column}`, edges.length);
    edges.push({ orientation, row, column });
  };
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) if (playable(r - 1, c) || playable(r, c)) add('h', r, c);
  for (let r = 0; r < rows; r++) for (let c = 0; c <= columns; c++) if (playable(r, c - 1) || playable(r, c)) add('v', r, c);
  const boxes = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    if (!playable(r, c)) continue;
    boxes.push({ row: r, column: c, edgeIds: [index.get(`h${r},${c}`), index.get(`h${r + 1},${c}`), index.get(`v${r},${c}`), index.get(`v${r},${c + 1}`)] });
  }
  const boxesOfEdge = edges.map(() => []);
  boxes.forEach((box, boxIndex) => box.edgeIds.forEach(id => boxesOfEdge[id].push(boxIndex)));
  const idOf = edge => index.get(`${edge.orientation}${edge.row},${edge.column}`);
  return { rows, columns, edges, boxes, boxesOfEdge, idOf };
}

/** Summarise a position. `drawn` is a Set of edge ids. */
export function analyzeDots(geo, drawn) {
  const sides = box => box.edgeIds.filter(id => drawn.has(id)).length;
  const claimable = geo.boxes.map((box, i) => ({ box, i, sides: sides(box) })).filter(item => item.sides === 3).map(item => item.box);
  const safe = id => !drawn.has(id) && geo.boxesOfEdge[id].every(boxIndex => sides(geo.boxes[boxIndex]) <= 1);
  const undrawn = geo.edges.map((_, id) => id).filter(id => !drawn.has(id));
  const safeMoves = undrawn.filter(safe);
  return { claimable, undrawn, safeMoves, safe };
}

export const boxName = box => `row ${box.row + 1}, column ${box.column + 1}`;
