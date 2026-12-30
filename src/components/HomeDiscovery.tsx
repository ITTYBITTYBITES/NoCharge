import { getPublishedManifestEntries } from '../content/manifest';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { HOME_FEATURED_STUDIO, getRecentlyPlayedArcadeEntries } from '../content/homeDiscovery';
import { getContentPath } from '../content/sections';
import { clearRecentPlay, readRecentPlay, RECENT_PLAY_EVENT, RECENT_PLAY_KEY, EXPERIENCE_RECENT_KEY } from '../lib/recentPlay';
import { useT } from '../i18n/useT';
import { SectionHeading } from './Primitives';

/** Minimal coloring-sheet, palette, and colored-pencil artwork for the Color Studio spotlight. */
function ColorStudioSpotlightArt() {
  const ink = '#17202A';
  const paletteBlobs = [
    { cx: 224, cy: 52, fill: '#C94F6D' },
    { cx: 248, cy: 44, fill: '#E9B44C' },
    { cx: 272, cy: 52, fill: '#3F5FBF' },
    { cx: 216, cy: 74, fill: '#3E9B4F' },
    { cx: 246, cy: 78, fill: '#7C4DBE' },
    { cx: 276, cy: 76, fill: '#D95D39' },
  ];
  const pencils = [
    { fill: '#D95D39', transform: 'translate(196 118) rotate(-24)' },
    { fill: '#3F5FBF', transform: 'translate(204 140) rotate(-24)' },
    { fill: '#E9B44C', transform: 'translate(212 162) rotate(-24)' },
  ];
  return (
    <svg viewBox="0 0 320 190" focusable="false" role="presentation">
      {/* Coloring sheet with a partly colored flower outline. */}
      <g>
        <rect x="28" y="22" width="150" height="146" rx="8" fill="#FFFDF8" stroke={ink} strokeWidth="4" />
        <path d="M154 22 L178 48 L154 48 Z" fill="#EDE6DA" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M103 48 C116 60 116 74 103 84 C90 74 90 60 103 48 Z" fill="#C94F6D" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M72 68 C88 70 96 79 96 94 C82 96 73 86 72 68 Z" fill="#FFFDF8" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M134 68 C118 70 110 79 110 94 C124 96 133 86 134 68 Z" fill="#FFFDF8" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M84 102 C94 96 104 101 106 112 C96 118 86 114 84 102 Z" fill="#FFFDF8" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M122 102 C112 96 102 101 100 112 C110 118 120 114 122 102 Z" fill="#FFFDF8" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="103" cy="88" r="13" fill="#E9B44C" stroke={ink} strokeWidth="3" />
        <path d="M103 101 C102 122 102 136 103 150" fill="none" stroke="#3E9B4F" strokeWidth="5" strokeLinecap="round" />
        <path d="M103 128 C92 124 84 128 80 138 C90 143 100 139 103 128 Z" fill="#3E9B4F" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M58 152 C76 146 96 146 114 152" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        <path d="M126 154 C138 150 148 151 156 154" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Artist palette. */}
      <g>
        <path
          d="M292 34 C272 26 238 28 220 42 C202 56 198 76 210 90 C224 106 252 104 272 96 C292 88 304 70 300 54 C298 45 297 38 292 34 Z"
          fill="#F3D9AE"
          stroke={ink}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {paletteBlobs.map((blob) => (
          <circle key={blob.fill} cx={blob.cx} cy={blob.cy} r="9" fill={blob.fill} stroke={ink} strokeWidth="3" />
        ))}
        <ellipse cx="258" cy="64" rx="10" ry="7" fill="#FFFDF8" stroke={ink} strokeWidth="3" transform="rotate(-18 258 64)" />
      </g>

      {/* Colored pencils resting below the palette. */}
      {pencils.map((pencil) => (
        <g key={pencil.fill} transform={pencil.transform}>
          <rect x="0" y="0" width="76" height="13" rx="2" fill={pencil.fill} stroke={ink} strokeWidth="3" />
          <polygon points="76,0 94,6.5 76,13" fill="#F2D5A7" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="88,4.2 94,6.5 88,8.8" fill={ink} />
          <rect x="-14" y="0" width="14" height="13" fill="#CBD5DF" stroke={ink} strokeWidth="3" />
          <rect x="-24" y="1" width="10" height="11" rx="2" fill="#E58AA5" stroke={ink} strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}

export function HomeHighlights() {
  const { t } = useT();
  return <section className="home-spotlight section-spacing" aria-labelledby="home-spotlight-title" data-editorial-features>
    <SectionHeading id="home-spotlight-title" eyebrow={t('home.featured.eyebrow')} title={t('home.featured.title')}>
      {t('home.featured.description')}
    </SectionHeading>
    <div className="home-spotlight__grid home-spotlight__grid--single">
      <article className="home-spotlight__lead" data-entry-slug={HOME_FEATURED_STUDIO.slug}>
        <div className="home-spotlight__art" aria-hidden="true"><ColorStudioSpotlightArt /></div>
        <div className="home-spotlight__copy"><p className="eyebrow">{t('home.featured.pick')}</p>
          <h3><Link to={HOME_FEATURED_STUDIO.href}>{HOME_FEATURED_STUDIO.title}</Link></h3><p>{HOME_FEATURED_STUDIO.summary}</p>
          <Link className="button button--primary" to={HOME_FEATURED_STUDIO.href}>{t('home.featured.open')}</Link>
        </div>
      </article>
    </div>
  </section>;
}

export function ArcadeRecentlyPlayed() { return <RecentReturnLinks section="arcade" />; }

export function RecentReturnLinks({ section }: { section: 'arcade' | 'experiences' }) {
  const { t } = useT();
  // Match SSR on the first render; private browser history is never prerendered.
  const [ids, setIds] = useState<string[]>([]);
  const [message, setMessage] = useState<'cleared' | 'failed' | ''>('');
  useEffect(() => {
    const update = () => setIds(readRecentPlay(undefined, section));
    const storage = (event: StorageEvent) => { if (event.key === RECENT_PLAY_KEY || event.key === EXPERIENCE_RECENT_KEY || event.key === null) update(); };
    update();
    window.addEventListener(RECENT_PLAY_EVENT, update);
    window.addEventListener('storage', storage);
    return () => { window.removeEventListener(RECENT_PLAY_EVENT, update); window.removeEventListener('storage', storage); };
  }, [section]);
  const entries = section === 'arcade' ? getRecentlyPlayedArcadeEntries(ids) : getPublishedManifestEntries('experiences').filter(entry => ids.includes(entry.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  if (!entries.length) return null;
  return <section className="home-recent section-spacing" aria-labelledby="arcade-recent-title" data-recently-played={section}>
    <SectionHeading id="arcade-recent-title" sectionKind={section === 'arcade' ? 'arcade' : 'apps'} eyebrow="On this device" title={section === 'arcade' ? 'Recently Played Arcade' : 'Recently Opened Experiences'}
      aside={entries.length ? <button type="button" className="button button--secondary" onClick={() => {
        const cleared = clearRecentPlay(undefined, section);
        if (cleared) setIds([]);
        setMessage(cleared ? 'cleared' : 'failed');
      }}>{t('home.recent.clear')}</button> : undefined}>
      Quick return links only—not saved-state resume. {section === 'experiences' && 'Individual Experiences may offer their own local saves.'}
    </SectionHeading>
    {message && <p role="status">{t(`home.recent.${message}`)}</p>}
    <ul className="home-recent__list">{entries.map(entry => <li key={entry.id}>
      <h3>{entry.title}</h3><Link className="button button--secondary" to={getContentPath(entry)}>{t('home.recent.open', { title: entry.title })}</Link>
    </li>)}</ul>
  </section>;
}
