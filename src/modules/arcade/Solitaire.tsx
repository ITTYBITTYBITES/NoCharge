import { useState } from 'react';
import { Phase4CGame } from './Phase4CGame';
import type { Phase4cGameId } from './phase4c-engines';

/**
 * Consolidated Solitaire shell (PR 3): Klondike and FreeCell share the deck /
 * foundation rail engine. Switching modes remounts the game with a fresh
 * deal; progress is recorded under the canonical `klondike` slug and legacy
 * `freecell` progress is migrated in evaluateProgress.
 */
type SolitaireMode = Extract<Phase4cGameId, 'klondike' | 'freecell'>;

export default function Solitaire() {
  const [mode, setMode] = useState<SolitaireMode>('klondike');
  return (
    <div>
      <div className="arcade-mode-selector" role="group" aria-label="Solitaire variant">
        <button
          type="button"
          aria-pressed={mode === 'klondike'}
          onClick={() => setMode('klondike')}
        >
          Klondike
        </button>
        <button
          type="button"
          aria-pressed={mode === 'freecell'}
          onClick={() => setMode('freecell')}
        >
          FreeCell
        </button>
      </div>
      <Phase4CGame key={mode} game={mode} />
    </div>
  );
}
