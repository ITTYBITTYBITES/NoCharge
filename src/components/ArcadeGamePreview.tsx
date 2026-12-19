import type { ReactElement } from 'react';

/**
 * Decorative, zero-network preview for an arcade game card.
 * Every motif is inline SVG drawn with the shared `arcade-card-preview__*` classes,
 * so colors follow the theme tokens. The box is fixed at 16:9 in CSS, so the card
 * reserves its space before any content loads and nothing shifts.
 */

export type ArcadePreviewMotif =
  | 'cards' | 'fan' | 'sequence' | 'swatches' | 'letters'
  | 'grid' | 'tiles' | 'path' | 'board' | 'sketch';

const motifBySlug: Record<string, ArcadePreviewMotif> = {
  'pattern-pairs': 'cards',
  freecell: 'cards',
  klondike: 'cards',
  'memory-match': 'cards',
  'sum-sprint': 'fan',
  simon: 'sequence',
  'last-token': 'sequence',
  'color-flip': 'swatches',
  'lights-out': 'swatches',
  hangman: 'letters',
  'word-search': 'letters',
  'tic-tac-toe': 'grid',
  'four-in-a-row': 'grid',
  'twenty-forty-eight': 'grid',
  minesweeper: 'grid',
  'mini-sudoku': 'grid',
  nonogram: 'grid',
  'sudoku-9x9': 'grid',
  'word-loom': 'tiles',
  'tile-garden': 'tiles',
  'word-tile-rush': 'tiles',
  'pipe-connect': 'path',
  slitherlink: 'path',
  'warehouse-push': 'path',
  'beacon-lattice': 'path',
  mancala: 'board',
  checkers: 'board',
  gomoku: 'board',
  'nine-mens-morris': 'board',
  reversi: 'board',
  'dots-and-boxes': 'board',
  'pass-the-picture': 'sketch',
};

export function arcadePreviewMotif(slug: string): ArcadePreviewMotif | undefined {
  return motifBySlug[slug];
}

const cell = (x: number, y: number, kind: 'base' | 'ink' | 'accent' | 'line') => (
  <rect key={`${x}-${y}-${kind}`} x={x} y={y} width="16" height="16" rx="4" className={`arcade-card-preview__${kind === 'base' ? 'base' : kind}`} />
);

function motifArt(motif: ArcadePreviewMotif): ReactElement {
  switch (motif) {
    case 'cards':
      return (
        <>
          <rect x="46" y="14" width="40" height="58" rx="6" className="arcade-card-preview__base" />
          <rect x="74" y="20" width="40" height="58" rx="6" className="arcade-card-preview__base" />
          <circle cx="94" cy="49" r="8" className="arcade-card-preview__accent" />
        </>
      );
    case 'fan':
      return (
        <>
          <path d="M80 80 L30 30 M80 80 L56 18 M80 80 L104 18 M80 80 L130 30" className="arcade-card-preview__line" />
          <circle cx="80" cy="80" r="6" className="arcade-card-preview__ink" />
          <circle cx="104" cy="18" r="7" className="arcade-card-preview__accent" />
        </>
      );
    case 'sequence':
      return (
        <>
          <path d="M28 45 H132" className="arcade-card-preview__line" />
          {[36, 60, 84, 108, 124].map((x, i) => (
            <circle key={x} cx={x} cy="45" r="8" className={i % 2 ? 'arcade-card-preview__accent' : 'arcade-card-preview__ink'} />
          ))}
        </>
      );
    case 'swatches':
      return (
        <>
          <rect x="34" y="20" width="32" height="24" rx="4" className="arcade-card-preview__ink" />
          <rect x="70" y="20" width="32" height="24" rx="4" className="arcade-card-preview__accent" />
          <rect x="106" y="20" width="32" height="24" rx="4" className="arcade-card-preview__base" />
          <rect x="34" y="50" width="32" height="24" rx="4" className="arcade-card-preview__accent" />
          <rect x="70" y="50" width="32" height="24" rx="4" className="arcade-card-preview__base" />
          <rect x="106" y="50" width="32" height="24" rx="4" className="arcade-card-preview__ink" />
        </>
      );
    case 'letters':
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={36 + i * 20} y="33" width="14" height="22" rx="3" className={i === 2 ? 'arcade-card-preview__accent' : 'arcade-card-preview__base'} />
          ))}
          <path d="M36 66 H116" className="arcade-card-preview__line" />
        </>
      );
    case 'grid': {
      const filled = new Set(['0-0', '2-1', '4-0', '1-2', '3-2', '0-2']);
      const cells: ReactElement[] = [];
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          const key = `${c}-${r}`;
          const kind = filled.has(key) ? (r === 1 ? 'accent' : 'ink') : 'base';
          cells.push(cell(38 + c * 20, 19 + r * 20, kind));
        }
      }
      return <>{cells}</>;
    }
    case 'tiles':
      return (
        <>
          <rect x="36" y="24" width="28" height="28" rx="6" className="arcade-card-preview__ink" />
          <rect x="68" y="24" width="28" height="28" rx="6" className="arcade-card-preview__base" />
          <rect x="100" y="24" width="28" height="28" rx="6" className="arcade-card-preview__accent" />
          <rect x="52" y="56" width="28" height="28" rx="6" className="arcade-card-preview__base" />
          <rect x="84" y="56" width="28" height="28" rx="6" className="arcade-card-preview__ink" />
        </>
      );
    case 'path':
      return (
        <>
          <path d="M34 62 H60 V28 H96 V48 H124" className="arcade-card-preview__path" />
          <circle cx="34" cy="62" r="7" className="arcade-card-preview__accent" />
          <circle cx="124" cy="48" r="7" className="arcade-card-preview__ink" />
        </>
      );
    case 'board': {
      const lines: ReactElement[] = [];
      for (let i = 0; i < 5; i += 1) {
        lines.push(<path key={`h${i}`} d={`M40 ${22 + i * 11} H120`} className="arcade-card-preview__line" />);
        lines.push(<path key={`v${i}`} d={`M${40 + i * 20} 22 V66`} className="arcade-card-preview__line" />);
      }
      return (
        <>
          {lines}
          <circle cx="60" cy="33" r="5" className="arcade-card-preview__ink" />
          <circle cx="100" cy="55" r="5" className="arcade-card-preview__ink" />
          <circle cx="80" cy="44" r="5" className="arcade-card-preview__accent" />
        </>
      );
    }
    case 'sketch':
      return (
        <>
          <path d="M34 60 C56 22 84 74 108 36 S130 30 128 50" className="arcade-card-preview__sketch" />
          <circle cx="112" cy="62" r="6" className="arcade-card-preview__accent" />
        </>
      );
  }
}

export function ArcadeGamePreview({ slug }: { slug: string }) {
  const motif = arcadePreviewMotif(slug);
  if (!motif) return null;
  return (
    <div className="arcade-card-preview" aria-hidden="true" data-preview-motif={motif}>
      <svg viewBox="0 0 160 90" width="160" height="90" focusable="false" aria-hidden="true">
        {motifArt(motif)}
      </svg>
    </div>
  );
}
