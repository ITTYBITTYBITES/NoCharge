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

export function PrintableTopicRoute() {
  const { slug } = useParams();
  const topics = getPublishedPrintableTopics();
  const topic = topics.find(candidate => candidate.slug === slug);
  if (!topic) return <NotFoundPage />;
  const category = getPrintableCategories().find(candidate => candidate.slug === topic.collection)!;
  const related = topics.filter(candidate => candidate.collection === topic.collection && candidate.id !== topic.id).slice(0, 3);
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
    <nav className="section-spacing printable-related-topics" aria-label="Related printable topics">
      <h2>Keep exploring</h2>
      <ul>{related.map(candidate => <li key={candidate.id}><Link to={getPrintableTopicPath(candidate.slug)}>{candidate.name}</Link></li>)}</ul>
      <p><Link to={category.path}>All {category.name} sheets</Link> · <Link to="/printables/">← All printables</Link></p>
    </nav>
  </div>;
}
