import { useEffect, useMemo, useState } from 'react';
import { ShareControl } from '../components/ShareControl';
import { Link, useParams } from 'react-router';
import { PaginatedPrintables } from '../components/PaginatedPrintables';
import { PageIntro } from '../components/Primitives';
import { getPublishedPrintableTopics, getPrintableTopicPath } from '../content/printableTopics';
import { getPrintableCategories } from '../content/printableDiscovery';
import { getPrintableTopicDescription } from '../content/printableTopicPresentation';
import { NotFoundPage } from './NotFoundPage';
import { LevelDesignHubIntro } from '../components/LevelDesignHubIntro';
import { LEVEL_DESIGN_TOPIC_SLUG } from '../content/level-design-workflow';
export { getTeacherTopicDescription } from '../content/printableTopicPresentation';

/** Deterministic per-topic seed used for SSR and first client render, so the
 *  prerendered slider hydrates without a text/structure mismatch. The session
 *  rotation below replaces it in an effect after mount. */
function stableTopicSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }
  return (hash >>> 0) || 1;
}

/** One seed per browser session, so the "Keep exploring" rotation differs between
 *  visits but stays stable while a visitor is tapping through the slider. */
function exploreSessionSeed(): number {
  try {
    const existing = sessionStorage.getItem('nocharge-topic-explore-seed');
    if (existing) return Number(existing) || 1;
    const created = Math.floor(Math.random() * 2 ** 31);
    sessionStorage.setItem('nocharge-topic-explore-seed', String(created));
    return created;
  } catch {
    return 12345;
  }
}

function seededPick<T>(items: readonly T[], count: number, seed: number): T[] {
  const copy = [...items];
  let state = (seed >>> 0) || 1;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rand() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy.slice(0, count);
}

export function PrintableTopicRoute() {
  const { slug } = useParams();
  const topics = getPublishedPrintableTopics();
  const topic = topics.find(candidate => candidate.slug === slug);
  const [exploreSeed, setExploreSeed] = useState(() => stableTopicSeed(topic?.slug ?? ''));
  useEffect(() => {
    setExploreSeed(exploreSessionSeed());
  }, []);
  const rotatedSheets = useMemo(
    () => seededPick(topic?.entries ?? [], 4, exploreSeed),
    [topic, exploreSeed],
  );
  if (!topic) return <NotFoundPage />;
  const category = getPrintableCategories().find(candidate => candidate.slug === topic.collection)!;
  const siblingTopics = topics.filter(candidate => candidate.collection === topic.collection && candidate.id !== topic.id).slice(0, 2);
  return <div className="page-container destination-page printable-topic-page" data-printable-topic={topic.slug}>
    <PageIntro eyebrow={`Printables / ${category.name}`} title={topic.name} lead={getPrintableTopicDescription(topic)}
      breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: category.name, href: category.path }, { label: topic.name }]} status={false} />
    <ShareControl title={topic.name} text={getPrintableTopicDescription(topic)} url={`https://nocharge.net${getPrintableTopicPath(topic.slug)}`} image="https://nocharge.net/og-nocharge.png" pinterest />
    <p className="printable-topic-count">{topic.entries.length} {topic.entries.length === 1 ? 'sheet' : 'sheets'} · US Letter and A4 · No account or upload</p>
    <aside className="printable-collection-note" aria-label="About these sheets">
      {topic.teacherFocused ? <p>Choose by the skill and prerequisites on each sheet, not an assumed grade level. No curriculum alignment is claimed; adapt to your learners. Full directions and readiness notes remain on the individual pages.</p> : <p>Open a sheet for full directions, setup and any materials needed. Print or save as PDF from your browser; your inputs stay on the page.</p>}
      <p>Answer guides appear only where there are checkable responses. Open-ended drawing, writing and planning pages do not have a single correct answer.</p>
    </aside>
    {topic.slug === LEVEL_DESIGN_TOPIC_SLUG && <LevelDesignHubIntro topic={topic} />}
    <PaginatedPrintables key={topic.id} entries={topic.entries} catalogId={topic.slug} concise />
    <nav className="section-spacing printable-related-topics printable-snap-nav" aria-label="Related printable topics">
      <h2>Keep exploring</h2>
      <div className="printable-explore-slider" data-printable-explore-slider>
        {siblingTopics.map(candidate => (
          <Link key={candidate.id} className="printable-explore-card" to={getPrintableTopicPath(candidate.slug)}>
            <span className="printable-explore-card__eyebrow">Related topic</span>
            <span className="printable-explore-card__title">{candidate.name}</span>
            <span className="printable-explore-card__meta">{candidate.entries.length} {candidate.entries.length === 1 ? 'sheet' : 'sheets'} · {category.name}</span>
          </Link>
        ))}
        {rotatedSheets.map(entry => (
          <Link key={entry.id} className="printable-explore-card" to={`/printables/${entry.slug}/`}>
            <span className="printable-explore-card__eyebrow">Sheet in {topic.name}</span>
            <span className="printable-explore-card__title">{entry.title}</span>
            <span className="printable-explore-card__meta">US Letter and A4 · Portrait</span>
          </Link>
        ))}
      </div>
      <p><Link to={category.path}>All {category.name} sheets</Link> · <Link to="/printables/">← All printables</Link></p>
    </nav>
  </div>;
}
