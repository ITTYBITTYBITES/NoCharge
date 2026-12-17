import { Link } from 'react-router';
import { getPublishedBySection } from '../content/registry';
import { getContentPath } from '../content/sections';
import { ArrowIcon } from './Icons';
import { SectionHeading } from './Primitives';
import { ToolPreview, type ToolPreviewKind } from './ToolPreview';

// The featured entries have purpose-matched, illustrative previews. Keep this
// small instead of adding preview markup to every tool in the directory.
const previewKinds: Readonly<Record<string, ToolPreviewKind>> = {
  'word-counter': 'writing',
  'contrast-checker': 'contrast',
};

export function FeaturedToolPreviews() {
  const featured = getPublishedBySection('tools').flatMap(entry => {
    if (entry.kind !== 'tool' || !entry.featured) return [];
    const preview = previewKinds[entry.slug];
    return preview ? [{ entry, preview }] : [];
  });

  if (featured.length === 0) return null;

  return <section className="tools-featured" aria-labelledby="tools-featured-title" data-tools-featured>
    <SectionHeading id="tools-featured-title" eyebrow="Featured" title="Start with a useful tool.">
      Two browser-first utilities to try before exploring the full directory.
    </SectionHeading>
    <div className="home-tools__grid tools-featured__grid">
      {featured.map(({ entry, preview }) => <article className="home-tool" key={entry.id} data-tool-slug={entry.slug}>
        <ToolPreview kind={preview} />
        <div className="home-tool__body">
          <p className="home-printable__meta">{entry.category} <span aria-hidden="true">·</span> Featured</p>
          <h3><Link to={getContentPath(entry)}>{entry.title}</Link></h3>
          <p className="home-printable__description">{entry.summary}</p>
          <Link className="home-printable__link" to={getContentPath(entry)}>Open tool <span className="sr-only">{entry.title}</span> <ArrowIcon /></Link>
        </div>
      </article>)}
    </div>
  </section>;
}
