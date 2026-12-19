import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { PaginatedPrintables } from '../components/PaginatedPrintables';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { getHolidayCollectionEntries } from '../content/holidayCollection';

/**
 * A curated December collection over the published printable library. It is a
 * real, indexable page all year: the sheets are the same records the rest of the
 * site already ships, so nothing here needs new artwork, a generator, or a
 * seasonal redirect.
 */
export function PrintableHolidayPage() {
  const entries = getHolidayCollectionEntries();
  return (
    <div className="page-container destination-page printable-holiday-page" data-printable-collection="holiday">
      <PageIntro
        eyebrow="Printables / Seasonal collection"
        title="Winter & holiday sheets."
        lead={`${entries.length} published sheets for a slow December table: mazes, sudokus, writing prompts, journals and one scorecard. Choose US Letter or A4, then print or save a clean PDF from your browser.`}
        breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: 'Winter & holiday sheets' }]}
        sectionKind="printables"
        status={false}
      />
      <section className="catalog-directory" aria-labelledby="printable-holiday-directory-title">
        <SectionHeading
          id="printable-holiday-directory-title"
          eyebrow={'Picked for December'}
          title="Open a sheet, or print a few."
          aside={<span className="catalog-count">{entries.length} {entries.length === 1 ? 'sheet' : 'sheets'}</span>}
        >
          Every entry below is an existing published sheet, collected rather than rewritten. Answer guides appear only where a sheet has checkable responses; drawing, writing and planning pages are open-ended.
        </SectionHeading>
        <PaginatedPrintables entries={entries} catalogId="holiday-collection" concise />
      </section>
      <p className="printable-category-back">Guides: <Link to="/guides/printing-browser-sheets-on-letter-and-a4/">Print browser sheets on Letter or A4</Link> · <Link to="/guides/paper-puzzles-without-a-screen/">Solve paper puzzles without a screen</Link> · <Link to="/guides/mazes-for-a-quiet-evening/">Mazes for a quiet evening</Link> · <Link to="/guides/mini-4x4-sudoku-with-kids-and-classrooms/">4×4 mini Sudoku with kids or a classroom</Link> · <Link to="/guides/winter-holiday-printable-activities/">Plan a winter and holiday printable table</Link></p>
      <p className="printable-category-back"><Link to="/printables/">← All printables</Link></p>
      <AdSlot slotId="printables-category-footer" />
    </div>
  );
}
