import type { CSSProperties } from 'react';
import type { BinaryActivity, FleetGridActivity, FutoshikiActivity, KakuroActivity, LetterBankActivity, MazeActivity, MazeBoard, MazeCheckpoint, PaperActivity } from '../content/paperActivities';

function positionKey([row, column]: readonly number[]) { return `${row},${column}`; }
function samePosition(a: readonly number[], b: readonly number[]) { return a[0] === b[0] && a[1] === b[1]; }
function arrowFor(from: readonly number[], to: readonly number[]) {
  const row = to[0] - from[0], column = to[1] - from[1];
  if (row < 0) return '↑';
  if (row > 0) return '↓';
  if (column < 0) return '←';
  return '→';
}

function MazeBoardView({ activity, board, label, primary, solution }: {
  activity: MazeActivity; board: MazeBoard; label: string; primary: boolean; solution: boolean;
}) {
  const width = board.grid[0].length;
  const height = board.grid.length;
  const route = new Set(board.route.map(positionKey));
  const entrances = primary ? activity.entrances ?? [{ position: activity.start, label: 'S' }] : [{ position: board.start, label: 'S' }];
  const checkpoints: readonly MazeCheckpoint[] = primary ? activity.checkpoints ?? [] : [];
  const isForbidden = (position: readonly number[]) => primary && (activity.forbidden ?? []).some(p => samePosition(p, position));
  const style = { '--maze-columns': width, '--maze-rows': height, gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` } as CSSProperties;
  const columns = Array.from({ length: width }, (_, index) => String.fromCharCode(65 + index));
  const axisStyle = { '--maze-columns': width, gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` } as CSSProperties;
  return <figure className="paper-maze-board">
    <figcaption>{label}</figcaption>
    <div className={`paper-maze-frame${primary && activity.coordinates ? ' paper-maze-frame--coordinates' : ''}`}>
      {primary && activity.coordinates && <>
        <div className="paper-maze-axis paper-maze-axis--columns" style={axisStyle} aria-hidden="true">{columns.map(column => <span key={column}>{column}</span>)}</div>
        <div className="paper-maze-axis paper-maze-axis--rows" aria-hidden="true">{board.grid.map((_, row) => <span key={row}>{row + 1}</span>)}</div>
      </>}
      <div
        className={`paper-maze paper-maze--${board.topology}${primary && activity.shape === 'circle' ? ' paper-maze--circle' : ''}${solution ? ' paper-maze--answer' : ''}`}
        style={style}
        role="img"
        aria-label={`${label}: printable ${board.topology} maze from ${positionKey(board.start)} to ${positionKey(board.finish)}${solution ? ', verified route highlighted' : ''}`}
        data-maze-grid={primary ? 'primary' : 'comparison'}
        data-maze-solution={solution ? 'true' : 'false'}
      >
        {board.grid.flatMap((row, rowIndex) => [...row].map((cell, columnIndex) => {
          const position = [rowIndex, columnIndex] as const;
          const key = positionKey(position);
          const entrance = entrances.find(item => samePosition(item.position, position));
          const checkpoint = checkpoints.find(item => samePosition(item.position, position));
          const arrow = primary ? (activity.oneWay ?? []).find(item => samePosition(item.from, position)) : undefined;
          const marker = samePosition(position, board.start) ? entrance?.label ?? 'S'
            : samePosition(position, board.finish) ? 'G'
              : primary && activity.keyGate && samePosition(position, activity.keyGate.key) ? 'K'
                : primary && activity.keyGate && samePosition(position, activity.keyGate.gate) ? 'D'
                  : entrance?.label
                    ?? (arrow ? arrowFor(arrow.from, arrow.to) : undefined)
                    ?? (checkpoint?.symbol || checkpoint?.label)
                    ?? (isForbidden(position) ? '×' : '');
          return <span key={key} className={[
            'paper-maze-cell',
            cell === '#' ? 'is-wall' : cell === '~' ? 'is-void' : 'is-corridor',
            samePosition(position, board.start) ? 'is-start' : '',
            samePosition(position, board.finish) ? 'is-finish' : '',
            entrance ? 'has-entrance' : '',
            checkpoint ? 'has-checkpoint' : '',
            isForbidden(position) ? 'is-forbidden' : '',
            arrow ? 'has-one-way-arrow' : '',
            primary && activity.keyGate && samePosition(position, activity.keyGate.key) ? 'has-key' : '',
            primary && activity.keyGate && samePosition(position, activity.keyGate.gate) ? 'has-gate' : '',
            solution && route.has(key) ? 'is-solution-path' : '',
          ].filter(Boolean).join(' ')} aria-hidden="true">{cell === '~' ? '' : marker}</span>;
        }))}
      </div>
    </div>
  </figure>;
}

function MazeActivityLayout({ activity, solution = false }: { activity: MazeActivity; solution?: boolean }) {
  if (activity.companion) return <div className="paper-maze-pair">
    <MazeBoardView activity={activity} board={activity} label="Route A" primary solution={solution} />
    <MazeBoardView activity={activity} board={activity.companion} label="Route B · mirrored maze" primary={false} solution={solution} />
  </div>;
  return <>
    <MazeBoardView activity={activity} board={activity} label={activity.topology === 'hex' ? 'Hex-cell maze' : 'Maze'} primary solution={solution} />
    <div className="paper-maze-legend" aria-label="Maze symbol key">
      <span><b>S</b> Start</span><span><b>G</b> Goal</span>
      {activity.entrances && activity.entrances.length > 1 && <span><b>A / B</b> Entrances</span>}
      {activity.checkpoints?.map(checkpoint => <span key={checkpoint.label}><b>{checkpoint.symbol || checkpoint.label}</b> {checkpoint.label}</span>)}
      {activity.forbidden && <span><b>×</b> Do not enter</span>}
      {activity.oneWay && <span><b>→</b> Follow the arrow</span>}
      {activity.keyGate && <><span><b>K</b> Key</span><span><b>D</b> Door</span></>}
      {activity.topology === 'hex' && <span>Move to an edge-sharing hex cell</span>}
      {activity.coordinates && <span>Columns A onward; rows 1 onward</span>}
    </div>
  </>;
}

/** Static pencil surfaces. No input state, network access, or generated puzzles. */
/** Kakuro: blocked cells are solid; clue cells carry a diagonal with the across sum top-right and the down sum bottom-left. */
function KakuroGrid({ activity, solution }: { activity: KakuroActivity; solution: boolean }) {
  const n = activity.grid.length;
  const clueAt = new Map(activity.clues.map(clue => [positionKey([clue.row, clue.column]), clue]));
  const values = solution && activity.solution ? activity.solution : activity.grid;
  return <table className="paper-cell-grid paper-kakuro" aria-label={`Kakuro grid, ${n} by ${n}. Each clue sums the white run to its right (across) or below it (down).`}><tbody>
    {values.map((row, r) => <tr key={r}>{row.map((cell, c) => {
      const clue = clueAt.get(positionKey([r, c]));
      if (cell === '#') {
        if (!clue) return <td key={c} className="paper-cell-black"><span className="sr-only">Blocked</span></td>;
        return <td key={c} className="paper-kakuro-clue">
          <svg className="paper-kakuro-slash" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="0" x2="100" y2="100" /></svg>
          {clue.across !== undefined && <span className="paper-kakuro-across">{clue.across}</span>}
          {clue.down !== undefined && <span className="paper-kakuro-down">{clue.down}</span>}
        </td>;
      }
      return <td key={c} className={solution ? 'paper-kakuro-answer' : 'paper-kakuro-cell'}>{solution ? cell : ''}</td>;
    })}</tr>)}
  </tbody></table>;
}

/**
 * Futoshiki: the grid sits in a table with a gap row and column between cells. Each sign keeps its exact `<` or `>`
 * glyph, read left to right or top to bottom; a vertical sign is rotated a quarter turn so it still points at the smaller value.
 */
function FutoshikiGrid({ activity, solution }: { activity: FutoshikiActivity; solution: boolean }) {
  const n = activity.grid.length;
  const values = solution && activity.solution ? activity.solution : activity.grid;
  const relation = (p: readonly number[], q: readonly number[]) => {
    const forward = activity.inequalities.find(e => samePosition(e.a, p) && samePosition(e.b, q));
    if (forward) return forward.sign;
    const backward = activity.inequalities.find(e => samePosition(e.a, q) && samePosition(e.b, p));
    return backward ? (backward.sign === '<' ? '>' : '<') : '';
  };
  const rows: JSX.Element[] = [];
  for (let gr = 0; gr < 2 * n - 1; gr += 1) {
    const cells: JSX.Element[] = [];
    for (let gc = 0; gc < 2 * n - 1; gc += 1) {
      const r = gr / 2, c = gc / 2;
      if (gr % 2 === 0 && gc % 2 === 0) {
        cells.push(<td key={`c${gc}`} className="paper-futoshiki-cell">{values[r][c]}</td>);
      } else if (gr % 2 === 0) {
        const sign = relation([r, c], [r, c + 1]);
        cells.push(<td key={`h${gc}`} className="paper-inequality paper-futoshiki-sign" aria-label={sign ? `${sign} between row ${r + 1} columns ${c + 1} and ${c + 2}` : undefined}>{sign}</td>);
      } else if (gc % 2 === 0) {
        const sign = relation([r, c], [r + 1, c]);
        cells.push(<td key={`v${gc}`} className="paper-inequality paper-futoshiki-sign paper-futoshiki-sign--vertical" aria-label={sign ? `${sign} between rows ${r + 1} and ${r + 2} in column ${c + 1}` : undefined}><span>{sign}</span></td>);
      } else {
        cells.push(<td key={`x${gc}`} className="paper-inequality" />);
      }
    }
    rows.push(<tr key={`g${gr}`}>{cells}</tr>);
  }
  return <table className="paper-cell-grid paper-futoshiki" aria-label={`Futoshiki grid, ${n} by ${n}. A < or > sign points at the smaller value.`}><tbody>{rows}</tbody></table>;
}

/** Binary: givens stay printed; with the answer key on, the solved 0s and 1s replace the blanks. */
function BinaryGrid({ activity, solution }: { activity: BinaryActivity; solution: boolean }) {
  const n = activity.grid.length;
  const values = solution && activity.solution ? activity.solution : activity.grid;
  return <table className={`paper-cell-grid paper-binary paper-binary--${n}`} aria-label={`Binary grid, ${n} by ${n}; fill each blank with 0 or 1`}><tbody>
    {values.map((row, r) => <tr key={r}>{row.map((v, c) => <td key={c} className={solution ? 'paper-binary-answer' : undefined}>{v}</td>)}</tr>)}
  </tbody></table>;
}

export function PrintableActivityLayout({ activity: a, solution = false }: { activity: PaperActivity; solution?: boolean }) {
  // Nonograms and word searches render from their own components on the sheet page.
  if (a.type === 'nonogram' || a.type === 'word-search' || a.type === 'dots-and-boxes' || a.type === 'tic-tac-toe') return null; // Rendered by the sheet page.
  if (a.type === 'maze') return <MazeActivityLayout activity={a} solution={solution} />;
  if (a.type === 'form') return <div className="paper-form">{a.sections.map(section => <table key={section.heading} className="paper-table"><caption>{section.heading}</caption><thead><tr>{section.columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead><tbody>{Array.from({ length: section.rows }, (_, r) => <tr key={r}>{section.columns.map((c, i) => i === 0 && section.labels ? <th scope="row" key={c}>{section.labels[r]}</th> : <td key={c}> </td>)}</tr>)}</tbody></table>)}</div>;
  if (a.type === 'panels') return <div className="paper-panels" style={{ gridTemplateColumns: `repeat(${a.columns}, minmax(0, 1fr))` }}>{a.captions.map((caption, i) => <div className="paper-panel" key={caption}><strong>{i + 1}. {caption}</strong><div className="paper-panel__drawing" /><p>Action / dialogue / notes:</p><div className="printable-response-line" /></div>)}</div>;
  if (a.type === 'round-robin') {
    const totalMatches = a.rounds.reduce((sum, round) => sum + round.length, 0);
    const scheduleCaption = `Match schedule — record results using your chosen rules${a.courts ? ` · ${a.courts} court${a.courts === 1 ? '' : 's'} at a time` : ''}${a.doubleRoundRobin ? ' · second leg mirrors the first' : ''}`;
    const renderSchedule = (roundIndexes: readonly number[], caption: string) => <table className="paper-table"><caption>{caption}</caption><thead><tr><th scope="col">Round</th><th scope="col">Match</th><th scope="col">Result</th><th scope="col">Resting</th></tr></thead><tbody>{roundIndexes.flatMap(i => a.rounds[i].map(([x, y], j) => <tr key={`${i}-${j}`}><th scope="row">{i + 1}</th><td>{x} vs {y}</td><td> </td><td>{a.participants.filter(p => !a.rounds[i].flat().includes(p)).join(', ') || 'None'}</td></tr>))}</tbody></table>;
    // Long schedules split into two side-by-side tables so the sheet still
    // prints on one Letter/A4 page instead of spilling onto a second.
    if (totalMatches <= 18) return <div className="paper-form">{renderSchedule(a.rounds.map((_, i) => i), scheduleCaption)}<p>Agreement before play: game, scoring, time limit, tie rule</p><div className="printable-response-line" /></div>;
    const half = Math.ceil(a.rounds.length / 2);
    const indexes = a.rounds.map((_, i) => i);
    return <div className="paper-form"><div className="paper-schedule-columns"><div>{renderSchedule(indexes.slice(0, half), scheduleCaption)}</div><div>{renderSchedule(indexes.slice(half), `Match schedule, rounds ${half + 1}–${a.rounds.length}`)}</div></div><p>Agreement before play: game, scoring, time limit, tie rule</p><div className="printable-response-line" /></div>;
  }
  if (a.type === 'fleet-grid') return <FleetGridLayout activity={a} />;
  if (a.type === 'letter-bank') return <LetterBankLayout activity={a} />;
  if (a.type === 'workspace') {
    const rows = Array.from({ length: 21 }, (_, i) => i);
    const cols = Array.from({ length: 21 }, (_, i) => i);
    return <figure className="paper-workspace"><figcaption>{a.caption}</figcaption><svg viewBox={['ruled', 'cornell', 'handwriting'].includes(a.style) ? '0 0 700 510' : '0 0 500 510'} role="img" aria-label={a.caption}>
      {(a.style === 'square' || a.style === 'coordinate') && <g stroke="#888" strokeWidth="0.6">{rows.map(i => <g key={i}><line x1="40" y1={35 + i * 21} x2="460" y2={35 + i * 21} /><line x1={40 + i * 21} y1="35" x2={40 + i * 21} y2="455" /></g>)}</g>}
      {a.style === 'square' && <g fontSize="9" textAnchor="middle">{cols.map(i => <g key={i}><text x={40 + i * 21} y="25">{i}</text><text x="25" y={458 - i * 21}>{i}</text></g>)}</g>}
      {a.style === 'coordinate' && <><g stroke="#111" strokeWidth="1.5"><line x1="30" y1="245" x2="475" y2="245" /><line x1="250" y1="465" x2="250" y2="20" /></g><g fontSize="9" textAnchor="middle">{cols.filter(i => i !== 10).map(i => <g key={i}><text x={40 + i * 21} y="258">{i - 10}</text><text x="237" y={458 - i * 21}>{i - 10}</text></g>)}<text x="260" y="258">0</text><text x="485" y="248">x</text><text x="252" y="13">y</text></g></>}
      {a.style === 'dots' && <g fill="#777">{rows.map(r => cols.map(c => <circle key={`${r}-${c}`} cx={40 + c * 21} cy={35 + r * 21} r="1.3" />))}</g>}
      {(a.style === 'ruled' || a.style === 'cornell') && <g stroke="#888" strokeWidth="0.8">{rows.slice(0, a.style === 'cornell' ? 15 : 19).map(i => <line key={i} x1="20" y1={35 + i * 23} x2="680" y2={35 + i * 23} />)}{a.style === 'cornell' && <><line x1="135" y1="15" x2="135" y2="375" /><line x1="20" y1="390" x2="680" y2="390" /></>}</g>}
      {a.style === 'cornell' && <g fontSize="11"><text x="25" y="18">Cues / questions</text><text x="145" y="18">Notes / examples</text><text x="25" y="412">Summary in your own words:</text></g>}
      {a.style === 'handwriting' && <>{Array.from({ length: 6 }, (_, i) => <g key={i} stroke="#777" strokeWidth="1"><line x1="20" y1={40 + i * 74} x2="680" y2={40 + i * 74} /><line strokeDasharray="5 4" x1="20" y1={60 + i * 74} x2="680" y2={60 + i * 74} /><line x1="20" y1={80 + i * 74} x2="680" y2={80 + i * 74} /></g>)}<g fontFamily="sans-serif" fontSize="33" fill="#666">{(a.sample || '').split('|').map((s, i) => <text key={i} x="30" y={78 + i * 74}>{s}</text>)}</g></>}
    </svg></figure>;
  }
  if (a.type === 'bracket' && a.sections) {
    return <div className="paper-form paper-bracket-sections">{a.sections.map(section => <table key={section.heading} className="paper-table"><caption>{section.heading}</caption><thead><tr><th scope="col">Match</th><th scope="col">Entrant A</th><th scope="col">Entrant B</th><th scope="col">Winner / score</th></tr></thead><tbody>{Array.from({ length: section.rows }, (_, r) => <tr key={r}><th scope="row">{section.labels?.[r] ?? r + 1}</th><td> </td><td> </td><td> </td></tr>)}</tbody></table>)}<p>Write each winner on the connected next-round line. A loss ends participation unless the format says otherwise.</p></div>;
  }
  if (a.type === 'bracket') {
    const n = a.players;
    return <svg className="paper-diagram paper-bracket" viewBox={`0 0 600 ${n * 46 + 50}`} role="img" aria-label={`${n}-player single elimination bracket; winners advance to the connected match`}>
      {Array.from({ length: Math.log2(n) }, (_, round) => {
        const count = n / 2 ** round;
        return Array.from({ length: count }, (_, i) => {
          const x = 15 + round * 175, y = 25 + (i + 0.5) * 46 * 2 ** round;
          return <g key={`${round}-${i}`} stroke="#444" fill="none"><line x1={x} y1={y} x2={x + 145} y2={y} />{<path d={`M${x + 145},${y} H${x + 158} V${25 + (Math.floor(i / 2) + 0.5) * 46 * 2 ** (round + 1)} H${x + 175}`} />}<text stroke="none" fill="#333" fontSize="12" x={x} y={y - 8}>{round === 0 ? `Player ${i + 1}:` : `Winner of match ${round === 1 ? i + 1 : n / 2 + i + 1}:`}</text></g>;
        });
      })}<line x1={15 + Math.log2(n) * 175} y1={25 + n * 23} x2="595" y2={25 + n * 23} stroke="#444" /><text x={15 + Math.log2(n) * 175} y={17 + n * 23} fontSize="12">Winner:</text>
    </svg>;
  }
  if (a.type === 'bridges') {
    const stepX = 300 / (a.size - 1), stepY = 280 / (a.size - 1);
    const radius = Math.max(9, Math.min(15, Math.min(stepX, stepY) * 0.36));
    return <svg className="paper-diagram paper-diagram--compact" viewBox="0 0 400 340" role="img" aria-label="Bridges puzzle: numbered islands; draw horizontal or vertical bridges between visible neighboring islands">{a.islands.map((island, i) => <g key={i}><circle cx={35 + island.x * stepX} cy={25 + island.y * stepY} r={radius} fill="white" stroke="#222" strokeWidth="2" /><text textAnchor="middle" x={35 + island.x * stepX} y={31 + island.y * stepY} fontSize="18">{island.degree}</text></g>)}</svg>;
  }
  if (a.type === 'loop') {
    const rows = a.clues.length, cols = a.clues[0]?.length ?? rows;
    const cell = Math.min(90, 270 / Math.max(rows, cols));
    const font = Math.max(11, Math.min(22, cell * 0.52));
    return <svg className="paper-diagram paper-diagram--compact" viewBox={`0 0 ${50 + cell * cols} ${50 + cell * rows}`} role="img" aria-label="Loop puzzle: draw a single loop along edges between dots, matching each numbered cell's edge count">{Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => <circle key={`${r}-${c}`} cx={25 + c * cell} cy={25 + r * cell} r="3" />))}{a.clues.flatMap((row, r) => row.map((v, c) => v === null ? null : <text key={`${r}-${c}`} x={25 + cell * (c + 0.5)} y={25 + cell * (r + 0.5) + font * 0.36} textAnchor="middle" fontSize={font}>{v}</text>))}</svg>;
  }
  if (a.type === 'kakuro') return <KakuroGrid activity={a} solution={solution} />;
  if (a.type === 'futoshiki') return <FutoshikiGrid activity={a} solution={solution} />;
  if (a.type === 'binary') return <BinaryGrid activity={a} solution={solution} />;
  return <div><table className="paper-cell-grid" aria-label={`${a.type} working grid`}><tbody>{a.grid.map((row, r) => <tr key={r}>{row.map((v, c) => <td key={c} className={v === '#' ? 'paper-cell-black' : undefined}>{a.type === 'crossword' && <small>{a.clues.find(clue => clue.row === r && clue.column === c)?.number}</small>}{v === '#' ? <span className="sr-only">Blocked</span> : v}</td>)}</tr>)}</tbody></table>{a.type === 'crossword' && <div className="paper-crossword-clues">{['Across', 'Down'].map(direction => <div key={direction}><h3>{direction}</h3><ul>{a.clues.filter(c => c.direction === direction).map(c => <li key={c.number}>{c.number}. {c.text} ({c.answer.length})</li>)}</ul></div>)}</div>}</div>;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Fleet board: a square coordinate grid with column letters and row numbers. Empty cells are for pencil marks. */
function FleetBoard({ size, label }: { size: number; label: string }) {
  const columns = LETTERS.slice(0, size);
  return <figure className="paper-fleet-board">
    <figcaption>{label}</figcaption>
    <table className="paper-cell-grid paper-fleet-grid" aria-label={`${label}: ${size} by ${size} grid`}>
      <thead><tr><th scope="col"><span className="sr-only">Row</span></th>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{Array.from({ length: size }, (_, row) => <tr key={row}><th scope="row">{row + 1}</th>{columns.map(column => <td key={column} />)}</tr>)}</tbody>
    </table>
  </figure>;
}

function FleetGridLayout({ activity: a }: { activity: FleetGridActivity }) {
  return <div className="paper-fleet" data-fleet-size={a.size}>
    <div className={`paper-fleet-boards paper-fleet-boards--${a.boards}`}>
      {a.boards === 2 ? <><FleetBoard size={a.size} label="Your fleet (defense)" /><FleetBoard size={a.size} label="Shots fired (attack)" /></> : <FleetBoard size={a.size} label="Fleet grid" />}
    </div>
    {a.obstacles ? <p className="paper-fleet-note"><strong>Obstacles:</strong> before placing ships, mark {a.obstacles} squares with an X. No ship may cover a marked square.</p> : null}
    <div className="paper-fleet-split">
    <table className="paper-table paper-fleet-roster">
      <caption>Fleet roster</caption>
      <thead><tr><th scope="col">Ship</th><th scope="col">Length</th><th scope="col">Hit squares</th><th scope="col">Sunk</th></tr></thead>
      <tbody>{a.ships.map(ship => <tr key={ship.name}><th scope="row">{ship.name}</th><td>{ship.length}</td><td>{Array.from({ length: ship.length }, (_, index) => <span key={index} className="paper-hit-box" aria-hidden="true" />)}</td><td><span className="paper-check-box" aria-hidden="true" /></td></tr>)}</tbody>
    </table>
    {a.trackerRows > 0 && <table className="paper-table paper-fleet-tracker">
      <caption>Shot tracker</caption>
      <thead><tr><th scope="col">Shot</th><th scope="col">Square</th><th scope="col">Result</th></tr></thead>
      <tbody>{Array.from({ length: a.trackerRows }, (_, index) => <tr key={index}><td>{index + 1}</td><td /><td /></tr>)}</tbody>
    </table>}
    </div>
    <ul className="paper-fleet-legend" aria-label="Shot legend">{a.legend.map(item => <li key={item}>{item}</li>)}</ul>
  </div>;
}

function LetterBankLayout({ activity: a }: { activity: LetterBankActivity }) {
  const players = a.players;
  return <div className="paper-letter-bank" data-letter-rounds={a.rounds}>
    <p className="paper-letter-bank__category"><strong>Category:</strong> {a.category}</p>
    <ul className="paper-letter-tiles" aria-label="Letter bank: cross out each letter once it has been guessed">{LETTERS.map(letter => <li key={letter}>{letter}</li>)}</ul>
    <div className="paper-word-board" aria-label="Word blanks for this round">
      {a.blankGroups.map((count, group) => <div className="paper-word-group" key={group}>{Array.from({ length: count }, (_, index) => <span key={index} className="paper-blank-box" aria-hidden="true" />)}</div>)}
    </div>
    <p className="paper-miss-row"><strong>Misses:</strong> {Array.from({ length: a.missMarkers }, (_, index) => <span key={index} className="paper-miss-box" aria-label={`Miss ${index + 1}`}>{index + 1}</span>)}</p>
    <table className="paper-table paper-letter-tracker">
      <caption>Match tracker</caption>
      <thead><tr><th scope="col">Round</th>{players.map(player => <th scope="col" key={player}>{player}</th>)}<th scope="col">Word solved by</th></tr></thead>
      <tbody>{Array.from({ length: a.rounds }, (_, index) => <tr key={index}><th scope="row">{index + 1}</th>{players.map(player => <td key={player} />)}<td /></tr>)}</tbody>
    </table>
  </div>;
}
