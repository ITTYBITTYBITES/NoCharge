import { Link } from 'react-router';
import { getPublishedBySection } from '../content/registry';
import { getContentPath } from '../content/sections';
import { getToolGroups } from '../content/toolDiscovery';
import { ArrowIcon } from './Icons';
import { SectionHeading } from './Primitives';
import { ToolPreview } from './ToolPreview';

const picks = [
  { slug: 'contrast-checker', description: 'Check the contrast ratio of two colors.', preview: 'contrast' },
  { slug: 'ambient-mixer', description: 'Mix browser-generated ambient sound textures.', preview: 'audio' },
  { slug: 'screen-calculator', description: 'Calculate aspect ratios, resolution and pixel density.', preview: 'screen' },
  { slug: 'json-workbench', description: 'Validate, format or minify JSON locally.', preview: 'json' },
] as const;

export function HomeTools() {
  const published = getPublishedBySection('tools');
  const tools = picks.flatMap(pick => {
    const entry = published.find(item => item.slug === pick.slug);
    return entry ? [{ ...pick, entry }] : [];
  });
  return <section className="home-tools section-spacing" aria-labelledby="home-tools-title" data-home-tools>
    <SectionHeading id="home-tools-title" eyebrow="Make it useful" title="Interactive browser tools &amp; embeddable widgets">
      Find a tool for a lesson, article, creative project, or everyday task. Use it free in your browser or embed its ad-free view on your site.
    </SectionHeading>
    <div className="home-tools__grid">
      {tools.map(({ entry, description, preview }) => <article className="home-tool" key={entry.id} data-tool-slug={entry.slug}>
        <ToolPreview kind={preview} />
        <div className="home-tool__body">
          <p className="home-printable__meta">{entry.category}</p>
          <h3><Link to={getContentPath(entry)}>{entry.title}</Link></h3>
          <p className="home-printable__description">{description}</p>
          <Link className="home-printable__link" to={getContentPath(entry)}>Open tool <span className="sr-only">{entry.title}</span> <ArrowIcon /></Link>
        </div>
      </article>)}
    </div>
    <nav className="home-tools__categories" aria-label="Tool categories">
      {getToolGroups().map(group => <Link key={group.id} to={`/tools/?${new URLSearchParams({ category: group.category })}#directory-title`}>{group.category}</Link>)}
    </nav>
    <Link className="button button--primary home-printables__cta" to="/tools/">Explore all tools <ArrowIcon /></Link>
  </section>;
}
