import { useEffect, useId, useRef, useState } from 'react';
import { ContentCard } from './ContentCard';
import type { PublishedPrintableItem } from '../content/schemas';

export const PRINTABLE_PAGE_SIZE = 12;

/** Progressive enhancement: SSR/no-JS retains every crawlable sheet link.
 * After hydration, fragment-backed paging shortens the grid without generating
 * indexable query combinations, fetching data, or recording visitor activity.
 */
export function PaginatedPrintables({ entries, catalogId }: { entries: readonly PublishedPrintableItem[]; catalogId: string }) {
  const [enhanced, setEnhanced] = useState(false);
  const [page, setPage] = useState(1);
  const gridId = useId();
  const container = useRef<HTMLDivElement>(null);
  const totalPages = Math.max(1, Math.ceil(entries.length / PRINTABLE_PAGE_SIZE));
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
  const visible = enhanced ? entries.slice(start, start + PRINTABLE_PAGE_SIZE) : entries;
  const go = (next: number) => {
    setPage(next);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (next === 1) hash.delete(fragmentKey); else hash.set(fragmentKey, String(next));
    const suffix = hash.toString();
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${suffix ? `#${suffix}` : ''}`);
    container.current?.focus({ preventScroll: true });
    container.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  return <div className="paginated-printables" data-printable-catalog={catalogId} ref={container} tabIndex={-1}>
    <p className="printable-results-count" role="status">{enhanced ? `Showing ${entries.length ? start + 1 : 0}–${Math.min(start + PRINTABLE_PAGE_SIZE, entries.length)} of ${entries.length} sheets` : `${entries.length} sheets`}</p>
    <div id={gridId} className="catalog-grid">{visible.map(entry => <ContentCard key={entry.id} entry={entry} />)}</div>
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
  </div>;
}
