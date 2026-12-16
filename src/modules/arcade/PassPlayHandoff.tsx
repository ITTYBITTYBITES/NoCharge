import { createContext, useContext, useEffect, useLayoutEffect, useId, useRef, useState, type PropsWithChildren } from 'react';

type Player = 1 | 2;
type Handoff = { request: (player: Player, fallback?: string) => void; blocked: () => boolean; clear: () => void };
const noop: Handoff = { request: () => {}, blocked: () => false, clear: () => {} };
const Context = createContext<Handoff>(noop);
export const usePassPlayHandoff = () => useContext(Context);

/** Names and preference are held only in the mounted page, never in storage. */
export function PassPlayHandoff({ children }: PropsWithChildren) {
  const [enabled, setEnabled] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsId = useId();
  const enabledRef = useRef(enabled); enabledRef.current = enabled;
  const [hideBoard, setHideBoard] = useState(false);
  const [names, setNames] = useState<string[]>(['', '']);
  const [next, setNext] = useState<Player | null>(null);
  const [fallback, setFallback] = useState('');
  const pending = useRef<Player | null>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (surface.current) surface.current.inert = next !== null; }, [next]);
  const priorFocus = useRef<HTMLElement | null>(null);

  const clear = () => { pending.current = null; setNext(null); };
  const request = (player: Player, label = `Player ${player}`) => {
    if (!enabledRef.current || pending.current) return;
    priorFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSettingsOpen(false);
    pending.current = player; setFallback(label); setNext(player);
  };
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
  return <Context.Provider value={{ request, blocked: () => pending.current !== null, clear }}>
    <div className="pass-play-settings-wrap">
      <div className="pass-play-settings-bar">
        <p>Pass &amp; Play <span aria-hidden="true">·</span> Handoff {enabled ? 'On' : 'Off'}</p>
        <button type="button" className="button button--secondary pass-play-settings-toggle" aria-expanded={settingsOpen} aria-controls={settingsId} onClick={() => setSettingsOpen(open => !open)}>Settings</button>
      </div>
    <fieldset className="pass-play-settings" id={settingsId} hidden={!settingsOpen}><legend>Pass &amp; Play settings</legend>
      <label><input type="checkbox" checked={enabled} onChange={event => { setEnabled(event.target.checked); enabledRef.current = event.target.checked; if (!event.target.checked) clear(); }} /> Pause between turns for handoff</label>
      <label><input type="checkbox" checked={hideBoard} onChange={event => setHideBoard(event.target.checked)} /> Cover the board during handoff</label>
      <div className="pass-play-settings__names">{[1, 2].map(player => <label key={player}>Player {player} name (optional)
        <input type="text" maxLength={18} autoComplete="off" value={names[player - 1]} onChange={event => { const value = event.target.value; setNames(old => old.map((name, index) => index === player - 1 ? value : name)); }} />
      </label>)}</div><p>Names and settings stay on this page and reset when you leave.</p>
    </fieldset>
    </div>
    <div className="pass-play-surface-wrap">
      <div ref={surface} tabIndex={-1} aria-hidden={next !== null}>{children}</div>
      {next && <div className={`pass-play-handoff${hideBoard ? ' pass-play-handoff--private' : ''}`} role="dialog" aria-modal="true" aria-labelledby="pass-play-handoff-title">
        <div className="pass-play-handoff__panel"><p className="eyebrow">Pass &amp; Play</p><h2 id="pass-play-handoff-title">Pass to {names[next - 1].trim() || fallback}</h2><p role="status">{hideBoard ? 'Hand over the device, then continue when ready. The board is covered during the handoff.' : 'Hand over the device, then continue when ready. The board remains visible.'}</p><button ref={continueButton} className="button button--primary" type="button" onClick={ready}>I’m ready · Continue</button></div>
      </div>}
    </div>
  </Context.Provider>;
}
