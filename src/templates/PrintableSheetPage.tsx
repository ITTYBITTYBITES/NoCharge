import { ShareControl } from '../components/ShareControl';
import { PrintableActivityLayout } from '../components/PrintableActivityLayout';
import { PrintableClockModel } from '../components/PrintableClockModel';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { ContentCard } from '../components/ContentCard';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { getRelatedEntries } from '../content/registry';
import { getPublishedPrintableTopics, getPrintableTopicPath } from '../content/printableTopics';
import { getPrintableCategoryPath } from '../content/printableDiscovery';
import { foldAsciiCase } from '../lib/localePinning';
import type { PrintableItem, PrintablePaperSize, PublishedPrintableItem } from '../content/schemas';

const sudoku6 = [
  ['1', '', '3', '', '', '6'],
  ['', '5', '', '1', '', '3'],
  ['2', '', '', '5', '6', ''],
  ['', '6', '1', '', '3', ''],
  ['3', '4', '', '6', '', '2'],
  ['6', '', '2', '', '4', '5'],
] as const;
const sudoku6Solution = [
  ['1', '2', '3', '4', '5', '6'],
  ['4', '5', '6', '1', '2', '3'],
  ['2', '3', '4', '5', '6', '1'],
  ['5', '6', '1', '2', '3', '4'],
  ['3', '4', '5', '6', '1', '2'],
  ['6', '1', '2', '3', '4', '5'],
] as const;
const nonogramRows = ['01010', '01110', '11111', '01110', '00100'] as const;
const wordSearchRows = [
  'STARBSJA',
  'MIZQHYPG',
  'OOFCOMET',
  'OULCTKBS',
  'NARIZQHY',
  'PGBOFWNE',
  'VRDULCTK',
  'OSJARIZQ',
] as const;
const wordSearchWords = ['STAR', 'MOON', 'ORBIT', 'COMET'] as const;
const multiplicationProblems = [[7, 8], [6, 9], [12, 4], [8, 8], [9, 7], [11, 5], [6, 12], [3, 9], [4, 8], [7, 6], [12, 7], [9, 9]] as const;
const miniSudoku = [
  ['1', '2', '', ''],
  ['3', '4', '', ''],
  ['', '', '4', '3'],
  ['', '', '2', ''],
] as const;
const miniSudokuSolution = [
  ['1', '2', '3', '4'],
  ['3', '4', '1', '2'],
  ['2', '1', '4', '3'],
  ['4', '3', '2', '1'],
] as const;
const pixelSailRows = [
  '11111111',
  '11141111',
  '11241111',
  '12241111',
  '12241111',
  '11444411',
  '33333333',
  '33333333',
] as const;
const pixelPalette = [
  { number: '1', name: 'Open sky', color: '#dce8ee' },
  { number: '2', name: 'Golden sail', color: '#e4ba55' },
  { number: '3', name: 'Blue water', color: '#7997a5' },
  { number: '4', name: 'Mast and hull', color: '#45524e' },
] as const;
const mazeRows = [
  '###############',
  'S...#.........#',
  '###.#.#######.#',
  '#.#.#...#...#.#',
  '#.#.###.#.###.#',
  '#.#.....#.#...#',
  '#.#######.#.###',
  '#.......#...#.#',
  '#.#######.###.#',
  '#.........#...#',
  '#.###########.#',
  '#.#.........#.#',
  '#.###.#####.#.#',
  '#.....#.......E',
  '###############',
] as const;
const mazeSolutionPath = [
  [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7],
  [4, 7], [3, 7], [3, 6], [3, 5], [2, 5], [1, 5], [1, 6], [1, 7], [1, 8], [1, 9], [1, 10],
  [1, 11], [1, 12], [1, 13], [2, 13], [3, 13], [4, 13], [5, 13], [5, 12], [5, 11], [6, 11],
  [7, 11], [7, 10], [7, 9], [8, 9], [9, 9], [9, 8], [9, 7], [9, 6], [9, 5], [9, 4], [9, 3],
  [9, 2], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1], [13, 2], [13, 3], [13, 4], [13, 5],
  [12, 5], [11, 5], [11, 6], [11, 7], [11, 8], [11, 9], [11, 10], [11, 11], [12, 11], [13, 11],
  [13, 12], [13, 13],
] as const;
const cipherMessage = 'VPDOO FOXHV OHDG WR ELJ LGHDV';
const cipherSolution = 'SMALL CLUES LEAD TO BIG IDEAS';

function paperLabel(size: PrintablePaperSize): string {
  return size === 'letter' ? 'US Letter · 8.5 × 11 in' : 'A4 · 210 × 297 mm';
}

function answerGrid(rows: readonly (readonly string[])[], label: string) {
  return (
    <div className="printable-answer-grid-wrap">
      <table className="printable-grid printable-answer-grid" aria-label={label}>
        <tbody>{rows.map((row, rowIndex) => (
          <tr key={rowIndex}>{row.map((value, columnIndex) => <td key={columnIndex}>{value}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function SudokuSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="sudoku-puzzle-title">
        <h3 id="sudoku-puzzle-title">Fill the six-by-six grid</h3>
        <p>Every row, column, and outlined two-by-three box uses 1–6 once each.</p>
        <div className="printable-answer-grid-wrap">
          <table className="printable-grid printable-sudoku-grid" role="grid" aria-label="Moonlit 6 by 6 Sudoku puzzle">
            <tbody>{sudoku6.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((value, columnIndex) => (
                <td
                  key={columnIndex}
                  className={`${columnIndex === 2 ? 'is-box-right ' : ''}${rowIndex === 1 || rowIndex === 3 ? 'is-box-bottom' : ''}`.trim()}
                  aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}${value ? `, given ${value}` : ', blank'}`}
                >
                  {value || <span className="printable-write-in-space" aria-hidden="true" />}
                </td>
              ))}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="printable-small-note">Pencil marks are welcome. Start with any row, column, or box that has the fewest empty cells.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="sudoku-answer-title">
        <h3 id="sudoku-answer-title">Answer key</h3>
        <p>Check each row, column, and two-by-three box against the completed grid.</p>
        {answerGrid(sudoku6Solution, 'Completed 6 by 6 Sudoku answer key')}
      </section>
    </>
  );
}

function clueRuns(line: string): number[] {
  const runs: number[] = [];
  let length = 0;
  for (const cell of line) {
    if (cell === '1') length += 1;
    else if (length > 0) { runs.push(length); length = 0; }
  }
  if (length > 0) runs.push(length);
  return runs.length ? runs : [0];
}

function NonogramDrawing({ solution = false }: { solution?: boolean }) {
  const cell = 58;
  const left = 130;
  const top = 145;
  const size = 5;
  const width = left + cell * size + 50;
  const height = top + cell * size + 35;
  const columns = Array.from({ length: size }, (_, column) => nonogramRows.map((row) => row[column]!).join(''));
  return (
    <svg className={`printable-nonogram-svg${solution ? ' printable-nonogram-svg--answer' : ''}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={solution ? 'Completed flower nonogram grid' : 'Blank flower nonogram grid with row and column clues'}>
      <title>{solution ? 'Flower nonogram answer' : 'Flower nonogram puzzle'}</title>
      <desc>Five rows and five columns. Row clues are one and one, three, five, three, and one. Column clues are one, four, four, four, and one.</desc>
      {columns.map((line, column) => clueRuns(line).map((run, index, runs) => (
        <text key={`col-${column}-${index}`} x={left + column * cell + cell / 2} y={top - (runs.length - index - 1) * 24 - 10} textAnchor="middle" className="printable-svg-clue">{run}</text>
      )))}
      {nonogramRows.map((row, rowIndex) => (
        <text key={`row-${rowIndex}`} x={left - 18} y={top + rowIndex * cell + cell / 2 + 6} textAnchor="end" className="printable-svg-clue">{clueRuns(row).join(' ')}</text>
      ))}
      {solution && nonogramRows.flatMap((row, rowIndex) => [...row].map((value, columnIndex) => value === '1' ? (
        <rect key={`fill-${rowIndex}-${columnIndex}`} x={left + columnIndex * cell + 3} y={top + rowIndex * cell + 3} width={cell - 6} height={cell - 6} className="printable-svg-solution-cell" />
      ) : null))}
      <rect x={left} y={top} width={cell * size} height={cell * size} className="printable-svg-grid-outline" />
      {Array.from({ length: size - 1 }, (_, index) => (
        <g key={index}>
          <line x1={left + (index + 1) * cell} y1={top} x2={left + (index + 1) * cell} y2={top + size * cell} className="printable-svg-grid-line" />
          <line x1={left} y1={top + (index + 1) * cell} x2={left + size * cell} y2={top + (index + 1) * cell} className="printable-svg-grid-line" />
        </g>
      ))}
      {Array.from({ length: size - 1 }, (_, index) => index === 1 ? (
        <g key={`region-${index}`}>
          <line x1={left + (index + 1) * cell} y1={top} x2={left + (index + 1) * cell} y2={top + size * cell} className="printable-svg-region-line" />
          <line x1={left} y1={top + (index + 1) * cell} x2={left + size * cell} y2={top + (index + 1) * cell} className="printable-svg-region-line" />
        </g>
      ) : null)}
    </svg>
  );
}

function NonogramSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="nonogram-puzzle-title">
        <h3 id="nonogram-puzzle-title">Use the clues to find the flower</h3>
        <p>Numbers show consecutive filled cells. Leave at least one empty cell between separate runs.</p>
        <div className="printable-vector-frame"><NonogramDrawing /></div>
        <p className="printable-small-note">Fill a square when a clue proves it belongs to a run; use a light X for a confirmed empty square.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="nonogram-answer-title">
        <h3 id="nonogram-answer-title">Answer key</h3>
        <p>The filled cells form a simple flower. The clues—not the picture—are the solving rules.</p>
        <div className="printable-vector-frame"><NonogramDrawing solution /></div>
      </section>
    </>
  );
}

function WordSearchSheet({ found, onFoundChange, showAnswerKey }: {
  found: ReadonlySet<string>;
  onFoundChange: (word: string, checked: boolean) => void;
  showAnswerKey: boolean;
}) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="word-search-puzzle-title">
        <h3 id="word-search-puzzle-title">Find the four hidden words</h3>
        <p>Words run in a straight horizontal, vertical, or diagonal line; they may read in either direction.</p>
        <div className="printable-word-search-layout">
          <table className="printable-grid printable-word-grid" aria-label="Space word search letter grid">
            <tbody>{wordSearchRows.map((row, rowIndex) => (
              <tr key={rowIndex}>{[...row].map((letter, columnIndex) => <td key={columnIndex} aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}, ${letter}`}>{letter}</td>)}</tr>
            ))}</tbody>
          </table>
          <div className="printable-word-list">
            <h4>Word list</h4>
            <ul>{wordSearchWords.map((word) => (
              <li key={word}>
                <label className={found.has(word) ? 'is-found' : undefined}>
                  <input type="checkbox" checked={found.has(word)} onChange={(event) => onFoundChange(word, event.target.checked)} aria-label={`Mark ${word} as found`} />
                  <span>{word}</span>
                </label>
              </li>
            ))}</ul>
          </div>
        </div>
        <p className="printable-small-note">On screen, check off each word as you spot it. On paper, circle the letters and cross off the list.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="word-search-answer-title">
        <h3 id="word-search-answer-title">Answer key</h3>
        <p>Coordinates are row and column numbers, starting from the upper-left corner of the grid.</p>
        <ul className="printable-answer-list">
          <li><strong>STAR:</strong> row 1, columns 1–4, left to right.</li>
          <li><strong>MOON:</strong> column 1, rows 2–5, top to bottom.</li>
          <li><strong>ORBIT:</strong> row 8, column 1 to row 4, column 5, diagonally up and right.</li>
          <li><strong>COMET:</strong> row 3, columns 4–8, left to right.</li>
        </ul>
      </section>
    </>
  );
}

function MultiplicationSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="multiplication-puzzle-title">
        <h3 id="multiplication-puzzle-title">Solve each fact</h3>
        <p>Write one product on the line. When you finish, check a result with the inverse division fact.</p>
        <ol className="printable-math-problems">{multiplicationProblems.map(([left, right], index) => (
          <li key={`${left}-${right}-${index}`}>
            <span className="printable-math-expression">{left} × {right} =</span>
            <span className="printable-writing-line" aria-label="Answer line" />
          </li>
        ))}</ol>
        <aside className="printable-strategy-note"><strong>Try a strategy:</strong> split a factor, use a nearby known fact, or picture equal groups. Show a quick note below if it helps.</aside>
        <div className="printable-reflection-line"><span>My strategy</span><span className="printable-writing-line" aria-label="Strategy writing line" /></div>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="multiplication-answer-title">
        <h3 id="multiplication-answer-title">Answer key</h3>
        <ol className="printable-math-answers">{multiplicationProblems.map(([left, right], index) => (
          <li key={`${left}-${right}-${index}`}>{left} × {right} = {left * right}</li>
        ))}</ol>
      </section>
    </>
  );
}

function ReadingLogSheet() {
  return (
    <section className="printable-activity printable-reading-log" aria-labelledby="reading-log-title">
      <h3 id="reading-log-title">A week of reading</h3>
      <div className="printable-reading-log__identity">
        <p>Name <span className="printable-writing-line" aria-hidden="true" /></p>
        <p>Week of <span className="printable-writing-line" aria-hidden="true" /></p>
      </div>
      <table className="printable-reading-table" aria-label="Five-session weekly reading log">
        <thead><tr><th scope="col">Day / date</th><th scope="col">Title or pages</th><th scope="col">Minutes</th><th scope="col">One detail to remember</th></tr></thead>
        <tbody>{Array.from({ length: 5 }, (_, index) => (
          <tr key={index}><th scope="row">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][index]}</th><td><span className="printable-cell-writing-line" /></td><td><span className="printable-cell-writing-line" /></td><td><span className="printable-cell-writing-line" /></td></tr>
        ))}</tbody>
      </table>
      <div className="printable-reading-reflection"><strong>At the end of the week</strong><p>What would you like to remember, ask, or read next?</p><span className="printable-writing-line" aria-label="Reflection line one" /><span className="printable-writing-line" aria-label="Reflection line two" /></div>
      <p className="printable-small-note">Use this page in whatever way works for you; it is a personal reminder, not a graded record.</p>
    </section>
  );
}

function MiniSudokuSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="mini-sudoku-title">
        <h3 id="mini-sudoku-title">Fill the four-by-four grid</h3>
        <p>Each row, column, and outlined two-by-two box uses 1–4 once each.</p>
        <div className="printable-answer-grid-wrap">
          <table className="printable-grid printable-mini-sudoku-grid" aria-label="Pocket 4 by 4 mini Sudoku puzzle">
            <tbody>{miniSudoku.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((value, columnIndex) => (
                <td
                  key={columnIndex}
                  className={`${columnIndex === 1 ? 'is-mini-box-right ' : ''}${rowIndex === 1 ? 'is-mini-box-bottom' : ''}`.trim()}
                  aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}${value ? `, given ${value}` : ', blank'}`}
                >
                  {value || <span className="printable-write-in-space" aria-hidden="true" />}
                </td>
              ))}</tr>
            ))}</tbody>
          </table>
        </div>
        <p className="printable-small-note">Write small candidate notes lightly, then erase them when a digit is certain.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="mini-sudoku-answer-title">
        <h3 id="mini-sudoku-answer-title">Mini Sudoku answer key</h3>
        <p>Compare the finished grid one row, column, and two-by-two box at a time.</p>
        {answerGrid(miniSudokuSolution, 'Completed 4 by 4 mini Sudoku answer key')}
      </section>
    </>
  );
}

function PixelSailGrid({ solution = false }: { solution?: boolean }) {
  return (
    <div className="printable-answer-grid-wrap">
      <table className={`printable-grid printable-pixel-grid${solution ? ' printable-pixel-grid--answer' : ''}`} aria-label={solution ? 'Completed pixel sail color key' : '8 by 8 numbered pixel sail coloring grid'}>
        <tbody>{pixelSailRows.map((row, rowIndex) => (
          <tr key={rowIndex}>{[...row].map((number, columnIndex) => {
            const shade = pixelPalette.find((item) => item.number === number)!;
            return (
              <td
                key={columnIndex}
                data-pixel-color={solution ? number : undefined}
                aria-label={solution ? shade.name : `Row ${rowIndex + 1}, column ${columnIndex + 1}, color ${number}`}
              >
                {solution ? '' : number}
              </td>
            );
          })}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function ColorByNumberSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="pixel-sail-title">
        <h3 id="pixel-sail-title">Color each numbered pixel</h3>
        <p>Use the four-color guide to reveal a small sailboat. The number is the instruction; use any similar pencil or crayon shade.</p>
        <PixelSailGrid />
        <ul className="printable-color-legend" aria-label="Color-by-number palette">
          {pixelPalette.map((shade) => (
            <li key={shade.number}>
              <span className="printable-color-swatch" style={{ backgroundColor: shade.color }} aria-hidden="true" />
              <strong>{shade.number}</strong><span>{shade.name}</span>
            </li>
          ))}
        </ul>
        <p className="printable-small-note">The numbered sheet stays mostly white to save ink; color the cells by hand.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="pixel-sail-answer-title">
        <h3 id="pixel-sail-answer-title">Completed pixel sail key</h3>
        <p>The palette names and colors correspond to the numbered cells on the puzzle page.</p>
        <PixelSailGrid solution />
      </section>
    </>
  );
}

function MazeDrawing({ solution = false }: { solution?: boolean }) {
  const pathCells = new Set(mazeSolutionPath.map(([row, column]) => `${row}-${column}`));
  return (
    <div
      className={`printable-maze-grid${solution ? ' printable-maze-grid--answer' : ''}`}
      role="img"
      aria-label={solution ? 'Garden maze with one valid route highlighted' : 'Garden maze from the gate at upper left to the greenhouse at lower right'}
      style={{ gridTemplateColumns: `repeat(${mazeRows[0].length}, minmax(0, 1fr))` }}
    >
      {mazeRows.flatMap((row, rowIndex) => [...row].map((cell, columnIndex) => {
        const hasPath = pathCells.has(`${rowIndex}-${columnIndex}`);
        return (
          <span
            key={`${rowIndex}-${columnIndex}`}
            className={[
              'printable-maze-cell',
              cell === '#' ? 'is-wall' : 'is-corridor',
              cell === 'S' ? 'is-start' : '',
              cell === 'E' ? 'is-finish' : '',
              solution && hasPath ? 'is-solution-path' : '',
            ].filter(Boolean).join(' ')}
            aria-hidden="true"
          >
            {cell === 'S' ? 'S' : cell === 'E' ? 'G' : ''}
          </span>
        );
      }))}
    </div>
  );
}

function MazeSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="garden-maze-title">
        <h3 id="garden-maze-title">Find the greenhouse</h3>
        <p>Begin at S, follow the white corridors, and reach G without crossing a shaded wall.</p>
        <div className="printable-maze-frame"><MazeDrawing /></div>
        <p className="printable-small-note">Trace a route lightly with pencil first. The answer key shows one complete path on its own page.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="garden-maze-answer-title">
        <h3 id="garden-maze-answer-title">Garden maze answer key</h3>
        <p>The highlighted corridor is one route from the gate to the greenhouse.</p>
        <div className="printable-maze-frame"><MazeDrawing solution /></div>
      </section>
    </>
  );
}

function LevelDesignSheet() {
  return (
    <section className="printable-activity printable-level-design" aria-labelledby="level-design-title">
      <h3 id="level-design-title">Sketch a tiny playable level</h3>
      <p>Name your level, then design a route another person can follow from start to goal.</p>
      <div className="printable-level-name"><strong>Level name</strong><span className="printable-writing-line" aria-hidden="true" /></div>
      <div className="printable-answer-grid-wrap">
        <table className="printable-grid printable-level-grid" aria-label="Blank 10 by 10 game level design grid">
          <tbody>{Array.from({ length: 10 }, (_, rowIndex) => (
            <tr key={rowIndex}>{Array.from({ length: 10 }, (_, columnIndex) => (
              <td key={columnIndex} aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}, blank design cell`}><span aria-hidden="true" /></td>
            ))}</tr>
          ))}</tbody>
        </table>
      </div>
      <div className="printable-design-symbols" aria-label="Suggested map symbols">
        <span><strong>S</strong> Start</span><span><strong>G</strong> Goal</span><span><strong>#</strong> Wall</span><span><strong>★</strong> Item</span>
      </div>
      <p className="printable-small-note">Leave one open route, add a choice or shortcut, and ask a friend to play-test the sketch.</p>
    </section>
  );
}

function DotsAndBoxesSheet() {
  const columns = ['A', 'B', 'C', 'D', 'E', 'F'];
  return (
    <section className="printable-activity" aria-labelledby="dots-and-boxes-title">
      <h3 id="dots-and-boxes-title">Claim the most boxes</h3>
      <p>Six dots in each direction create a five-by-five board. Draw one edge between neighboring dots per turn.</p>
      <div className="printable-answer-grid-wrap">
        <table className="printable-dots-boxes-grid" aria-label="Six by six Dots and Boxes dot board">
          <thead><tr><th scope="col">Row</th>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>{Array.from({ length: 6 }, (_, rowIndex) => (
            <tr key={rowIndex}>
              <th scope="row">{rowIndex + 1}</th>
              {columns.map((column) => <td key={column} aria-label={`Empty dot at row ${rowIndex + 1}, column ${column}`}><span aria-hidden="true" /></td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="printable-two-player-scores">
        <p><strong>Player A</strong><span className="printable-writing-line" aria-label="Player A score line" /></p>
        <p><strong>Player B</strong><span className="printable-writing-line" aria-label="Player B score line" /></p>
      </div>
      <p className="printable-small-note">Close a box to claim it and take another turn. Count initials when the board is full.</p>
    </section>
  );
}

function BattleshipBoard({ title, id }: { title: string; id: string }) {
  const columns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return (
    <section className="printable-coordinate-board" aria-labelledby={id}>
      <h4 id={id}>{title}</h4>
      <table className="printable-grid printable-battleship-grid" aria-label={title}>
        <thead><tr><th scope="col">#</th>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{Array.from({ length: 8 }, (_, rowIndex) => (
          <tr key={rowIndex}>
            <th scope="row">{rowIndex + 1}</th>
            {columns.map((column) => <td key={column} aria-label={`${column}${rowIndex + 1}, blank`}><span aria-hidden="true" /></td>)}
          </tr>
        ))}</tbody>
      </table>
    </section>
  );
}

function BattleshipSheet() {
  return (
    <section className="printable-activity printable-battleship" aria-labelledby="fleet-grid-title">
      <h3 id="fleet-grid-title">Set up your fleet and track each call</h3>
      <p>Print one copy per player. Keep the Fleet grid secret and use the Shot tracker to record guesses.</p>
      <div className="printable-battleship-boards">
        <BattleshipBoard title="Your fleet · place ships" id="battleship-fleet-title" />
        <BattleshipBoard title="Shots at opponent" id="battleship-shots-title" />
      </div>
      <ul className="printable-fleet-list" aria-label="Ships to place">
        <li>Carrier · 5</li><li>Battleship · 4</li><li>Cruiser · 3</li><li>Submarine · 3</li><li>Destroyer · 2</li>
      </ul>
      <p className="printable-small-note">Call a coordinate such as C4. Mark a hit or miss on the tracker; do not show your fleet grid.</p>
    </section>
  );
}

function UltimateTicTacToeSheet() {
  return (
    <section className="printable-activity" aria-labelledby="ultimate-tic-tac-toe-title">
      <h3 id="ultimate-tic-tac-toe-title">Win three small boards in a row</h3>
      <p>Each nine-cell region is one tic-tac-toe board. Your move sends the next player to the matching small board.</p>
      <div className="printable-answer-grid-wrap">
        <table className="printable-grid printable-ultimate-grid" aria-label="Ultimate Tic-Tac-Toe nine by nine play board">
          <tbody>{Array.from({ length: 9 }, (_, rowIndex) => (
            <tr key={rowIndex}>{Array.from({ length: 9 }, (_, columnIndex) => (
              <td
                key={columnIndex}
                className={`${columnIndex % 3 === 2 && columnIndex < 8 ? 'is-ultimate-box-right ' : ''}${rowIndex % 3 === 2 && rowIndex < 8 ? 'is-ultimate-box-bottom' : ''}`.trim()}
                aria-label={`Mini-board row ${Math.floor(rowIndex / 3) + 1}, column ${Math.floor(columnIndex / 3) + 1}; cell ${rowIndex % 3 + 1}, ${columnIndex % 3 + 1}`}
              />
            ))}</tr>
          ))}</tbody>
        </table>
      </div>
      <div className="printable-ultimate-tracker">
        <strong>Mini-board status tracker</strong>
        <table aria-label="Nine mini-board status tracker">
          <tbody>{Array.from({ length: 3 }, (_, rowIndex) => (
            <tr key={rowIndex}>{Array.from({ length: 3 }, (_, columnIndex) => {
              const number = rowIndex * 3 + columnIndex + 1;
              return <td key={number} aria-label={`Mini-board ${number} status blank`}><span>{number}</span></td>;
            })}</tr>
          ))}</tbody>
        </table>
      </div>
      <p className="printable-small-note">Mark won or drawn mini-boards in the tracker. If a player is sent to a finished board, they choose any unfinished one.</p>
    </section>
  );
}

function HangmanSheet() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return (
    <section className="printable-activity printable-hangman" aria-labelledby="two-player-hangman-title">
      <h3 id="two-player-hangman-title">Choose a word, then guess together</h3>
      <div className="printable-hangman-roles">
        <p><strong>Word keeper</strong><span className="printable-writing-line" aria-label="Word keeper name line" /></p>
        <p><strong>Guesser</strong><span className="printable-writing-line" aria-label="Guesser name line" /></p>
      </div>
      <p className="printable-hangman-category">Optional category or clue <span className="printable-writing-line" aria-label="Category or clue line" /></p>
      <div className="printable-hangman-blanks" role="group" aria-label="Twelve possible letter spaces">
        {Array.from({ length: 12 }, (_, index) => <span key={index} aria-label={`Letter ${index + 1} blank`} />)}
      </div>
      <div className="printable-hangman-tracker">
        <strong>Wrong guesses · stop at six</strong>
        <div role="group" aria-label="Six miss markers">
          {Array.from({ length: 6 }, (_, index) => <span key={index} aria-label={`Miss ${index + 1} marker`} />)}
        </div>
      </div>
      <div className="printable-hangman-alphabet" aria-label="Alphabet to cross off as letters are guessed">
        {[...letters].map((letter) => <span key={letter}>{letter}</span>)}
      </div>
      <p className="printable-small-note">Guess one new letter per turn. Reveal a matching letter or add a miss; swap roles after the word is solved or six misses are used.</p>
    </section>
  );
}

function ScorecardSheet() {
  return (
    <section className="printable-activity printable-scorecard" aria-labelledby="game-night-scorecard-title">
      <h3 id="game-night-scorecard-title">Record a friendly game night</h3>
      <p>Write names, choose a scoring rule before play, and keep one round per row.</p>
      <div className="printable-scorecard-table-wrap">
        <table className="printable-scorecard-table" aria-label="Six-player eight-round scorecard with totals">
          <thead>
            <tr><th scope="col">Round</th>{Array.from({ length: 6 }, (_, index) => <th scope="col" key={index}>Player {index + 1}<span className="printable-scorecard-name-line" /></th>)}</tr>
          </thead>
          <tbody>{Array.from({ length: 8 }, (_, index) => (
            <tr key={index}><th scope="row">{index + 1}</th>{Array.from({ length: 6 }, (_, playerIndex) => <td key={playerIndex} aria-label={`Round ${index + 1}, player ${playerIndex + 1}, score blank`} />)}</tr>
          ))}</tbody>
          <tfoot><tr><th scope="row">Total</th>{Array.from({ length: 6 }, (_, index) => <td key={index} aria-label={`Player ${index + 1} total blank`} />)}</tr></tfoot>
        </table>
      </div>
      <div className="printable-scorecard-notes"><strong>Game / house rule</strong><span className="printable-writing-line" aria-hidden="true" /></div>
      <p className="printable-small-note">Use the total row only after everyone agrees whether a high or low score wins.</p>
    </section>
  );
}

function CryptogramSheet({ showAnswerKey }: { showAnswerKey: boolean }) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return (
    <>
      <section className="printable-activity" aria-labelledby="caesar-cryptogram-title">
        <h3 id="caesar-cryptogram-title">Decode the hidden message</h3>
        <p>Hint: each coded letter is three places ahead of its original. Move back three; wrap from A to Z.</p>
        <p className="printable-cipher-message" aria-label={`Encoded message: ${cipherMessage}`}>{cipherMessage}</p>
        <div className="printable-cipher-answer"><strong>Decoded message</strong><span className="printable-writing-line" aria-label="Decoded message writing line" /></div>
        <div className="printable-cipher-map" aria-label="Cipher-to-plain letter mapping notes">
          {[...alphabet].map((letter) => (
            <span className="printable-cipher-map__cell" key={letter}><strong>{letter}</strong><span aria-hidden="true" /></span>
          ))}
        </div>
        <p className="printable-small-note">Write a plain letter below each code letter you have worked out. Spaces between words are already shown.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="caesar-cryptogram-answer-title">
        <h3 id="caesar-cryptogram-answer-title">Cryptogram answer key</h3>
        <p><strong>{cipherMessage}</strong></p>
        <p className="printable-cipher-solution">{cipherSolution}.</p>
        <p>Each coded letter shifts three places forward in the alphabet; decoding shifts three places back.</p>
      </section>
    </>
  );
}

function SheetContent({ entry, showAnswerKey, foundWords, onWordFoundChange }: {
  entry: PrintableItem;
  showAnswerKey: boolean;
  foundWords: ReadonlySet<string>;
  onWordFoundChange: (word: string, checked: boolean) => void;
}) {
  if (entry.sheetData) {
    const { prompts, grid, answers, passage, example, vocabulary, clockModel, fractionModel, logicGroups, activity, responseLines = 1 } = entry.sheetData;
    return <>
      <section className={`printable-activity${entry.sheetType === 'worksheet' ? ' printable-worksheet' : ''}${logicGroups ? ' printable-logic-activity' : ''}${activity ? ' printable-paper-activity' : ''}`} aria-label={entry.title}>
        {passage && <div className="printable-passage"><h3>Read first</h3>{passage.split('\n').map((line, index) => <p key={index}>{line}</p>)}</div>}
        {example && <p className="printable-worked-example"><strong>Example: </strong>{example}</p>}
        {vocabulary && <dl className="printable-vocabulary" aria-label="Key vocabulary">{vocabulary.map(({ term, definition }) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl>}
        {fractionModel && <figure className="printable-fraction-model"><svg viewBox="0 0 360 65" role="img" aria-label={`${fractionModel.numerator} of ${fractionModel.denominator} equal parts shaded in one whole`}>
          {Array.from({ length: fractionModel.denominator }, (_, i) => <rect key={i} x={5 + i * 350 / fractionModel.denominator} y="5" width={350 / fractionModel.denominator} height="50" fill={i < fractionModel.numerator ? '#555' : 'white'} stroke="black" strokeWidth="2" />)}
        </svg><figcaption>{fractionModel.explanation}</figcaption></figure>}
        {clockModel && <PrintableClockModel {...clockModel} />}
        {grid && <div className={entry.sheetType === 'mini-sudoku' ? 'printable-authored-sudoku' : undefined}>{answerGrid(grid, `${entry.title} working grid`)}</div>}
        <ol className="printable-authored-prompts">{prompts.map((prompt) => <li key={prompt}><p>{prompt}</p>{Array.from({ length: logicGroups || activity ? 0 : responseLines }, (_, index) => <div className="printable-response-line" aria-hidden="true" key={index} />)}</li>)}</ol>
        {activity && <PrintableActivityLayout activity={activity} />}
        {logicGroups && <div className="printable-logic-matrices">{[[0, 1], [0, 2], [1, 2]].map(([a, b]) => <table className="printable-logic-matrix" key={`${a}-${b}`}>
          <caption>{logicGroups[a].label} × {logicGroups[b].label}</caption>
          <thead><tr><th scope="col">{logicGroups[a].label} ↓</th>{logicGroups[b].members.map(member => <th scope="col" key={member}>{member}</th>)}</tr></thead>
          <tbody>{logicGroups[a].members.map(member => <tr key={member}><th scope="row">{member}</th>{logicGroups[b].members.map(other => <td key={other}><span className="sr-only">Blank: {member} / {other}</span></td>)}</tr>)}</tbody>
        </table>)}</div>}
      </section>
      {answers && <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-label="Answer key">
        <h3>Answer key</h3>
        <ol>{answers.map((answer, index) => <li key={index}>{answer}</li>)}</ol>
      </section>}
    </>;
  }
  switch (entry.sheetType) {
    case 'worksheet': return null; // Publication validation requires authored worksheet data.
    case 'sudoku': return <SudokuSheet showAnswerKey={showAnswerKey} />;
    case 'nonogram': return <NonogramSheet showAnswerKey={showAnswerKey} />;
    case 'word-search': return <WordSearchSheet found={foundWords} onFoundChange={onWordFoundChange} showAnswerKey={showAnswerKey} />;
    case 'math-practice': return <MultiplicationSheet showAnswerKey={showAnswerKey} />;
    case 'reading-log': return <ReadingLogSheet />;
    case 'mini-sudoku': return <MiniSudokuSheet showAnswerKey={showAnswerKey} />;
    case 'maze': return <MazeSheet showAnswerKey={showAnswerKey} />;
    case 'color-by-number': return <ColorByNumberSheet showAnswerKey={showAnswerKey} />;
    case 'level-design': return <LevelDesignSheet />;
    case 'dots-and-boxes': return <DotsAndBoxesSheet />;
    case 'battleship': return <BattleshipSheet />;
    case 'ultimate-tic-tac-toe': return <UltimateTicTacToeSheet />;
    case 'hangman': return <HangmanSheet />;
    case 'scorecard': return <ScorecardSheet />;
    case 'cryptogram': return <CryptogramSheet showAnswerKey={showAnswerKey} />;
  }
}

export function PrintableSheetPage({ entry }: { entry: PublishedPrintableItem }) {
  const [controlsReady, setControlsReady] = useState(false);
  useEffect(() => setControlsReady(true), []);
  const [paperSize, setPaperSize] = useState<PrintablePaperSize>('letter');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [foundWords, setFoundWords] = useState<ReadonlySet<string>>(() => new Set());
  const topic = getPublishedPrintableTopics().find(candidate => candidate.entries.some(sheet => sheet.id === entry.id));
  const related = getRelatedEntries(entry, 4);
  const wordSearchProgress = `${foundWords.size} of ${wordSearchWords.length} words marked found.`;

  const updateWordFound = (word: string, checked: boolean) => {
    setFoundWords((current) => {
      const next = new Set(current);
      if (checked) next.add(word);
      else next.delete(word);
      return next;
    });
  };

  return (
    <article className="page-container printable-page" data-printable-page={entry.slug}>
      <div className="printable-page__intro">
        <PageIntro
          eyebrow={`Printables / ${entry.category}`}
          title={entry.title}
          lead={entry.summary}
          breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: entry.category, href: getPrintableCategoryPath(entry.category) }, ...(topic ? [{ label: topic.name, href: getPrintableTopicPath(topic.slug) }] : []), { label: entry.title }]}
          status={false}
        />
        <ShareControl title={entry.title} text={entry.summary} url={`https://nocharge.net/printables/${entry.slug}/`} image="https://nocharge.net/og-nocharge.png" pinterest />
        <div className="printable-page__metadata"><span>Free browser printable</span><span aria-hidden="true">·</span><span>US Letter and A4</span><span aria-hidden="true">·</span><span>Portrait</span></div>
      </div>

      <AdSlot slotId="printables-detail-header" />

      <div className="printable-page-tools" data-print-controls role="group" aria-label="Printable page controls">
        <label className="printable-paper-select">
          <span>Paper size</span>
          <select aria-label="Paper size" disabled={!controlsReady} value={paperSize} onChange={(event) => setPaperSize(event.target.value as PrintablePaperSize)}>
            {entry.paperSizes.map((size) => <option key={size} value={size}>{paperLabel(size)}</option>)}
          </select>
        </label>
        {entry.answerKeyAvailable && (
          <button
            className="button button--secondary"
            type="button"
            disabled={!controlsReady}
            aria-expanded={showAnswerKey}
            aria-controls="printable-answer-key"
            onClick={() => setShowAnswerKey((visible) => !visible)}
          >
            {showAnswerKey ? 'Hide answer key' : 'Show answer key'}
          </button>
        )}
        <button className="button button--primary" type="button" disabled={!controlsReady} onClick={() => window.print()}>Print or save as PDF</button>
        <p className="printable-controls-note" aria-live="polite">
          {entry.sheetType === 'word-search' ? `${wordSearchProgress} ` : ''}
          {paperLabel(paperSize)} selected. Preview before printing.
          {showAnswerKey ? ' The answer key is included on a separate page.' : ''}
        </p>
      </div>

      <section className="printable-sheet" data-printable-sheet={entry.slug} data-paper-size={paperSize} aria-label={`${entry.title} printable page`}>
        <header className="printable-sheet__header">
          <p className="printable-sheet__eyebrow">NoCharge Printables <span aria-hidden="true">·</span> {entry.category}</p>
          <h2>{entry.title}</h2>
          <p className="printable-sheet__directions">{entry.instructions}</p>
          <p className="printable-sheet__paper-label">{paperLabel(paperSize)} · Portrait</p>
        </header>
        <SheetContent entry={entry} showAnswerKey={showAnswerKey} foundWords={foundWords} onWordFoundChange={updateWordFound} />
        <footer className="printable-sheet__footer">
          <span>A quiet page for curious minds</span>
          <a href="https://nocharge.net/printables/">nocharge.net</a>
        </footer>
      </section>

      <AdSlot slotId="printables-detail-below-sheet" />

      <div className="printable-page__after" data-print-controls>
        <p className="printable-page__note">These sheets are built from local HTML and vector artwork. The selected paper size, checked words, and answer-key preference stay in this page; writing on a printed copy never travels back to NoCharge.</p>
        <section className="printable-page__related" aria-labelledby="printable-related-title">
          <SectionHeading id="printable-related-title" eyebrow="Keep exploring" title="Related games, tools, and guides." />
          <div className="catalog-grid catalog-grid--related">
            {related.map((relatedEntry) => <ContentCard key={relatedEntry.id} entry={relatedEntry} compact />)}
          </div>
        </section>
        <p className="printable-page__back"><Link to={getPrintableCategoryPath(entry.category)}>← More {foldAsciiCase(entry.category)} sheets</Link><span aria-hidden="true"> · </span><Link to="/printables/">All printables</Link></p>
      </div>
    </article>
  );
}
