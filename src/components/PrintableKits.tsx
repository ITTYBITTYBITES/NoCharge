import { useState } from 'react';
import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import { getPrintableKits, PRINTABLE_KITS_PATH, type PrintableKit } from '../content/printableKits';
import { getContentPath } from '../content/sections';

/** Live kit count: only kits whose sheets resolve count toward the number shown. */
function liveKitCount(): number {
  return getPrintableKits().filter(kit => kit.sheets.length > 0).length;
}

/** Hub callout: a compact link card to the kits subpage. The full kit cards live at /printables/kits/. */
export function PrintableKitsCallout() {
  const count = liveKitCount();
  if (!count) return null;
  return <section className="section-spacing printable-kits-callout" id="printable-kits" aria-labelledby="printable-kits-title" data-printable-kits-callout>
    <SectionHeading id="printable-kits-title" eyebrow="Plan a session" title="Printable kits.">
      Sheets chosen to work together, each with a companion guide.
    </SectionHeading>
    <p className="printable-kits-callout__link">
      <Link className="text-link" to={PRINTABLE_KITS_PATH} data-printable-kits-link>Browse {count} printable {count === 1 ? 'kit' : 'kits'} <span aria-hidden="true">→</span></Link>
    </p>
  </section>;
}

/** Directory categories: a kit can belong to more than one (first = its chip label). */
type KitCategoryId = 'game-night' | 'word-logic' | 'seasonal' | 'solo-classroom';
type KitFilterId = 'all' | KitCategoryId;

const KIT_FILTERS: readonly { readonly id: KitFilterId; readonly label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'game-night', label: 'Game Night' },
  { id: 'word-logic', label: 'Word & Logic' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'solo-classroom', label: 'Solo / Classroom' },
];

const KIT_CATEGORY_LABELS: Readonly<Record<KitCategoryId, string>> = {
  'game-night': 'Game Night',
  'word-logic': 'Word & Logic',
  seasonal: 'Seasonal',
  'solo-classroom': 'Solo / Classroom',
};

const KIT_MEMBERSHIP: Readonly<Record<string, readonly KitCategoryId[]>> = {
  'game-night': ['game-night'],
  winter: ['seasonal'],
  'nonogram-starter': ['word-logic', 'solo-classroom'],
  'word-search-kit': ['word-logic', 'solo-classroom'],
  'dots-and-boxes': ['game-night'],
  'tic-tac-toe-alignment': ['game-night'],
  'sketchbook-warm-up': ['solo-classroom'],
  'fleet-night': ['game-night'],
  'sudoku-and-binary': ['word-logic', 'solo-classroom'],
  'kakuro-and-futoshiki': ['word-logic'],
  'bridges-and-loops': ['word-logic'],
  'number-path': ['word-logic'],
  'tournament-night': ['game-night'],
  'cooperative-dice-night': ['game-night'],
  'word-ladder-night': ['word-logic', 'solo-classroom'],
  'cryptogram-night': ['word-logic'],
  'crossword-night': ['word-logic', 'game-night'],
  'word-workshop-night': ['word-logic', 'solo-classroom'],
};

/** Sheets shown before the "show all" disclosure on long kits. */
const COLLAPSED_SHEET_LIMIT = 6;

function sheetRow(sheet: PrintableKit['sheets'][number]) {
  return <li key={sheet.id}><Link to={getContentPath(sheet)}>{sheet.title}</Link></li>;
}

/** Full kit directory for /printables/kits/: every curated kit, its sheets and its companion guide. Crawlable without JS (the default filter/server render shows every kit). */
export function PrintableKitsDirectory() {
  const kits = getPrintableKits().filter(kit => kit.sheets.length > 0);
  const [activeFilter, setActiveFilter] = useState<KitFilterId>('all');
  if (!kits.length) return null;
  const countFor = (filter: KitFilterId) => filter === 'all'
    ? kits.length
    : kits.filter(kit => (KIT_MEMBERSHIP[kit.id] ?? []).includes(filter)).length;
  const visibleCount = countFor(activeFilter);
  return <section className="section-spacing printable-kits" aria-labelledby="printable-kits-directory-title">
    <SectionHeading id="printable-kits-directory-title" eyebrow="Plan a session" title="Printable kits."
      aside={<span className="catalog-count">{kits.length} {kits.length === 1 ? 'kit' : 'kits'}</span>}>
      Sheets chosen to work together, each with a companion guide. A Kit label on a sheet shows which kit it belongs to.
    </SectionHeading>
    <div className="printable-kit-filter" role="group" aria-label="Filter kits by category">
      {KIT_FILTERS.map(filter => (
        <button
          key={filter.id}
          type="button"
          className="printable-kit-filter__pill"
          aria-pressed={activeFilter === filter.id}
          onClick={() => setActiveFilter(filter.id)}
        >
          {filter.label} <span className="printable-kit-filter__count">{countFor(filter.id)}</span>
        </button>
      ))}
    </div>
    <p className="printable-kit-filter-note" aria-live="polite">
      Showing {visibleCount} of {kits.length} {kits.length === 1 ? 'kit' : 'kits'}
    </p>
    <div className="printable-kit-grid">
      {kits.map(kit => {
        const sheetCount = kit.sheets.length;
        const categories = KIT_MEMBERSHIP[kit.id] ?? [];
        const primaryCategory = categories.length ? KIT_CATEGORY_LABELS[categories[0]] : null;
        const visible = activeFilter === 'all' || categories.includes(activeFilter);
        const collapsible = sheetCount > 8;
        const shownSheets = collapsible ? kit.sheets.slice(0, COLLAPSED_SHEET_LIMIT) : kit.sheets;
        const extraSheets = collapsible ? kit.sheets.slice(COLLAPSED_SHEET_LIMIT) : [];
        return <article key={kit.id} id={`kit-${kit.id}`} className="printable-kit" aria-labelledby={`printable-kit-${kit.id}`} data-printable-kit={kit.id} hidden={!visible}>
          <p className="printable-kit-badge">Kit</p>
          <h3 id={`printable-kit-${kit.id}`}>{kit.title}</h3>
          <p>{kit.summary}</p>
          <p className="printable-kit-chips">
            <span className="printable-kit-chip">{sheetCount} {sheetCount === 1 ? 'sheet' : 'sheets'}</span>
            {primaryCategory && <span className="printable-kit-chip">{primaryCategory}</span>}
          </p>
          <ul className="printable-kit-sheets">{shownSheets.map(sheetRow)}</ul>
          {extraSheets.length > 0 && (
            <details className="printable-kit-more">
              <summary>Show all {sheetCount} sheets</summary>
              <ul className="printable-kit-sheets printable-kit-sheets--more">{extraSheets.map(sheetRow)}</ul>
            </details>
          )}
          <div className="printable-kit__links printable-kit__footer">
            {kit.guide && <Link className="printable-kit__guide" to={getContentPath(kit.guide)}>Companion guide: {kit.guide.title} <span aria-hidden="true">→</span></Link>}
            {kit.collectionPath && <Link to={kit.collectionPath}>Open the full {kit.title} collection</Link>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
