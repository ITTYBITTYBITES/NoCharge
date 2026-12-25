import { ExperienceStage } from './ExperienceStage';
import { recordRecentPlay } from '../../lib/recentPlay';
import { useEffect, useRef } from 'react';
import { initShatteredFoil } from './initShatteredFoil';
import { shatteredFoilMarkup } from './shatteredFoilMarkup';
import './shatteredFoil.css';

export default function ShatteredFoil() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    host.innerHTML = shatteredFoilMarkup;
    const destroy = initShatteredFoil(host, () => recordRecentPlay('experience-shattered-foil'));
    return () => { destroy(); host.replaceChildren(); };
  }, []);
  return <ExperienceStage title="Shattered Foil" slug="shattered-foil" preview fullscreenBanner="hidden" landscapeLock chrome="corner-menu"><section className="interactive-module shattered-foil-module" aria-label="Shattered Foil"><p className="experience-source-note">Publisher build: TriPeaks and Pyramid are source prototypes, menu progression counters are illustrative, and the daily button deals a fresh shuffle rather than a shared seeded challenge. Ad-based deck unlocking is unavailable.</p><div ref={root} className="shattered-foil-root" data-theme="daylight" /></section></ExperienceStage>;
}
