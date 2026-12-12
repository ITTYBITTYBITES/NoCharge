import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import { PaginatedPrintables } from './PaginatedPrintables';
import { SectionHeading } from './Primitives';
import { getPublishedPrintableTopics, getPrintableTopicPath, getAvailablePrintableTopics } from '../content/printableTopics';

/** In-page controls avoid creating an indexable combination of empty filter URLs. */
export function PrintableTopicBrowser({ collectionName }: { collectionName?: string }) {
  const topics = getAvailablePrintableTopics(collectionName);
  const hubs = getPublishedPrintableTopics().filter(hub => topics.some(topic => topic.id === hub.id));
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [selected, setSelected] = useState('');
  const selectedTopic = topics.find(topic => topic.id === selected);
  if (!topics.length) return null;
  return (
    <section className="section-spacing printable-topic-browser" aria-labelledby="printable-topics-title">
      <SectionHeading id="printable-topics-title" eyebrow="Find a specific activity" title="Browse available topics.">
        Choose a topic to see its published sheets. More topics will appear as new activities are ready.
      </SectionHeading>
      {hubs.length > 0 && <nav aria-label="Teacher printable categories">{[
        { name: 'Math', ids: ['E01', 'E02', 'E03', 'E04', 'E05'] },
        { name: 'Reading & Language', ids: ['E06', 'E07', 'E08'] },
        { name: 'Science & Classroom', ids: ['E09', 'E10'] },
      ].map(group => {
        const members = hubs.filter(hub => group.ids.includes(hub.id));
        return members.length ? <section key={group.name} aria-label={`${group.name} printables`}><h3>{group.name}</h3><ul>{members.map(hub => <li key={hub.id}><Link to={getPrintableTopicPath(hub.slug)}>{hub.name} · {hub.entries.length} activities</Link></li>)}</ul></section> : null;
      })}</nav>}
      <div className="printable-topic-browser__controls" role="group" aria-label="Available printable topics">
        <button className="button button--secondary" type="button" disabled={!ready} aria-pressed={!selectedTopic} onClick={() => setSelected('')}>All topics</button>
        {topics.map(topic => (
          <button className="button button--secondary" type="button" disabled={!ready} key={topic.id} aria-pressed={selectedTopic?.id === topic.id} onClick={() => setSelected(topic.id)}>
            {topic.name} ({topic.entries.length})
          </button>
        ))}
      </div>
      <p aria-live="polite">{selectedTopic ? `${selectedTopic.name}: ${selectedTopic.entries.length} published sheets.` : `${topics.length} available topics. Choose one to view its sheets.`}</p>
      {selectedTopic ? (
        <PaginatedPrintables key={selectedTopic.id} entries={selectedTopic.entries} catalogId={`filter-${selectedTopic.slug}`} />
      ) : (
        <ul className="printable-topic-browser__directory">
          {topics.map(topic => (
            <li key={topic.id}>
              <details>
                <summary>{topic.name} · {topic.entries.length} {topic.entries.length === 1 ? 'sheet' : 'sheets'}</summary>
                <ul>{topic.entries.map(entry => <li key={entry.id}><Link to={`/printables/${entry.slug}/`}>{entry.title}</Link></li>)}</ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
