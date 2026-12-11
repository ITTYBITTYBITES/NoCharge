import { ExperienceStage } from './ExperienceStage';
import { recordRecentPlay } from '../../lib/recentPlay';
import { useEffect, useRef, useState } from 'react';
import { SimulationEngine } from './yearglass/simulation/SimulationEngine';
import './yearglassSanctuary.css';

export default function YearglassSanctuary() {
  const root = useRef<HTMLDivElement>(null);
  const [generation, setGeneration] = useState(0);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let disposed = false;
    setReady(false); setEntered(false); setError('');
    const engine = new SimulationEngine(host, { onReady: () => { if (!disposed) setReady(true); } });
    const reset = () => { if (!disposed) setGeneration(value => value + 1); };
    host.addEventListener('yearglass-reset', reset);
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') host.querySelector<HTMLButtonElement>('.yg-modal-close')?.click();
    };
    host.addEventListener('keydown', escape);
    void engine.mount(host).catch(() => { if (!disposed) setError('The sanctuary could not start. Please reload this page to try again.'); });
    return () => {
      disposed = true;
      host.removeEventListener('yearglass-reset', reset);
      host.removeEventListener('keydown', escape);
      void engine.destroy();
      host.replaceChildren();
    };
  }, [generation]);
  return <ExperienceStage title="Yearglass Sanctuary" slug="yearglass-sanctuary"><section className="interactive-module yearglass-experience" aria-label="Yearglass Sanctuary">
    <div className="yearglass-frame">
      <div ref={root} className="yearglass-host" data-yearglass-ready={ready} />
      {!entered && <div className="yearglass-intro"><h2>I was here waiting for you.</h2><p>A living sanctuary, saved in this browser.</p><button className="button button--primary" disabled={!ready} onClick={() => { setEntered(true); recordRecentPlay('experience-yearglass-sanctuary'); }}>{ready ? 'Enter your sanctuary' : 'Preparing sanctuary…'}</button></div>}
      {error && <p className="yearglass-error" role="alert">{error}</p>}
    </div>
    <p className="experience-source-note">Adapted from YearGlass Sanctuary. <a href="/licenses/yearglass-sanctuary.txt">MIT license notice</a>.</p>
  </section></ExperienceStage>;
}
