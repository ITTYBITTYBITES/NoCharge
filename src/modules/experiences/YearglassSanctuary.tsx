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
  return <ExperienceStage title="Yearglass Sanctuary" slug="yearglass-sanctuary" previewCard={<div className="yearglass-preview" data-yearglass-preview>
    <svg className="yearglass-preview__art" viewBox="0 0 400 220" aria-hidden="true" focusable="false">
      <defs><linearGradient id="yg-preview-bg" x2="0" y2="1"><stop stopColor="#253d38"/><stop offset="1" stopColor="#101c1b"/></linearGradient><linearGradient id="yg-preview-glass" x2="1" y2="1"><stop stopColor="#d8f4df" stopOpacity=".3"/><stop offset="1" stopColor="#98cfbd" stopOpacity=".07"/></linearGradient></defs>
      <rect width="400" height="220" fill="url(#yg-preview-bg)"/><circle cx="320" cy="45" r="52" fill="#d6b87c" opacity=".1"/>
      <path d="M0 187 Q200 166 400 187 V220 H0Z" fill="#604d39"/><ellipse cx="200" cy="189" rx="110" ry="13" fill="#0a1613" opacity=".6"/>
      <path d="M119 175 V107 A81 81 0 0 1 281 107 V175Z" fill="url(#yg-preview-glass)" stroke="#b8e3d2" strokeOpacity=".75" strokeWidth="3"/>
      <path d="M129 168 Q200 145 271 168 V175 H129Z" fill="#514d37"/>
      <g fill="none" stroke="#a5c898" strokeWidth="3" strokeLinecap="round"><path d="M184 166 Q179 139 163 120 M185 165 Q191 127 202 105 M218 166 Q219 138 238 120"/></g>
      <g fill="#78a77b"><ellipse cx="159" cy="119" rx="14" ry="7" transform="rotate(35 159 119)"/><ellipse cx="177" cy="140" rx="13" ry="6" transform="rotate(-32 177 140)"/><ellipse cx="205" cy="109" rx="14" ry="7" transform="rotate(-50 205 109)"/><ellipse cx="193" cy="130" rx="13" ry="6" transform="rotate(30 193 130)"/><ellipse cx="238" cy="121" rx="13" ry="7" transform="rotate(-35 238 121)"/><ellipse cx="222" cy="142" rx="12" ry="6" transform="rotate(27 222 142)"/></g>
      <ellipse cx="228" cy="161" rx="8" ry="5" fill="#d96c59"/><circle cx="231" cy="160" r="1.5" fill="#302928"/><path d="M110 176 H290 V184 Q200 192 110 184Z" fill="#b5a17b"/><path d="M136 99 Q142 70 159 57" fill="none" stroke="#e6fff2" strokeOpacity=".42" strokeWidth="4" strokeLinecap="round"/>
    </svg>
    <div className="yearglass-preview__copy"><p className="yearglass-preview__eyebrow">A quiet place to return to</p><h2>Your sanctuary awaits</h2><p>Visit a living terrarium, tend its plants and keep a journal in your browser.</p><p className="yearglass-preview__hint">Choose Play above to enter. Illustration of the experience.</p></div>
  </div>}><section className="interactive-module yearglass-experience" aria-label="Yearglass Sanctuary">
    <div className="yearglass-frame">
      <div ref={root} className="yearglass-host" data-yearglass-ready={ready} />
      {!entered && <div className="yearglass-intro"><h2>I was here waiting for you.</h2><p>A living sanctuary, saved in this browser.</p><button className="button button--primary" disabled={!ready} onClick={() => { setEntered(true); recordRecentPlay('experience-yearglass-sanctuary'); }}>{ready ? 'Enter your sanctuary' : 'Preparing sanctuary…'}</button></div>}
      {error && <p className="yearglass-error" role="alert">{error}</p>}
    </div>
    <p className="experience-source-note">Adapted from YearGlass Sanctuary. <a href="/licenses/yearglass-sanctuary.txt">MIT license notice</a>.</p>
  </section></ExperienceStage>;
}
