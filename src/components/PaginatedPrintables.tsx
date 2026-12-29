import { useDirectoryQuery } from '../hooks/useDirectoryQuery';
import { resolveFacet } from '../content/directoryFilters';
import { categoryLabel, categoryMatches, tagLabel, tagMatches, uniqueLabels } from '../content/discoveryTaxonomy';
import { DiscoveryTagOptions } from './DiscoveryTagOptions';
import { PrintableSheetCard } from './PrintableSheetCard';
import { filterPrintableEntries, suggestPrintableEntries } from '../content/printableSearch';
import { getPrintableKits, PRINTABLE_KITS_PATH } from '../content/printableKits';
import { getContentPath } from '../content/sections';
import { queryTermsFrom } from '../lib/fuzzySearch';
import { foldAsciiCase } from '../lib/localePinning';
import { Link } from 'react-router';
import { getPublishedPrintableTopics } from '../content/printableTopics';
import { getPrintableKitNamesForSlug } from '../content/printableKits';
import { useEffect, useId, useRef, useState } from 'react';
import { ContentCard } from './ContentCard';
import type { PublishedPrintableItem } from '../content/schemas';

export const PRINTABLE_PAGE_SIZE = 12;

/** Progressive enhancement: SSR/no-JS retains every crawlable sheet link.
 * After hydration, fragment-backed paging shortens the grid without generating
 * indexable query combinations, fetching data, or recording visitor activity.
 */
export function PaginatedPrintables({ entries, catalogId, searchOnly = false, concise = false }: { entries: readonly PublishedPrintableItem[]; catalogId: string; searchOnly?: boolean; concise?: boolean }) {
  const [enhanced, setEnhanced] = useState(false);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'sheets' | 'kits' | 'guides'>('all');
  const isHub = catalogId === 'all-printables';
  const { params, update } = useDirectoryQuery();
  const categories = isHub ? uniqueLabels(entries.map(entry => entry.category), categoryLabel) : [];
  const topicCount = isHub ? getPublishedPrintableTopics().length : 0;
  const tags = isHub ? uniqueLabels(entries.flatMap(entry => [...entry.tags]), tagLabel) : [];
  const category = isHub ? resolveFacet(params.get('category'), categories, 'category') : 'all';
  const tag = isHub ? resolveFacet(params.get('tag'), tags, 'tag') : 'all';
  const filtered = filterPrintableEntries(entries, query).filter(entry => categoryMatches(entry.category, category) && tagMatches(entry.tags, tag));
  // Guides scope = sheets carrying an answer guide; kits render their own panel.
  const scoped = scope === 'guides' ? filtered.filter(entry => entry.answerKeyAvailable) : filtered;
  const suggestions = Boolean(query.trim()) && scoped.length === 0 ? suggestPrintableEntries(entries, query) : [];
  const quickTags = isHub
    ? tags.filter(value => ['easy', 'kid-friendly', 'answer key'].some(quick => foldAsciiCase(value).trim() === quick || foldAsciiCase(value).includes(quick)))
    : [];
  const kits = isHub && scope === 'kits' ? getPrintableKits() : [];
  const matchingKits = kits.filter(kit => {
    const words = queryTermsFrom(foldAsciiCase(query.trim()).normalize('NFD').replace(/\p{Diacritic}/gu, ''));
    if (!words.length) return true;
    const text = foldAsciiCase([kit.title, kit.summary, ...kit.sheets.map(sheet => sheet.title)].join(' ')).normalize('NFD').replace(/\p{Diacritic}/gu, '');
    return words.every(word => text.includes(word));
  });
  const hasQuery = Boolean(query.trim());
  const gridId = useId();
  const container = useRef<HTMLDivElement>(null);
  const totalPages = Math.max(1, Math.ceil(scoped.length / PRINTABLE_PAGE_SIZE));
  const fragmentKey = `printables-${catalogId}-page`;
  useEffect(() => {
    const sync = () => {
      const value = new URLSearchParams(window.location.hash.slice(1)).get(fragmentKey);
      const parsed = value && /^[1-9]\d*$/u.test(value) ? Number(value) : 1;
      setPage(Math.min(totalPages, Math.max(1, parsed)));
    };
    sync(); setEnhanced(true);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync); };
  }, [fragmentKey, totalPages]);
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PRINTABLE_PAGE_SIZE;
  const visible = enhanced ? scoped.slice(start, start + PRINTABLE_PAGE_SIZE) : scoped;
  const showResults = !searchOnly || hasQuery || category !== 'all' || tag !== 'all' || scope !== 'all';
  const updateQuery = (value: string) => {
    setQuery(value); setPage(1);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    hash.delete(fragmentKey);
    const suffix = hash.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${suffix ? `#${suffix}` : ''}`);
  };
  const go = (next: number) => {
    setPage(next);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (next === 1) hash.delete(fragmentKey); else hash.set(fragmentKey, String(next));
    const suffix = hash.toString();
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${suffix ? `#${suffix}` : ''}`);
    container.current?.focus({ preventScroll: true });
    container.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  return <div id={isHub ? "printables-filter-results" : undefined} className="paginated-printables" data-printable-catalog={catalogId} ref={container} tabIndex={-1}>
    {isHub && <div className="catalog-filters">
      <label><span>Category</span><select aria-label="Filter printables by category" value={category} onChange={event => { setPage(1); update({ category: event.target.value === 'all' ? null : event.target.value }); }}><option value="all">All categories</option>{categories.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label><span>Tag</span><select aria-label="Filter printables by tag" value={tag} onChange={event => { setPage(1); update({ tag: event.target.value === 'all' ? null : event.target.value }); }}><option value="all">All tags</option><DiscoveryTagOptions tags={tags} /></select></label>
    </div>}
    <div className="printable-search-controls">
      <label htmlFor={`${gridId}-search`}>{searchOnly ? 'Search all printables' : 'Search these printables'}</label>
      <div className="printable-search-row">
        <input id={`${gridId}-search`} className="form-control" type="search" value={query} disabled={!enhanced} onChange={event => updateQuery(event.target.value)} placeholder="Try sudoku, fractions or reading…" autoComplete="off" maxLength={120} aria-controls={showResults ? gridId : undefined} aria-describedby={`${gridId}-help`} />
        {hasQuery && <button type="button" className="button button--secondary" onClick={() => updateQuery('')}>Clear search</button>}
      </div>
      <p id={`${gridId}-help`}>{searchOnly ? 'Search printable titles, descriptions and tags only—not games or tools.' : 'Search within this printable collection.'} Search runs on this device; no new search-tracking events are sent.</p>
      <noscript>{isHub ? `Search needs JavaScript. This page lists the ${categories.length} collections and ${topicCount} topics; each topic page lists its sheets.` : 'Search needs JavaScript. Browse the collection links and sheets below instead.'}</noscript>
    </div>
    {isHub && (
      <div className="printable-filter-bar" aria-label="Printable scope and quick filters">
        <div className="printable-scope-toggle" role="group" aria-label="Search scope">
          {([['all', 'All'], ['sheets', 'Sheets'], ['kits', 'Kits'], ['guides', 'Guides']] as const).map(([value, label]) => (
            <button key={value} type="button" className={`category-chip${scope === value ? ' is-selected' : ''}`} aria-pressed={scope === value} onClick={() => { setPage(1); setScope(value); }}>{label}</button>
          ))}
        </div>
        <div className="filter-pills printable-filter-bar__chips" role="group" aria-label="Collections">
          <button type="button" className={`category-chip${category === 'all' ? ' is-selected' : ''}`} aria-pressed={category === 'all'} onClick={() => { setPage(1); update({ category: null }); }}>All collections</button>
          {categories.map(value => (
            <button key={value} type="button" className={`category-chip${category === value ? ' is-selected' : ''}`} aria-pressed={category === value} onClick={() => { setPage(1); update({ category: category === value ? null : value }); }}>{value}</button>
          ))}
        </div>
        {quickTags.length > 0 && (
          <div className="filter-pills printable-filter-bar__chips" role="group" aria-label="Quick tags">
            {quickTags.map(value => (
              <button key={value} type="button" className={`category-chip${tag === value ? ' is-selected' : ''}`} aria-pressed={tag === value} onClick={() => { setPage(1); update({ tag: tag === value ? null : value }); }}>{tagLabel(value)}</button>
            ))}
          </div>
        )}
      </div>
    )}
    {showResults && (scope === 'kits' ? (
      <div className="printable-kit-scope" aria-label="Matching printable kits">
        <p>{matchingKits.length ? `${matchingKits.length} matching kit${matchingKits.length === 1 ? '' : 's'}.` : 'No matching kits.'} Browse all kits in the <Link to={PRINTABLE_KITS_PATH}>printable kits directory</Link>.</p>
        {matchingKits.length === 0 && <p>Try fewer words or clear your search.</p>}
        {matchingKits.length > 0 && (
          <ul>{matchingKits.map(kit => (
            <li key={kit.id}><Link to={PRINTABLE_KITS_PATH}><strong>{kit.title}</strong></Link> — {kit.summary} ({kit.sheets.length} sheets{kit.guide ? <>; companion guide <Link to={getContentPath(kit.guide)}>{kit.guide.title}</Link></> : null})</li>
          ))}</ul>
        )}
      </div>
    ) : <>
    <p className="printable-results-count" role="status">{enhanced ? `Showing ${scoped.length ? start + 1 : 0}–${Math.min(start + PRINTABLE_PAGE_SIZE, scoped.length)} of ${scoped.length} sheets${hasQuery ? ' matching your search' : ''}` : `${scoped.length} sheets`}</p>
    {scoped.length === 0 && (
      <>
        <p>No matching sheets. Try fewer words or clear your search.</p>
        {suggestions.length > 0 && (
          <p className="printable-suggestions" role="status">Did you mean…? {suggestions.map((suggestion, index) => (
            <span key={suggestion.id}><Link to={getContentPath(suggestion)}>{suggestion.title}</Link>{index < suggestions.length - 1 ? ', ' : ''}</span>
          ))}</p>
        )}
      </>
    )}
    <div id={gridId} className="catalog-grid">{visible.map(entry => concise ? <PrintableSheetCard key={entry.id} entry={entry} showPreview /> : <ContentCard key={entry.id} entry={entry} kitNames={entry.section === 'printables' ? getPrintableKitNamesForSlug(entry.slug) : []} />)}</div>
    {enhanced && totalPages > 1 && <nav className="printable-pagination" aria-label="Printable result pages" aria-controls={gridId}>
      <button type="button" className="button button--secondary" disabled={currentPage === 1} onClick={() => go(currentPage - 1)}>← Previous</button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
        Math.abs(number - currentPage) <= 1 || number === 1 || number === totalPages
          ? <button type="button" className="button button--secondary" key={number} aria-label={`Page ${number}`} aria-current={number === currentPage ? 'page' : undefined} onClick={() => go(number)}>{number}</button>
          : number === currentPage - 2 || number === currentPage + 2 ? <span key={number} aria-hidden="true">…</span> : null
      ))}
      <button type="button" className="button button--secondary" disabled={currentPage === totalPages} onClick={() => go(currentPage + 1)}>Next →</button>
      <span>Page {currentPage} of {totalPages}</span>
    </nav>}
    </>)}
  </div>;
}
