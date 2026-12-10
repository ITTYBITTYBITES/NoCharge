import { Link, useParams } from 'react-router';
import { ContentCard } from '../components/ContentCard';
import { PageIntro } from '../components/Primitives';
import { getPublishedPrintableTopics } from '../content/printableTopics';
import { getPrintableCategoryPath } from '../content/printableDiscovery';
import { NotFoundPage } from './NotFoundPage';

const descriptions: Record<string, string> = {
  E01: 'Explore quantities, place value, ordering, rounding and decimal comparisons. The sheets include concrete descriptions, worked examples where useful, and checking guides.',
  E02: 'Practice addition, subtraction, multiplication and division through focused problems, strategy comparisons and error analysis. Check your reasoning with the separate answer guides.',
  E03: 'Connect equal parts, fraction models, equivalence, operations and decimals. Work from the stated whole and use the guides to check each step.',
  E04: 'Reason about shape properties, coordinates, area, perimeter, volume and measurement units. Ruler-position tasks use stated values rather than uncalibrated printed scales.',
  E05: 'Read time descriptions, solve elapsed-time tasks, work with explicitly labeled US dollar amounts and interpret fictional datasets. Chart tasks include labels and scale reasoning.',
  E06: 'Explore English spelling patterns, word families, blends, digraphs and contextual word choices. Ask a helper to model unfamiliar words; pronunciations vary by accent.',
  E07: 'Read original short passages, notices, letters and a poem, then answer questions using text evidence. The guides distinguish direct answers from supported interpretations.',
  E08: 'Edit original sentences, check agreement and punctuation, and revise for clarity. The guides allow alternative grammatical wording where appropriate.',
  E09: 'Plan low-risk observations, record measurements and distinguish evidence from inference. Some sheets use fictional datasets; hands-on tasks include safety and limitation prompts.',
  E10: 'Plan lessons, stations, group tasks and reflections using practical writing spaces. Use group labels, avoid personal records, and adapt the prompts to your setting.',
};
export function getTeacherTopicDescription(id: string): string { return descriptions[id] ?? ''; }

export function PrintableTopicRoute() {
  const { slug } = useParams();
  const topic = getPublishedPrintableTopics().find(candidate => candidate.slug === slug);
  if (!topic) return <NotFoundPage />;
  return <div className="page-container destination-page" data-printable-topic={topic.slug}>
    <PageIntro eyebrow="Printables / Learning & Practice" title={topic.name} lead={descriptions[topic.id]}
      breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: 'Learning & Practice', href: getPrintableCategoryPath('Learning & Practice') }, { label: topic.name }]} status={false} />
    <p>{topic.entries.length} printable activities · US Letter and A4 · No account required</p>
    <p>Choose by the skill and prerequisites in the instructions, not an assumed grade level. These resources do not claim curriculum alignment or replace teacher judgment. Open a sheet to print it; answer guides are available only for tasks with checkable responses.</p>
    <div className="catalog-grid">{topic.entries.map(entry => <ContentCard key={entry.id} entry={entry} />)}</div>
    <p><Link to="/printables/categories/learning-practice/">← Learning & Practice</Link></p>
  </div>;
}
