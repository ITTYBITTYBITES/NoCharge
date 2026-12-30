import { ShareControl } from '../components/ShareControl';
import { PrintableActivityLayout } from '../components/PrintableActivityLayout';
import { PrintableClockModel } from '../components/PrintableClockModel';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Link } from 'react-router';
import { trackNoChargeEvent } from '../integrations/analytics';
import { useT } from '../i18n/useT';
import { AdSlot } from '../components/AdSlot';
import { ContentCard } from '../components/ContentCard';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { printableSheetLead } from '../content/printableTopicPresentation';
import { getPublishedPrintableTopics, getPrintableTopicPath } from '../content/printableTopics';
import { getRelatedManifestEntries } from '../content/manifest';
import { getPrintableCategoryPath } from '../content/printableDiscovery';
import { gardenPathMazeRows as mazeRows, gardenPathMazeSolutionPath as mazeSolutionPath } from '../content/garden-path-maze';
import { foldAsciiCase } from '../lib/localePinning';
import { printableDifficultyLabel, readSudokuDifficulty } from '../lib/printableDifficulty';
import type { PrintableItem, PrintablePaperSize, PublishedPrintableItem } from '../content/schemas';
import type { DotsBoxesActivity, DotsEdge, NonogramActivity, TicTacToeActivity, WordDirection, WordSearchActivity } from '../content/paperActivities';
import { dotsBoardGeometry } from '../content/paperActivities';
import { LevelDesignWorksheet } from './LevelDesignWorksheet';
import { LevelDesignSheetLinks } from '../components/LevelDesignSheetLinks';

const multiplicationProblems = [[7, 8], [6, 9], [12, 4], [8, 8], [9, 7], [11, 5], [6, 12], [3, 9], [4, 8], [7, 6], [12, 7], [9, 9]] as const;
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
const cipherMessage = 'VPDOO FOXHV OHDG WR ELJ LGHDV';
const cipherSolution = 'SMALL CLUES LEAD TO BIG IDEAS';

function paperLabel(size: PrintablePaperSize): string {
  return size === 'letter' ? 'US Letter · 8.5 × 11 in' : 'A4 · 210 × 297 mm';
}

const PRINT_EVENT_DEDUPE_MS = 1000;

/** Heavy lines follow the box or the authored irregular region, so 4×4, 6×6, 9×9 and jigsaw sheets all draw their own borders. */
function sudokuBorderClass(grid: readonly (readonly string[])[], regions: readonly (readonly string[])[] | undefined, row: number, column: number): string {
  const size = grid.length;
  const [boxRows, boxCols] = size === 4 ? [2, 2] : size === 6 ? [2, 3] : [3, 3];
  const regionAt = (r: number, c: number) => (regions ? regions[r]?.[c] : `${Math.floor(r / boxRows)}:${Math.floor(c / boxCols)}`);
  const here = regionAt(row, column);
  const right = column === size - 1 || regionAt(row, column + 1) !== here;
  const bottom = row === size - 1 || regionAt(row + 1, column) !== here;
  return `${right ? 'is-box-right ' : ''}${bottom ? 'is-box-bottom' : ''}`;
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

const DIRECTION_TEXT: Readonly<Record<WordDirection, string>> = {
  E: 'left to right', W: 'right to left', S: 'top to bottom', N: 'bottom to top',
  SE: 'diagonally down and to the right', SW: 'diagonally down and to the left',
  NE: 'diagonally up and to the right', NW: 'diagonally up and to the left',
};

/** Static SVG drawn from authored clues; the solution overlay is the verified bitmap. */
function NonogramDrawing({ activity, solution = false }: { activity: NonogramActivity; solution?: boolean }) {
  const size = activity.solution.length;
  const cell = size <= 5 ? 44 : size <= 8 ? 34 : 28;
  const longestRowClue = Math.max(...activity.rows.map(clue => (clue.length ? clue : [0]).join(' ').length));
  const tallestColumnClue = Math.max(...activity.columns.map(clue => clue.length || 1));
  const left = Math.max(60, longestRowClue * 9 + 22);
  const top = tallestColumnClue * 24 + 16;
  const width = left + cell * size + 12;
  const height = top + cell * size + 12;
  const describe = (clues: readonly (readonly number[])[]) => clues.map(clue => (clue.length ? clue.join(' ') : '0')).join('; ');
  const label = `${size} by ${size} nonogram. Row clues, top to bottom: ${describe(activity.rows)}. Column clues, left to right: ${describe(activity.columns)}.`;
  const regionLines = Array.from({ length: size - 1 }, (_, index) => index + 1).filter(index => size > 5 && index % 5 === 0);
  return (
    <svg className={`printable-nonogram-svg${solution ? ' printable-nonogram-svg--answer' : ''}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={solution ? `Finished ${size} by ${size} nonogram picture` : label}>
      <title>{solution ? 'Nonogram answer' : 'Nonogram puzzle'}</title>
      <desc>{label}</desc>
      {activity.columns.flatMap((clue, column) => (clue.length ? clue : [0]).map((run, index, runs) => (
        <text key={`col-${column}-${index}`} x={left + column * cell + cell / 2} y={top - (runs.length - index - 1) * 24 - 8} textAnchor="middle" className="printable-svg-clue">{run}</text>
      )))}
      {activity.rows.map((clue, rowIndex) => (
        <text key={`row-${rowIndex}`} x={left - 10} y={top + rowIndex * cell + cell / 2 + 6} textAnchor="end" className="printable-svg-clue">{(clue.length ? clue : [0]).join(' ')}</text>
      ))}
      {solution && activity.solution.flatMap((row, rowIndex) => [...row].map((value, columnIndex) => value === '#' ? (
        <rect key={`fill-${rowIndex}-${columnIndex}`} x={left + columnIndex * cell + 3} y={top + rowIndex * cell + 3} width={cell - 6} height={cell - 6} className="printable-svg-solution-cell" />
      ) : null))}
      <rect x={left} y={top} width={cell * size} height={cell * size} className="printable-svg-grid-outline" />
      {Array.from({ length: size - 1 }, (_, index) => (
        <g key={index}>
          <line x1={left + (index + 1) * cell} y1={top} x2={left + (index + 1) * cell} y2={top + size * cell} className="printable-svg-grid-line" />
          <line x1={left} y1={top + (index + 1) * cell} x2={left + size * cell} y2={top + (index + 1) * cell} className="printable-svg-grid-line" />
        </g>
      ))}
      {regionLines.map(index => (
        <g key={`region-${index}`}>
          <line x1={left + index * cell} y1={top} x2={left + index * cell} y2={top + size * cell} className="printable-svg-region-line" />
          <line x1={left} y1={top + index * cell} x2={left + size * cell} y2={top + index * cell} className="printable-svg-region-line" />
        </g>
      ))}
    </svg>
  );
}

function NonogramSheet({ activity, prompts, showAnswerKey }: { activity: NonogramActivity; prompts: readonly string[]; showAnswerKey: boolean }) {
  return (
    <>
      <section className="printable-activity" aria-labelledby="nonogram-puzzle-title">
        <h3 id="nonogram-puzzle-title">Use the clues to uncover the picture</h3>
        <p>Row numbers read left to right and column numbers read top to bottom. Each number is one run of filled squares, and runs are separated by at least one empty square.</p>
        <ol className="printable-authored-prompts">{prompts.map(prompt => <li key={prompt}><p>{prompt}</p></li>)}</ol>
        <div className="printable-vector-frame"><NonogramDrawing activity={activity} /></div>
        <p className="printable-small-note">Fill a square when a clue proves it; use a light X for a confirmed empty square.</p>
      </section>
      <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="nonogram-answer-title">
        <h3 id="nonogram-answer-title">Answer key</h3>
        <p>{activity.tier === 'trial-check' ? 'This picture needs one checked guess; the finished grid is below.' : 'The clues alone reach the finished grid below, with no guessing.'}</p>
        <div className="printable-vector-frame"><NonogramDrawing activity={activity} solution /></div>
      </section>
    </>
  );
}

function WordSearchSheet({ activity, prompts, found, onFoundChange, showAnswerKey }: {
  activity: WordSearchActivity;
  prompts: readonly string[];
  found: ReadonlySet<string>;
  onFoundChange: (word: string, checked: boolean) => void;
  showAnswerKey: boolean;
}) {
  const dense = activity.size >= 13;
  return (
    <>
      <section className="printable-activity" aria-labelledby="word-search-puzzle-title">
        <h3 id="word-search-puzzle-title">Find the {activity.words.length} hidden words</h3>
        <ol className="printable-authored-prompts">{prompts.map(prompt => <li key={prompt}><p>{prompt}</p></li>)}</ol>
        <div className="printable-word-search-layout">
          <table className={`printable-grid printable-word-grid${dense ? ' printable-word-grid--dense' : ''}`} aria-label={`${activity.size} by ${activity.size} letter grid`}>
            <tbody>{activity.grid.map((row, rowIndex) => (
              <tr key={rowIndex}>{[...row].map((letter, columnIndex) => <td key={columnIndex} aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}, ${letter}`}>{letter}</td>)}</tr>
            ))}</tbody>
          </table>
          <div className="printable-word-list">
            <h4>Word list</h4>
            <ul>{activity.words.map(({ word }) => (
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
          {activity.words.map(placement => (
            <li key={placement.word}><strong>{placement.word}:</strong> row {placement.row}, column {placement.column}, {DIRECTION_TEXT[placement.direction]}.</li>
          ))}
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

const DOTS_VARIANT_TEXT: Readonly<Record<DotsBoxesActivity['variant'], string>> = {
  classic: 'Classic rules: completing a box claims it, and the same player draws again.',
  'chain-bonus': 'Chain bonus: completing a box claims it and draws again; each run of two or more boxes claimed in one turn adds +1.',
  team: 'Team play: two teams of two; each team totals its own boxes and draws alternate within the team.',
};

/** Dots and the lines already drawn; lettered candidate lines are dashed so they can be compared. */
function DotsBoardDiagram({ activity }: { activity: DotsBoxesActivity }) {
  const geometry = dotsBoardGeometry(activity.mask);
  const step = 44, pad = 24;
  const width = geometry.columns * step + pad * 2, height = geometry.rows * step + pad * 2;
  const x = (column: number) => pad + column * step;
  const y = (row: number) => pad + row * step;
  const segment = (edge: DotsEdge) => (edge.orientation === 'h'
    ? { x1: x(edge.column), y1: y(edge.row), x2: x(edge.column + 1), y2: y(edge.row) }
    : { x1: x(edge.column), y1: y(edge.row), x2: x(edge.column), y2: y(edge.row + 1) });
  const middle = (edge: DotsEdge) => (edge.orientation === 'h'
    ? { x: x(edge.column) + step / 2, y: y(edge.row) }
    : { x: x(edge.column), y: y(edge.row) + step / 2 });
  return (
    <svg className="printable-dots-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${geometry.rows} by ${geometry.columns} box Dots and Boxes board${activity.drawn.length ? ', with lines already drawn' : ''}`}>
      {geometry.dots.map(dot => <circle key={`${dot.row}-${dot.column}`} cx={x(dot.column)} cy={y(dot.row)} r="3.4" fill="#111" />)}
      {activity.drawn.map(edge => <line key={`${edge.orientation}${edge.row},${edge.column}`} {...segment(edge)} stroke="#111" strokeWidth="5" strokeLinecap="round" />)}
      {(activity.candidates ?? []).map(({ label, edge }) => {
        const point = middle(edge);
        return (
          <g key={label}>
            <line {...segment(edge)} stroke="#111" strokeWidth="2" strokeDasharray="5 4" />
            <circle cx={point.x} cy={point.y} r="10" fill="#fff" stroke="#111" strokeWidth="1.5" />
            <text x={point.x} y={point.y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#111">{label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function DotsTracker({ activity, boxCount }: { activity: DotsBoxesActivity; boxCount: number }) {
  const rounds = Array.from({ length: activity.rounds }, (_, index) => index + 1);
  if (activity.tracker === 'score-rounds') {
    return (
      <>
        <table className="printable-dots-table" aria-label="Score by round">
          <thead><tr><th scope="col">Player</th>{rounds.map(round => <th key={round} scope="col">Round {round}</th>)}<th scope="col">Total</th></tr></thead>
          <tbody>{['Player A', 'Player B'].map(name => (
            <tr key={name}><th scope="row">{name}</th>{rounds.map(round => <td key={round} aria-label={`${name}, round ${round}`} />)}<td /></tr>
          ))}</tbody>
        </table>
        <p className="printable-small-note">Redraw a fresh copy of the board for each round, and write the boxes each player claims.</p>
      </>
    );
  }
  if (activity.tracker === 'match-of-three') {
    return (
      <table className="printable-dots-table" aria-label="Match of three games">
        <thead><tr><th scope="col">Game</th>{rounds.map(game => <th key={game} scope="col">Game {game}</th>)}</tr></thead>
        <tbody>
          {['Boxes, Player A', 'Boxes, Player B', 'Game winner'].map(label => (
            <tr key={label}><th scope="row">{label}</th>{rounds.map(game => <td key={game} aria-label={`${label}, game ${game}`} />)}</tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (activity.tracker === 'team-par') {
    const par = boxCount / 2;
    return (
      <table className="printable-dots-table" aria-label={`Team scores against par ${par}`}>
        <thead><tr><th scope="col">Team</th>{rounds.map(round => <th key={round} scope="col">Round {round}</th>)}<th scope="col">Total</th><th scope="col">Par {Number.isInteger(par) ? par : par.toFixed(1)}</th></tr></thead>
        <tbody>{['Team A', 'Team B'].map(name => (
          <tr key={name}><th scope="row">{name}</th>{rounds.map(round => <td key={round} aria-label={`${name}, round ${round}`} />)}<td /><td /></tr>
        ))}</tbody>
      </table>
    );
  }
  if (activity.tracker === 'explain') {
    return <div className="printable-dots-lines" aria-label="Written answers">{[0, 1, 2].map(line => <div key={line} className="printable-response-line" />)}</div>;
  }
  if (activity.tracker === 'design') {
    return (
      <div className="printable-dots-lines" aria-label="Design notes">
        <p><strong>Board name</strong><span className="printable-writing-line" /></p>
        <p><strong>Box count</strong><span className="printable-writing-line" /></p>
        <p><strong>Special rule</strong><span className="printable-writing-line" /></p>
      </div>
    );
  }
  return null;
}

function DotsBoxesSheet({ activity, prompts, answers, showAnswerKey }: {
  activity: DotsBoxesActivity;
  prompts: readonly string[];
  answers: readonly string[] | undefined;
  showAnswerKey: boolean;
}) {
  const geometry = dotsBoardGeometry(activity.mask);
  const boxCount = geometry.boxes.length;
  return (
    <>
      <section className="printable-activity printable-dots-activity" aria-labelledby="dots-boxes-activity-title">
        <h3 id="dots-boxes-activity-title">{activity.heading}</h3>
        <p className="printable-dots-meta">{`${geometry.rows} × ${geometry.columns} boxes · ${boxCount} boxes in all · Tier: ${activity.tier}`}</p>
        <p className="printable-dots-meta">{DOTS_VARIANT_TEXT[activity.variant]}</p>
        <ol className="printable-authored-prompts">{prompts.map(prompt => <li key={prompt}><p>{prompt}</p></li>)}</ol>
        <div className="printable-vector-frame"><DotsBoardDiagram activity={activity} /></div>
        <DotsTracker activity={activity} boxCount={boxCount} />
      </section>
      {answers && <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="dots-boxes-answer-title">
        <h3 id="dots-boxes-answer-title">Answer key</h3>
        <ol>{answers.map(answer => <li key={answer}>{answer}</li>)}</ol>
      </section>}
    </>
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

const TTT_FORMAT_TEXT: Readonly<Record<TicTacToeActivity['format'], string>> = {
  multi: 'Each board is one game. Play them in order and record every result in the tally.',
  ultimate: 'Nine small boards make one large game. Your move sends your opponent to the board with the matching number.',
  alignment: 'Use a fresh copy of this board for each game, or erase between games, and record every result in the tally.',
  position: 'Each board shows a position and the player to move. Find the move the prompt asks for, then check the answer key.',
};

function ticTacToeRules(activity: TicTacToeActivity): string {
  const line = `Win with ${activity.winLength} in a row on the ${activity.size} by ${activity.size} board.`;
  const misere = activity.misere ? ' Misère: the player who completes a line loses, and the other player wins.' : '';
  const blitz = activity.blitzSeconds ? ` Blitz: every move must be made within ${activity.blitzSeconds} seconds.` : '';
  return `${TTT_FORMAT_TEXT[activity.format]} ${line}${misere}${blitz}`;
}

function TicTacToeBoardGrid({ cells, size, label }: { cells: readonly string[]; size: number; label: string }) {
  return (
    <table className={`printable-grid printable-ttt-grid${size === 3 ? '' : ` printable-ttt-grid--${size}`}`} aria-label={`${label}, ${size} by ${size}`}>
      <tbody>{cells.map((row, rowIndex) => (
        <tr key={rowIndex}>{[...row].map((cell, columnIndex) => (
          <td key={columnIndex} aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}: ${cell === '.' ? 'empty' : cell}`}>{cell === '.' ? '' : cell}</td>
        ))}</tr>
      ))}</tbody>
    </table>
  );
}

function TicTacToePanel({ activity }: { activity: TicTacToeActivity }) {
  if (activity.panel === 'tally') {
    const rows = activity.format === 'multi' ? activity.boards.length : 6;
    return (
      <table className="printable-ttt-table" aria-label="Game tally with running margin">
        <caption>Tally: write X, O, or draw for each game. Margin is X wins minus O wins.</caption>
        <thead><tr><th scope="col">Game</th><th scope="col">Result</th><th scope="col">X wins</th><th scope="col">O wins</th><th scope="col">Margin (X − O)</th></tr></thead>
        <tbody>{Array.from({ length: rows }, (_, index) => (
          <tr key={index}><th scope="row">{index + 1}</th><td /><td /><td /><td /></tr>
        ))}</tbody>
      </table>
    );
  }
  if (activity.panel === 'macro') {
    return (
      <div className="printable-ultimate-tracker">
        <strong>Macro tracker: write W (won) or D (drawn) on each mini-board</strong>
        <table aria-label="Nine mini-board status tracker">
          <tbody>{Array.from({ length: 3 }, (_, row) => (
            <tr key={row}>{Array.from({ length: 3 }, (_, column) => {
              const number = row * 3 + column + 1;
              return <td key={number} aria-label={`Mini-board ${number} status blank`}><span>{number}</span></td>;
            })}</tr>
          ))}</tbody>
        </table>
      </div>
    );
  }
  if (activity.panel === 'routing') {
    return (
      <table className="printable-ttt-table printable-ttt-routing" aria-label="Routing chart: the board each cell sends your opponent to">
        <caption>Routing chart: for each cell you play, write the board number it sends your opponent to.</caption>
        <tbody>{Array.from({ length: 3 }, (_, row) => (
          <tr key={row}>{Array.from({ length: 3 }, (_, column) => {
            const number = row * 3 + column + 1;
            return <td key={number}><span>Cell {number}</span><span className="printable-writing-line" aria-label={`Cell ${number} sends to board`} /></td>;
          })}</tr>
        ))}</tbody>
      </table>
    );
  }
  if (activity.panel === 'blitz') {
    return (
      <table className="printable-ttt-table" aria-label="Blitz move log">
        <caption>Blitz log: mark ✓ when the move was made within {activity.blitzSeconds ?? 10} seconds, or late.</caption>
        <thead><tr><th scope="col">Move</th><th scope="col">Player</th><th scope="col">Cell played</th><th scope="col">On time</th></tr></thead>
        <tbody>{Array.from({ length: 10 }, (_, index) => (
          <tr key={index}><th scope="row">{index + 1}</th><td /><td /><td /></tr>
        ))}</tbody>
      </table>
    );
  }
  if (activity.panel === 'design') {
    return (
      <div className="printable-dots-lines" aria-label="Variant design notes">
        <p><strong>Variant name</strong><span className="printable-writing-line" /></p>
        <p><strong>Win length</strong><span className="printable-writing-line" /></p>
        <p><strong>New rule</strong><span className="printable-writing-line" /></p>
        <p><strong>Test result</strong><span className="printable-writing-line" /></p>
      </div>
    );
  }
  return null;
}

function TicTacToeSheet({ activity, prompts, answers, showAnswerKey }: {
  activity: TicTacToeActivity;
  prompts: readonly string[];
  answers: readonly string[] | undefined;
  showAnswerKey: boolean;
}) {
  const count = activity.boards.length;
  // Five or more boards use smaller grids in five columns, so a nine-board sheet still fits one Letter or A4 page.
  const compact = count >= 5;
  const columns = count === 1 ? 1 : count === 2 || count === 4 ? 2 : count === 3 ? 3 : 5;
  return (
    <>
      <section className="printable-activity printable-tic-tac-toe" aria-labelledby="tic-tac-toe-activity-title">
        <h3 id="tic-tac-toe-activity-title">{activity.heading}</h3>
        <p className="printable-ttt-rules">{ticTacToeRules(activity)}</p>
        <ol className="printable-authored-prompts">{prompts.map(prompt => <li key={prompt}><p>{prompt}</p></li>)}</ol>
        <div className={`printable-ttt-boards${compact ? ' printable-ttt-boards--compact' : ''}${count === 1 ? ' printable-ttt-boards--single' : ''}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {activity.boards.map(board => (
            <figure key={board.label} className="printable-ttt-board">
              <figcaption>{board.label}{board.toMove ? ` · ${board.toMove} to move` : ''}</figcaption>
              <TicTacToeBoardGrid cells={board.cells} size={activity.size} label={board.label} />
            </figure>
          ))}
        </div>
        <TicTacToePanel activity={activity} />
      </section>
      {answers && <section hidden={!showAnswerKey} className="printable-answer-key" id="printable-answer-key" aria-labelledby="tic-tac-toe-answer-title">
        <h3 id="tic-tac-toe-answer-title">Answer key</h3>
        <ol>{answers.map(answer => <li key={answer}>{answer}</li>)}</ol>
      </section>}
    </>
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
  if (entry.sheetData?.levelDesign) {
    return <LevelDesignWorksheet spec={entry.sheetData.levelDesign} prompts={entry.sheetData.prompts} title={entry.title} />;
  }
  const puzzleActivity = entry.sheetData?.activity;
  if (puzzleActivity?.type === 'nonogram') return <NonogramSheet activity={puzzleActivity} prompts={entry.sheetData?.prompts ?? []} showAnswerKey={showAnswerKey} />;
  if (puzzleActivity?.type === 'word-search') return <WordSearchSheet activity={puzzleActivity} prompts={entry.sheetData?.prompts ?? []} found={foundWords} onFoundChange={onWordFoundChange} showAnswerKey={showAnswerKey} />;
  if (puzzleActivity?.type === 'dots-and-boxes') return <DotsBoxesSheet activity={puzzleActivity} prompts={entry.sheetData?.prompts ?? []} answers={entry.sheetData?.answers} showAnswerKey={showAnswerKey} />;
  if (puzzleActivity?.type === 'tic-tac-toe') return <TicTacToeSheet activity={puzzleActivity} prompts={entry.sheetData?.prompts ?? []} answers={entry.sheetData?.answers} showAnswerKey={showAnswerKey} />;
  if (entry.sheetData) {
    const { prompts, grid, answers, passage, example, vocabulary, clockModel, fractionModel, logicGroups, activity, layout, difficulty, responseLines = 1 } = entry.sheetData;
    const difficultyReading = difficulty ? readSudokuDifficulty(grid, entry.sheetData?.regions) : null;
    return <>
      <section
        className={`printable-activity${entry.sheetType === 'worksheet' ? ' printable-worksheet' : ''}${logicGroups ? ' printable-logic-activity' : ''}${activity ? ' printable-paper-activity' : ''}`}
        aria-label={entry.title}
        data-sheet-layout={layout ?? 'default'}
        data-sheet-difficulty={difficulty ?? undefined}
      >
        {difficultyReading && <p className="printable-sheet__difficulty" data-printable-difficulty={difficulty}>
          <strong>Difficulty:</strong> {printableDifficultyLabel(difficultyReading)}
        </p>}
        {passage && <div className="printable-passage"><h3>Read first</h3>{passage.split('\n').map((line, index) => <p key={index}>{line}</p>)}</div>}
        {example && <p className="printable-worked-example"><strong>Example: </strong>{example}</p>}
        {vocabulary && <dl className="printable-vocabulary" aria-label="Key vocabulary">{vocabulary.map(({ term, definition }) => <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl>}
        {fractionModel && <figure className="printable-fraction-model"><svg viewBox="0 0 360 65" role="img" aria-label={`${fractionModel.numerator} of ${fractionModel.denominator} equal parts shaded in one whole`}>
          {Array.from({ length: fractionModel.denominator }, (_, i) => <rect key={i} x={5 + i * 350 / fractionModel.denominator} y="5" width={350 / fractionModel.denominator} height="50" fill={i < fractionModel.numerator ? '#555' : 'white'} stroke="black" strokeWidth="2" />)}
        </svg><figcaption>{fractionModel.explanation}</figcaption></figure>}
        {clockModel && <PrintableClockModel {...clockModel} />}
        {grid && (entry.sheetType === 'sudoku'
          ? <div className="printable-answer-grid-wrap"><table className="printable-grid printable-sudoku-grid" role="grid" aria-label={`${entry.title} puzzle`}>
            <tbody>{grid.map((row, rowIndex) => (
              <tr key={rowIndex}>{row.map((value, columnIndex) => (
                <td
                  key={columnIndex}
                  className={`${sudokuBorderClass(grid, entry.sheetData?.regions, rowIndex, columnIndex)}`.trim()}
                  aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}${value ? `, given ${value}` : ', blank'}`}
                >
                  {value || <span className="printable-write-in-space" aria-hidden="true" />}
                </td>
              ))}</tr>
            ))}</tbody>
          </table></div>
          : <div className={entry.sheetType === 'mini-sudoku' ? 'printable-authored-sudoku' : undefined}>{answerGrid(grid, `${entry.title} working grid`)}</div>)}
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
        {(activity?.type === 'maze' || activity?.type === 'kakuro' || activity?.type === 'futoshiki' || activity?.type === 'binary') && <PrintableActivityLayout activity={activity} solution />}
        <ol>{answers.map((answer, index) => <li key={index}>{answer}</li>)}</ol>
      </section>}
    </>;
  }
  switch (entry.sheetType) {
    case 'worksheet': return null; // Publication validation requires authored worksheet data.
    case 'sudoku': case 'mini-sudoku': return null; // Publication validation requires authored grids.
    case 'math-practice': return <MultiplicationSheet showAnswerKey={showAnswerKey} />;
    case 'reading-log': return <ReadingLogSheet />;
    case 'maze': return <MazeSheet showAnswerKey={showAnswerKey} />;
    case 'color-by-number': return <ColorByNumberSheet showAnswerKey={showAnswerKey} />;
    case 'level-design': return <LevelDesignSheet />;
    case 'dots-and-boxes': return null; // Publication validation requires authored activity data.
    case 'battleship': return <BattleshipSheet />;
    case 'ultimate-tic-tac-toe': return null; // Publication validation requires authored activity data.
    case 'tic-tac-toe': return null; // Publication validation requires authored activity data.
    case 'hangman': return <HangmanSheet />;
    case 'scorecard': return <ScorecardSheet />;
    case 'cryptogram': return <CryptogramSheet showAnswerKey={showAnswerKey} />;
  }
}

/** Header presets (Part 3): swap the fixed header band's CSS variables and
 *  decorative SVG band. Contrast-safe on white paper in every theme
 *  (screen sheet is always `#fff`; seasonal/dark themes never reach inside).
 *  State is client-only — never written to the URL — so canonical /
 *  prerendered URLs stay unchanged. */
export const PRINTABLE_HEADER_PRESETS = [
  { id: 'classic-ink', name: 'Classic Ink' },
  { id: 'graph-grid', name: 'Graph / Grid' },
  { id: 'botanical', name: 'Botanical' },
  { id: 'notebook-rule', name: 'Notebook Rule' },
  { id: 'high-contrast-mono', name: 'High-Contrast Mono' },
] as const;
export type PrintableHeaderPresetId = (typeof PRINTABLE_HEADER_PRESETS)[number]['id'];

export function PrintableSheetPage({ entry }: { entry: PublishedPrintableItem }) {
  const [controlsReady, setControlsReady] = useState(false);
  useEffect(() => setControlsReady(true), []);
  const [paperSize, setPaperSize] = useState<PrintablePaperSize>('letter');
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [foundWords, setFoundWords] = useState<ReadonlySet<string>>(() => new Set());
  const [headerPreset, setHeaderPreset] = useState<PrintableHeaderPresetId>('classic-ink');
  const [headerName, setHeaderName] = useState('');
  const [headerMeta, setHeaderMeta] = useState('');
  const headerNameClean = headerName.replace(/\s+/g, ' ').trim().slice(0, 32);
  const headerMetaClean = headerMeta.replace(/\s+/g, ' ').trim().slice(0, 24);
  const topic = getPublishedPrintableTopics().find(candidate => candidate.entries.some(sheet => sheet.id === entry.id));
  const related = getRelatedManifestEntries(entry, 4);
  const { locale } = useT();
  const wordSearchCount = entry.sheetData?.activity?.type === 'word-search' ? entry.sheetData.activity.words.length : 0;
  const wordSearchProgress = `${foundWords.size} of ${wordSearchCount} words marked found.`;
  const lastTrackedPrint = useRef<{ key: string; at: number } | null>(null);

  const handlePrint = () => {
    const key = `${entry.id}:${entry.slug}`;
    const now = Date.now();
    const previous = lastTrackedPrint.current;
    lastTrackedPrint.current = { key, at: now };
    if (!previous || previous.key !== key || now - previous.at >= PRINT_EVENT_DEDUPE_MS) {
      trackNoChargeEvent({
        type: 'printable_print',
        item_id: entry.id,
        printable_slug: entry.slug,
        category: entry.category,
        locale,
      });
    }
    // Count the user's explicit print/save action before opening the dialog;
    // browsers do not consistently fire `afterprint` for this workflow.
    window.print();
  };

  const handlePrintableDownload = (event: ReactMouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link || !event.currentTarget.contains(link)) return;
    const href = link.getAttribute('href') ?? '';
    if (!link.hasAttribute('download') && !/\.pdf(?:$|[?#])/iu.test(href)) return;
    trackNoChargeEvent({
      type: 'printable_download',
      item_id: entry.id,
      printable_slug: entry.slug,
      category: entry.category,
      locale,
    });
  };

  const updateWordFound = (word: string, checked: boolean) => {
    setFoundWords((current) => {
      const next = new Set(current);
      if (checked) next.add(word);
      else next.delete(word);
      return next;
    });
  };

  return (
    <article className="page-container printable-page" data-printable-page={entry.slug} onClickCapture={handlePrintableDownload}>
      <div className="printable-page__intro">
        <PageIntro
          eyebrow={`Printables / ${entry.category}`}
          title={entry.title}
          lead={printableSheetLead(entry)}
          breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: entry.category, href: getPrintableCategoryPath(entry.category) }, ...(topic ? [{ label: topic.name, href: getPrintableTopicPath(topic.slug) }] : []), { label: entry.title }]}
          status={false}
        />
        <ShareControl title={entry.title} text={entry.summary} url={`https://nocharge.net/printables/${entry.slug}/`} image="https://nocharge.net/og-nocharge.png" pinterest />
        <div className="printable-page__metadata"><span>Free browser printable</span><span aria-hidden="true">·</span><span>US Letter and A4</span><span aria-hidden="true">·</span><span>Portrait</span></div>
      </div>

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
        <button className="button button--primary" type="button" disabled={!controlsReady} onClick={handlePrint}>Print or save as PDF</button>
        <p className="printable-controls-note" aria-live="polite">
          {entry.sheetType === 'word-search' ? `${wordSearchProgress} ` : ''}
          {paperLabel(paperSize)} selected. Preview before printing.
          {showAnswerKey ? ' The answer key is included on a separate page.' : ''}
        </p>
      </div>

      <div className="printable-header-controls" data-print-controls role="group" aria-label="Printable header customization">
        <label className="printable-custom-label">
          <span>Header style</span>
          <select aria-label="Header style" value={headerPreset} onChange={(event) => setHeaderPreset(event.target.value as PrintableHeaderPresetId)}>
            {PRINTABLE_HEADER_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>{preset.name}</option>
            ))}
          </select>
        </label>
        <label className="printable-custom-label">
          <span>Name / Teacher</span>
          <input
            type="text"
            value={headerName}
            maxLength={32}
            autoComplete="off"
            placeholder="e.g. Maya · Ms. Rivera"
            aria-label="Name or teacher for the printed header"
            onChange={(event) => setHeaderName(event.target.value.slice(0, 32))}
          />
        </label>
        <label className="printable-custom-label">
          <span>Room / Class / Date</span>
          <input
            type="text"
            value={headerMeta}
            maxLength={24}
            autoComplete="off"
            placeholder="e.g. Room 12 · 2026-09-03"
            aria-label="Room, class, or date for the printed header"
            onChange={(event) => setHeaderMeta(event.target.value.slice(0, 24))}
          />
        </label>
        <p className="printable-header-note">Style and text appear only on the printed sheet. Leave blank to hide this line.</p>
      </div>

      <p className="printable-sheet__paper-badge" data-print-controls>{paperLabel(paperSize)} · Portrait</p>

      <section className="printable-sheet" data-printable-sheet={entry.slug} data-paper-size={paperSize} data-header-preset={headerPreset} aria-label={`${entry.title} printable page`}>
        <header className="printable-sheet__header printable-sheet__header--customizable">
          <p className="printable-sheet__eyebrow">NoCharge Printables <span aria-hidden="true">·</span> {entry.category}</p>
          <h2>{entry.title}</h2>
          <p className="printable-sheet__directions">{entry.instructions}</p>
          {(headerNameClean || headerMetaClean) && (
            <p className="printable-sheet__custom-line">
              {headerNameClean && <span className="printable-sheet__custom-name">{headerNameClean}</span>}
              {headerMetaClean && <span className="printable-sheet__custom-meta">{headerMetaClean}</span>}
            </p>
          )}
        </header>
        <SheetContent entry={entry} showAnswerKey={showAnswerKey} foundWords={foundWords} onWordFoundChange={updateWordFound} />
        <footer className="printable-sheet__footer">
          <span>A quiet page for curious minds</span>
          <a href="https://nocharge.net/printables/">nocharge.net</a>
        </footer>
      </section>

      <AdSlot slotId="printables-detail-below-sheet" />

      <div className="printable-page__after" data-print-controls>
        <LevelDesignSheetLinks slug={entry.slug} />
        <p className="printable-page__note">These sheets are built from local HTML and vector artwork. The selected paper size, checked words, and answer-key preference stay in this page; writing on a printed copy never travels back to NoCharge.</p>
        <section className="printable-page__related" aria-labelledby="printable-related-title">
          <SectionHeading id="printable-related-title" eyebrow="Keep exploring" title="Related printables, games, tools, and guides." />
          <div className="printable-explore-slider" data-printable-explore-slider>
            {related.map((relatedEntry) => <ContentCard key={relatedEntry.id} entry={relatedEntry} compact />)}
          </div>
        </section>
        <AdSlot slotId="printables-detail-related-footer" />
        <p className="printable-page__back"><Link to={getPrintableCategoryPath(entry.category)}>← More {foldAsciiCase(entry.category)} sheets</Link><span aria-hidden="true"> · </span><Link to="/printables/">All printables</Link></p>
      </div>
    </article>
  );
}
