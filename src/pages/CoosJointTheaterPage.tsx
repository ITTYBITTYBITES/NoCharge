import { Link } from 'react-router';
import { Breadcrumbs } from '../components/Primitives';
import { ClickToLoadYouTubeTrailer } from '../components/ClickToLoadYouTubeTrailer';
import { theaterFaq, theaterSeries } from '../content/coosJointTheater';

export function CoosJointTheaterPage() {
  return <article className="page-container theater-page">
    <Breadcrumbs items={[{ label: 'App Experiences', href: '/experiences/' }, { label: "Coo's Joint: Coffee Idle", href: '/experiences/coosjoint/' }, { label: 'Theater' }]} />
    <header className="theater-hero"><p className="eyebrow">ITTYBITTYBITES · Animated shorts</p><h1>Coo’s Joint Theater</h1><h2>What is the Coo&apos;s Joint Animated Universe?</h2><p>{theaterFaq[0].answer}</p><p>Explore the shifts, characters and small mysteries of the café, from first light to closing time. Game trailers live on the experience pages, not in this theater.</p><Link to="/experiences/coosjoint/">← Back to Coo&apos;s Joint: Coffee Idle</Link></header>
    <nav className="theater-jump" aria-label="Series quick-jump bar"><strong>Series quick-jump</strong>{theaterSeries.map((series) => <a key={series.id} href={`#series-${series.slug}`}>{series.title}</a>)}</nav>
    {theaterSeries.map((series) => <section className="theater-series" id={`series-${series.slug}`} key={series.id}>
      <p className="eyebrow">{series.status} · {series.episodes.length} listed shorts</p><h2>{series.title}</h2><p className="theater-logline">{series.logline}</p><p>{series.summary}</p><p><strong>Setting:</strong> {series.settingNotes}</p><p><strong>Featured characters:</strong> {series.featuredCharacters.length ? series.featuredCharacters.join(', ') : 'Details awaiting verification.'}</p>
      <p className="theater-note">{series.catalogNote}</p><div className="theater-grid">{series.episodes.map((episode) => <article className="theater-card" key={episode.id}>
        <ClickToLoadYouTubeTrailer title={`${series.title} — ${episode.title}`} videoId={episode.youtubeVideoId} experienceSlug={`${series.slug}-${episode.id}`} eyebrowLabel="Animated short · Coo's Joint Theater" posterImage={episode.posterImage} posterAlt={`${episode.title} — ${series.title} poster artwork`} />
        <div className="theater-card__body"><h3>{episode.episodeNumber ? `Episode ${episode.episodeNumber}: ` : ''}{episode.title}</h3><p>{episode.synopsis}</p>{episode.publishDate && <p>Published <time dateTime={episode.publishDate}>{episode.publishDate}</time></p>}{episode.duration && <p>Duration: {episode.duration}</p>}{episode.keyBeats.length > 0 && <ul>{episode.keyBeats.map((beat) => <li key={beat}>{beat}</li>)}</ul>}<p>{episode.tags.join(' · ')}</p></div>
      </article>)}</div>
    </section>)}
    <section className="theater-series"><h2>Series FAQ</h2>{theaterFaq.map((item) => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}</section>
  </article>;
}
