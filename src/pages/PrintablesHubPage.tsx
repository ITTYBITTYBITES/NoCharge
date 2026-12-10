import { PaginatedPrintables } from '../components/PaginatedPrintables';
import { PrintableTopicBrowser } from '../components/PrintableTopicBrowser';
import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { ContentCard } from '../components/ContentCard';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { getPrintableCategories } from '../content/printableDiscovery';

export function PrintablesHubPage() {
  const categories = getPrintableCategories();
  const total = categories.reduce((count, category) => count + category.entries.length, 0);

  return (
    <div className="page-container destination-page printables-hub" data-printables-hub>
      <PageIntro
        eyebrow="05 / Make it tangible"
        title="Printables for a quieter kind of focus."
        lead="Find number and word puzzles, pixel-grid coloring, mazes and level-design grids, two-player games, scorecards, practice pages, and simple logs. Every sheet is composed in your browser with crisp HTML and vector artwork for US Letter or A4 paper."
        breadcrumb={[{ label: 'Printables' }]}
        status={false}
      />

      <PaginatedPrintables entries={categories.flatMap(category => category.entries)} catalogId="all-printables" searchOnly />

      <section className="printables-how-it-works section-spacing" aria-labelledby="printables-how-title">
        <SectionHeading id="printables-how-title" eyebrow="No account. No upload." title="Choose, adjust, print.">
          Pick a category or open a sheet, select Letter or A4, and use your browser’s Print or Save as PDF dialog. Your paper-size, puzzle progress, and answer-key choices stay in this page; printable inputs are not sent to a NoCharge processing service.
        </SectionHeading>
        <ol className="printables-steps">
          <li><strong>Choose a sheet.</strong><span>Each page includes clear directions, room to write or draw, and an optional answer key where useful.</span></li>
          <li><strong>Set the paper size.</strong><span>Choose US Letter or A4 before opening the browser print preview.</span></li>
          <li><strong>Print only what you need.</strong><span>Navigation, page controls, and advertising placements are removed from print output.</span></li>
        </ol>
      </section>

      <section className="printable-category-directory section-spacing" aria-labelledby="printable-categories-title">
        <SectionHeading id="printable-categories-title" eyebrow="Browse by purpose" title="A page for every kind of pause." aside={<span className="catalog-count">{categories.length} categories · {total} sheets</span>}>
          Choose a category to see its complete set of browser-ready printable sheets.
        </SectionHeading>
        <nav className="printable-category-grid" aria-label="Printable categories">
          {categories.map((category, index) => (
            <Link className="printable-category-card" key={category.slug} to={category.path}>
              <span className="printable-category-card__number">{String(index + 1).padStart(2, '0')}</span>
              <span className="printable-category-card__copy">
                <strong>{category.name}</strong>
                <small>{category.entries.length} {category.entries.length === 1 ? 'sheet' : 'sheets'}</small>
              </span>
              <span aria-hidden="true" className="printable-category-card__arrow">↗</span>
            </Link>
          ))}
        </nav>
      </section>

      <PrintableTopicBrowser />

      {categories.map((category) => (
        <section className="printable-category-preview section-spacing" key={category.slug} aria-labelledby={`printable-preview-${category.slug}`}>
          <SectionHeading
            id={`printable-preview-${category.slug}`}
            eyebrow="A few good pages"
            title={category.name}
            aside={<Link className="text-link" to={category.path}>Browse this category <span aria-hidden="true">→</span></Link>}
          >
            Open a sheet for clear directions, an uncluttered paper layout, and a print-size choice.
          </SectionHeading>
          <div className="catalog-grid">
            {category.entries.slice(0, 3).map((entry) => <ContentCard key={entry.id} entry={entry} />)}
          </div>
        </section>
      ))}

      <section className="printables-guide-links section-spacing" aria-labelledby="printables-guides-title">
        <SectionHeading id="printables-guides-title" eyebrow="A little help first" title="Good printing starts with a preview.">
          Read the short guides for paper-size choices, print preview checks, and a flexible way to work through a screen-free puzzle.
        </SectionHeading>
        <ul>
          <li><Link to="/guides/printing-browser-sheets-on-letter-and-a4/">Print browser worksheets on US Letter or A4</Link></li>
          <li><Link to="/guides/paper-puzzles-without-a-screen/">A calm way to solve paper puzzles without a screen</Link></li>
        </ul>
      </section>

      <AdSlot slotId="printables-hub-footer" />
    </div>
  );
}
