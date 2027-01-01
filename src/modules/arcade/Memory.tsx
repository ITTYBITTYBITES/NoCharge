import { useState } from 'react';
import { Phase4CGame } from './Phase4CGame';
import PatternPairs from './PatternPairs';

/**
 * Consolidated Memory shell (PR 3): Pattern Pairs (canonical, featured) and
 * the former Memory Match board share one matching engine family. Pattern
 * Pairs keeps its own pause-safe elapsed clock (tab-hidden / blur pauses the
 * mismatch reveal and clock exactly as before); switching modes remounts the
 * active board. Progress is recorded under the canonical `pattern-pairs`
 * slug and legacy `memory-match` progress is migrated in evaluateProgress.
 */
type MemoryMode = 'pattern-pairs' | 'memory-match';

export default function Memory() {
  const [mode, setMode] = useState<MemoryMode>('pattern-pairs');
  return (
    <div>
      <div className="arcade-mode-selector" role="group" aria-label="Memory game mode">
        <button
          type="button"
          aria-pressed={mode === 'pattern-pairs'}
          onClick={() => setMode('pattern-pairs')}
        >
          Pattern Pairs
        </button>
        <button
          type="button"
          aria-pressed={mode === 'memory-match'}
          onClick={() => setMode('memory-match')}
        >
          Memory Match
        </button>
      </div>
      {mode === 'pattern-pairs' ? (
        <PatternPairs key="pattern-pairs" />
      ) : (
        <Phase4CGame key="memory-match" game="memory-match" />
      )}
    </div>
  );
}
