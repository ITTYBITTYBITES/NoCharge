import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import { getPublishedPrintableTopics, getPrintableTopicPath } from '../content/printableTopics';
import { getPrintableCategories } from '../content/printableDiscovery';

/** One crawlable topic index. Native links work before hydration and without JS. */
export function PrintableTopicBrowser({ collectionName }: { collectionName?: string }) {
  const topics = getPublishedPrintableTopics();
  const categories = getPrintableCategories().filter(category => !collectionName || category.name === collectionName);
  return <section className="section-spacing printable-topic-index" aria-labelledby="printable-topics-title">
    <SectionHeading id="printable-topics-title" eyebrow="Browse by subject or purpose" title="Find your next page.">
      Open a topic for its sheets, or browse a whole collection. No expanding lists to work through.
    </SectionHeading>
    <nav aria-label="Printable topics" className="printable-topic-groups">
      {categories.map(category => <section key={category.slug} aria-labelledby={`topics-${category.slug}`}>
        <h3 id={`topics-${category.slug}`}><Link to={category.path}>{category.name}</Link></h3>
        <p className="label-note">{category.entries.length} sheets in this collection</p>
        <ul>{topics.filter(topic => topic.collection === category.slug).map(topic => <li key={topic.id}>
          <Link to={getPrintableTopicPath(topic.slug)}><span>{topic.name}</span><small>{topic.entries.length} {topic.entries.length === 1 ? 'sheet' : 'sheets'}</small></Link>
        </li>)}</ul>
      </section>)}
    </nav>
  </section>;
}
