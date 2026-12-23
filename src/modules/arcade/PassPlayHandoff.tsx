import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useId, useMemo, useRef, useState, type PropsWithChildren } from 'react';

type Player = 1 | 2;
type Handoff = {
  request: (player: Player, fallback?: string) => void;
  blocked: () => boolean;
  clear: () => void;
  setPlayer: (player: Player) => void;
  endTurn: () => void;
};
const noop: Handoff = { request: () => {}, blocked: () => false, clear: () => {}, setPlayer: () => {}, endTurn: () => {} };
const Context = createContext<Handoff>(noop);
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export const usePassPlayHandoff = () => useContext(Context);

/** Names and preferences stay in the mounted page; no turn-view state is persisted. */
export function PassPlayHandoff({ children }: PropsWithChildren) {
  const [enabled, setEnabled] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsId = useId();
  const enabledRef = useRef(enabled); enabledRef.current = enabled;
  const [hideBoard, setHideBoard] = useState(false);
  const [acrossTable, setAcrossTable] = useState(false);
  const [names, setNames] = useState<string[]>(['', '']);
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  // False once a round or match ends, so the indicator stops saying "to move" until the next turn starts.
  const [turnOpen, setTurnOpen] = useState(true);
  const [next, setNext] = useState<Player | null>(null);
  const [fallback, setFallback] = useState('');
  const pending = useRef<Player | null>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => { if (surface.current) surface.current.inert = next !== null; }, [next]);
  const priorFocus = useRef<HTMLElement | null>(null);

  const setPlayer = useCallback((player: Player) => {
    setCurrentPlayer(previous => previous === player ? previous : player);
    setTurnOpen(true);
  }, []);
  const endTurn = useCallback(() => setTurnOpen(false), []);
  const clear = useCallback(() => { pending.current = null; setNext(null); }, []);
  const request = useCallback((player: Player, label = `Player ${player}`) => {
    // Keep the across-table indicator in sync even when the optional pause is off.
    setPlayer(player);
    if (!enabledRef.current || pending.current) return;
    priorFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSettingsOpen(false);
    pending.current = player; setFallback(label); setNext(player);
  }, [setPlayer]);
  const blocked = useCallback(() => pending.current !== null, []);
  const ready = () => {
    clear();
    const target = priorFocus.current;
    requestAnimationFrame(() => { if (target?.isConnected && !target.matches(':disabled')) target.focus(); else surface.current?.focus(); });
  };
  useEffect(() => {
    if (!next) return;
    continueButton.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); ready(); }
      else if (event.key === 'Tab') { event.preventDefault(); continueButton.current?.focus(); }
    };
    const handleFocus = (event: FocusEvent) => { if (event.target !== continueButton.current) continueButton.current?.focus(); };
    document.addEventListener('keydown', handleKey, true);
    document.addEventListener('focusin', handleFocus, true);
    return () => { document.removeEventListener('keydown', handleKey, true); document.removeEventListener('focusin', handleFocus, true); };
  }, [next]);

  const isTurnIndicatorFlipped = (player: Player) => acrossTable && player === 2;
  const currentLabel = names[currentPlayer - 1].trim() || `Player ${currentPlayer}`;
  const contextValue = useMemo(() => ({ request, blocked, clear, setPlayer, endTurn }), [request, blocked, clear, setPlayer, endTurn]);

  return <Context.Provider value={contextValue}>
    <div className="pass-play-settings-wrap">
      <div className="pass-play-settings-bar">
        <div className="pass-play-settings-bar__identity">
          <p className="pass-play-settings-bar__mode">Pass &amp; Play <span aria-hidden="true">·</span> Handoff {enabled ? 'On' : 'Off'}</p>
          <span className="pass-play-turn-indicator" data-pass-play-turn-indicator data-player={currentPlayer} data-turn-open={turnOpen} aria-live="polite">{turnOpen ? `${currentLabel} · to move` : 'Round over'}</span>
        </div>
        <div className="pass-play-settings-bar__actions">
          <button type="button" className="button button--secondary pass-play-across-table-toggle" aria-label="Across-the-table mode" aria-pressed={acrossTable} title="Rotate only Player 2’s turn notice by 180 degrees. The board stays fixed." onClick={() => setAcrossTable(value => !value)}>Across table {acrossTable ? 'On' : 'Off'}</button>
          <button type="button" className="button button--secondary pass-play-settings-toggle" aria-expanded={settingsOpen} aria-controls={settingsId} onClick={() => setSettingsOpen(open => !open)}>Settings</button>
        </div>
      </div>
      <fieldset className="pass-play-settings" id={settingsId} hidden={!settingsOpen}><legend>Pass &amp; Play settings</legend>
        <label><input type="checkbox" checked={enabled} onChange={event => { setEnabled(event.target.checked); enabledRef.current = event.target.checked; if (!event.target.checked) clear(); }} /> Pause between turns for handoff</label>
        <label><input type="checkbox" checked={hideBoard} onChange={event => setHideBoard(event.target.checked)} /> Cover the board during handoff</label>
        <p className="pass-play-settings__explanation">Across-table mode turns only Player 2’s notice toward them; the board, pieces, coordinates, controls, and hit areas stay in their normal orientation.</p>
        <div className="pass-play-settings__names">{[1, 2].map(player => <label key={player}>Player {player} name (optional)
          <input type="text" maxLength={18} autoComplete="off" value={names[player - 1]} onChange={event => { const value = event.target.value; setNames(old => old.map((name, index) => index === player - 1 ? value : name)); }} />
        </label>)}</div><p>Names and settings stay on this page and reset when you leave.</p>
      </fieldset>
    </div>
    <div className="pass-play-surface-wrap">
      <div ref={surface} className="pass-play-surface" tabIndex={-1} aria-hidden={next !== null}>{children}</div>
      {next && <div className={`pass-play-handoff${hideBoard ? ' pass-play-handoff--private' : ''}`} role="dialog" aria-modal="true" aria-labelledby="pass-play-handoff-title">
        <div className="pass-play-handoff__panel"><p className="eyebrow">Pass &amp; Play</p><h2 id="pass-play-handoff-title"><span className="pass-play-turn-indicator" data-pass-play-turn-indicator data-player={next} data-flipped={isTurnIndicatorFlipped(next)}>Pass to {names[next - 1].trim() || fallback}</span></h2><p role="status">{hideBoard ? 'Hand over the device, then continue when ready. The board is covered during the handoff.' : 'Hand over the device, then continue when ready. The board remains visible.'}</p><button ref={continueButton} className="button button--primary" type="button" onClick={ready}>I’m ready · Continue</button></div>
      </div>}
    </div>
  </Context.Provider>;
}
