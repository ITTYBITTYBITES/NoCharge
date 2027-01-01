import { useState } from 'react';
import { Phase4CGame } from './Phase4CGame';
import type { Phase4cGameId } from './phase4c-engines';

/**
 * Consolidated Sudoku shell (PR 3): the classic 9×9 board and the compact
 * 6×6 Mini board share one engine. Switching modes remounts the game with a
 * fresh deal; progress is recorded under the canonical `sudoku-9x9` slug and
 * legacy `mini-sudoku` progress is migrated in evaluateProgress.
 */
type SudokuMode = Extract<Phase4cGameId, 'sudoku-9x9' | 'mini-sudoku'>;

export default function Sudoku() {
  const [mode, setMode] = useState<SudokuMode>('sudoku-9x9');
  return (
    <div>
      <div className="arcade-mode-selector" role="group" aria-label="Sudoku board size">
        <button
          type="button"
          aria-pressed={mode === 'sudoku-9x9'}
          onClick={() => setMode('sudoku-9x9')}
        >
          9×9 Classic
        </button>
        <button
          type="button"
          aria-pressed={mode === 'mini-sudoku'}
          onClick={() => setMode('mini-sudoku')}
        >
          6×6 Mini
        </button>
      </div>
      <Phase4CGame key={mode} game={mode} />
    </div>
  );
}
