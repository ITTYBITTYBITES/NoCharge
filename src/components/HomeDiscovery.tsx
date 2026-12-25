import { getPublishedManifestEntries } from '../content/manifest';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getHomeHighlights, getRecentlyPlayedArcadeEntries } from '../content/homeDiscovery';
import { getContentPath } from '../content/sections';
import { clearRecentPlay, readRecentPlay, RECENT_PLAY_EVENT, RECENT_PLAY_KEY, EXPERIENCE_RECENT_KEY } from '../lib/recentPlay';
import { useT } from '../i18n/useT';
import { ContentCard } from './ContentCard';
import { SectionHeading } from './Primitives';

export function HomeHighlights() {
  const { t } = useT();
  const [lead, ...supporting] = getHomeHighlights();
  if (!lead) return null;
  return <section className="home-spotlight section-spacing" aria-labelledby="home-spotlight-title" data-editorial-features>
    <SectionHeading id="home-spotlight-title" eyebrow={t('home.featured.eyebrow')} title={t('home.featured.title')}>
      {t('home.featured.description')}
    </SectionHeading>
    <div className={`home-spotlight__grid${supporting.length ? '' : ' home-spotlight__grid--single'}`}>
      <article className="home-spotlight__lead" data-entry-slug={lead.slug}>
        <div className="home-spotlight__art" aria-hidden="true"><span>♠</span><span>♦</span><span>♣</span></div>
        <div className="home-spotlight__copy"><p className="eyebrow">{t('home.featured.pick')}</p>
          <h3><Link to={getContentPath(lead)}>{lead.title}</Link></h3><p>{lead.summary}</p>
          <Link className="button button--primary" to={getContentPath(lead)}>{t('home.featured.open')}</Link>
        </div>
      </article>
      {supporting.length > 0 && <div className="home-spotlight__supporting">{supporting.map(entry => <ContentCard key={entry.id} entry={entry} compact />)}</div>}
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
