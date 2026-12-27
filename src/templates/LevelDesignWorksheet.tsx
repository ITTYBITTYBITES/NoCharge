import type { CSSProperties } from 'react';
import type { LevelDesignBlock, LevelDesignSpec } from '../content/schemas';

const ISO_CELL = 24;

function columnLetter(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : `${index + 1}`;
}

/** Isometric lattice: three line families (two diagonals at 30 degrees, plus verticals). */
function isometricLines(cols: number, rows: number): { x1: number; y1: number; x2: number; y2: number }[] {
  const width = cols * ISO_CELL;
  const height = rows * ISO_CELL;
  const reach = width + height;
  const families: [number, number][] = [[-0.5, 0.866], [0.5, 0.866], [1, 0]];
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (const [nx, ny] of families) {
    const corners = [[0, 0], [width, 0], [0, height], [width, height]].map(([x, y]) => nx * x + ny * y);
    const low = Math.floor(Math.min(...corners) / ISO_CELL) * ISO_CELL;
    const high = Math.max(...corners);
    for (let c = low; c <= high + ISO_CELL; c += ISO_CELL) {
      const px = nx * c;
      const py = ny * c;
      const dx = ny;
      const dy = -nx;
      lines.push({ x1: px - dx * reach, y1: py - dy * reach, x2: px + dx * reach, y2: py + dy * reach });
    }
  }
  return lines;
}

function GridBlock({ block }: { block: Extract<LevelDesignBlock, { kind: 'grid' }> }) {
  const style = { '--cols': block.cols, '--rows': block.rows } as CSSProperties;
  const labelCols = Array.from({ length: block.cols }, (_, index) => columnLetter(index));
  const labelRows = Array.from({ length: block.rows }, (_, index) => `${index + 1}`);
  const lines = block.style === 'isometric' ? isometricLines(block.cols, block.rows) : [];
  return (
    <figure className={`ld-board ld-board--${block.style}`} style={style}>
      <div className="ld-board__wrap">
        <div className="ld-board__cols" aria-hidden="true">{labelCols.map(label => <span key={label}>{label}</span>)}</div>
        <div className="ld-board__rows" aria-hidden="true">{labelRows.map(label => <span key={label}>{label}</span>)}</div>
        <div className="ld-board__field" role="img" aria-label={`${block.title}: ${block.cols} by ${block.rows} ${block.style} grid for drawing`}>
          {block.style === 'isometric' && (
            <svg className="ld-board__iso" viewBox={`0 0 ${block.cols * ISO_CELL} ${block.rows * ISO_CELL}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {lines.map((line, index) => <line key={index} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />)}
            </svg>
          )}
        </div>
      </div>
      {block.legend && block.legend.length > 0 && (
        <figcaption className="ld-legend" aria-label="Symbols">
          {block.legend.map(item => <span key={item.symbol}><b>{item.symbol}</b> {item.label}</span>)}
        </figcaption>
      )}
    </figure>
  );
}

function TableBlock({ block }: { block: Extract<LevelDesignBlock, { kind: 'table' }> }) {
  return (
    <table className="ld-table">
      <thead><tr>{block.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{block.rows.map(row => (
        <tr key={row}>
          <th scope="row">{row}</th>
          {block.columns.slice(1).map(column => <td key={column} aria-label={`${row}, ${column}: write here`} />)}
        </tr>
      ))}</tbody>
    </table>
  );
}

function CurveBlock({ block }: { block: Extract<LevelDesignBlock, { kind: 'curve' }> }) {
  const width = 600;
  const height = 230;
  const left = 58;
  const right = 580;
  const top = 14;
  const bottom = 178;
  const step = (right - left) / Math.max(1, block.beats.length - 1);
  const horizontal = [0, 1, 2, 3, 4];
  return (
    <figure className="ld-curve">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${block.title}: blank tension axes with ${block.beats.length} beats`}>
        {horizontal.map(line => {
          const y = top + ((bottom - top) / 4) * line;
          return <g key={line}><line className="ld-curve__grid" x1={left} x2={right} y1={y} y2={y} /><text x={left - 8} y={y + 4} textAnchor="end">{4 - line}</text></g>;
        })}
        <line className="ld-curve__axis" x1={left} x2={left} y1={top} y2={bottom} />
        <line className="ld-curve__axis" x1={left} x2={right} y1={bottom} y2={bottom} />
        {block.beats.map((beat, index) => {
          const x = left + step * index;
          return <g key={beat}><line className="ld-curve__grid" x1={x} x2={x} y1={top} y2={bottom} /><circle cx={x} cy={bottom} r="3.2" /><text x={x} y={bottom + 18} textAnchor="middle">{index + 1}</text></g>;
        })}
        <text className="ld-curve__y" transform={`translate(14 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle">{block.yLabel}</text>
        <text x={(left + right) / 2} y={height - 4} textAnchor="middle">{block.xLabel}</text>
      </svg>
      <ol className="ld-curve__beats">{block.beats.map(beat => <li key={beat}>{beat}</li>)}</ol>
    </figure>
  );
}

function RulerBlock({ block }: { block: Extract<LevelDesignBlock, { kind: 'ruler' }> }) {
  const width = 600;
  const majors = Array.from({ length: block.ticks + 1 }, (_, index) => index);
  const pitch = width / block.ticks;
  return (
    <svg className="ld-ruler" viewBox={`0 0 ${width + 20} 64`} role="img" aria-label={`${block.title}: ruler from 0 to ${block.ticks} ${block.units}`}>
      <rect x="10" y="8" width={width} height="26" />
      {majors.map(index => {
        const x = 10 + pitch * index;
        return (
          <g key={index}>
            <line x1={x} x2={x} y1="8" y2="34" />
            <text x={x} y="52" textAnchor="middle">{index}</text>
            {index < block.ticks && [1, 2, 3, 4].map(minor => <line key={minor} className="ld-ruler__minor" x1={x + (pitch / 5) * minor} x2={x + (pitch / 5) * minor} y1="8" y2={minor === 2 ? 22 : 27} />)}
          </g>
        );
      })}
      <text x="10" y="62">{block.units}</text>
    </svg>
  );
}

function BlockBody({ block }: { block: LevelDesignBlock }) {
  switch (block.kind) {
    case 'grid': return <GridBlock block={block} />;
    case 'table': return <TableBlock block={block} />;
    case 'checklist': return (
      <ul className={`ld-checks ld-checks--${block.columns}`}>
        {block.items.map(item => <li key={item}><span className="ld-box" aria-hidden="true" />{item}</li>)}
      </ul>
    );
    case 'curve': return <CurveBlock block={block} />;
    case 'frames': return (
      <div className="ld-frames">
        {block.captions.map(caption => (
          <figure key={caption} className="ld-frame"><div className="ld-frame__box" aria-hidden="true" /><figcaption>{caption}</figcaption></figure>
        ))}
      </div>
    );
    case 'nodes': return (
      <div className="ld-nodes">
        {block.labels.map(label => <div key={label} className="ld-node"><span className="ld-node__dot" aria-hidden="true" /><span>{label}</span></div>)}
      </div>
    );
    case 'ruler': return <RulerBlock block={block} />;
  }
}

export function LevelDesignWorksheet({ spec, prompts, title }: { spec: LevelDesignSpec; prompts: readonly string[]; title: string }) {
  return (
    <div className="ld-sheet" data-level-phase={spec.phase} aria-label={`${title} worksheet`}>
      <p className="ld-sheet__phase"><span>Phase</span> {spec.phase}</p>
      <ol className="ld-prompts" aria-label="Work through these prompts">
        {prompts.map(prompt => <li key={prompt}>{prompt}</li>)}
      </ol>
      <div className="ld-body">
        <div className="ld-main">
          {spec.blocks.map(block => (
            <section key={block.title} className={`ld-block ld-block--${block.kind}`}>
              <h3>{block.title}</h3>
              <p className="ld-hint">{block.hint}</p>
              <BlockBody block={block} />
            </section>
          ))}
        </div>
        <aside className="ld-tips" aria-label="Margin notes">
          <h3>Margin notes</h3>
          <ul>{spec.tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
        </aside>
      </div>
    </div>
  );
}
