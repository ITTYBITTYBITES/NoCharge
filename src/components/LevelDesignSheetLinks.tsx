import { Link } from 'react-router';
import { getPrintableTopicPath, getPublishedPrintableTopics } from '../content/printableTopics';
import { getContentPath } from '../content/sections';
import { LEVEL_DESIGN_TOPIC_SLUG, levelDesignGuideFor, levelDesignNeighbors, levelDesignPhaseFor, LEVEL_DESIGN_PHASES } from '../content/level-design-workflow';
import { levelDesignGuides } from '../content/printable-level-design-guides';

/** Screen-only cross-links for a Game Level Design sheet. The strip is hidden in @media print. */
export function LevelDesignSheetLinks({ slug }: { slug: string }) {
  const phase = levelDesignPhaseFor(slug);
  if (!phase) return null;
  const guideSlug = levelDesignGuideFor(slug)?.slug;
  const guide = levelDesignGuides.find(candidate => candidate.slug === guideSlug);
  const topic = getPublishedPrintableTopics().find(candidate => candidate.slug === LEVEL_DESIGN_TOPIC_SLUG);
  const titles = new Map((topic?.entries ?? []).map(entry => [entry.slug, entry.title]));
  const siblings = LEVEL_DESIGN_PHASES.find(candidate => candidate.id === phase.id)!.sheets.filter(candidate => candidate !== slug && titles.has(candidate)).slice(0, 4);
  const { previous, next } = levelDesignNeighbors(slug);
  return (
    <nav className="printable-level-links" aria-labelledby="printable-level-links-title" data-level-design-links>
      <h2 id="printable-level-links-title">Related guide and printables</h2>
      <ul>
        <li>Hub: <Link to={getPrintableTopicPath(LEVEL_DESIGN_TOPIC_SLUG)}>Game Level Design, all {topic?.entries.length ?? 20} sheets</Link> · Phase: {phase.title}</li>
        {guide && <li>Guide: <Link to={getContentPath({ section: 'guides', slug: guide.slug })}>{guide.title}</Link></li>}
        {siblings.length > 0 && <li>Related printables: {siblings.map((candidate, index) => <span key={candidate}>{index > 0 && ', '}<Link to={`/printables/${candidate}/`}>{titles.get(candidate)}</Link></span>)}</li>}
      </ul>
      <div className="printable-level-links__nav">
        {previous && titles.has(previous) && <Link to={`/printables/${previous}/`}>← {titles.get(previous)}</Link>}
        {next && titles.has(next) && <Link to={`/printables/${next}/`}>{titles.get(next)} →</Link>}
      </div>
    </nav>
  );
}
