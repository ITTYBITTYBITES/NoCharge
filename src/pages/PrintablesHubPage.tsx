import { Link } from 'react-router';
import { PaginatedPrintables } from '../components/PaginatedPrintables';
import { PrintableTopicBrowser } from '../components/PrintableTopicBrowser';
import { PrintableSheetCard } from '../components/PrintableSheetCard';
import { AdSlot } from '../components/AdSlot';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { getPrintableCategories } from '../content/printableDiscovery';
import { HolidayPrintablesCard } from '../components/HolidayHighlights';

export function PrintablesHubPage() {
  const categories = getPrintableCategories();
  const featured = categories.map(category => category.entries.find(entry => entry.slug === 'pixel-sail-color-by-number') ?? category.entries.find(entry => entry.featured) ?? category.entries[0]);
  return <div className="page-container destination-page printables-hub" data-printables-hub>
    <PageIntro sectionKind="printables" eyebrow="05 / Make it tangible" title="Printables for a quieter kind of focus."
      lead="Free print-ready puzzles, creative pages, practice sheets and logs. Choose US Letter or A4, then print or save as PDF in your browser. No account or upload."
      breadcrumb={[{ label: 'Printables' }]} status={false} />
    <AdSlot slotId="printables-hub-top" />
    <section className="printables-featured" aria-labelledby="printables-featured-title">
      <SectionHeading id="printables-featured-title" eyebrow="Ready when you are" title="A Few Good Pages">
        Six starting points, one from each collection. Open any sheet in one tap.
      </SectionHeading>
      <div className="printable-featured-strip" role="region" aria-label="Featured printable sheets" tabIndex={0}>
        {featured.map(entry => <PrintableSheetCard key={entry.id} entry={entry} showPreview />)}
      </div>
      <p className="label-note">On a small screen, swipe or tab through the featured pages.</p>
    </section>
    <HolidayPrintablesCard />
    <section className="section-spacing" aria-label="Search printable sheets">
      <PaginatedPrintables entries={categories.flatMap(category => category.entries)} catalogId="all-printables" searchOnly concise />
    </section>
    <PrintableTopicBrowser />
    <section className="printables-guide-links section-spacing" aria-labelledby="printables-guides-title">
      <SectionHeading id="printables-guides-title" eyebrow="Paper, not a process" title="Choose, adjust, print.">
        Letter and A4 controls, optional answer guides and browser Print or Save as PDF live on each sheet. Inputs stay on this page; there is no NoCharge processing upload. Navigation and advertising are left out of print output.
      </SectionHeading>
      <ul>
        <li><Link to="/guides/printing-browser-sheets-on-letter-and-a4/">Print browser worksheets on US Letter or A4</Link></li>
        <li><Link to="/guides/paper-puzzles-without-a-screen/">A calm way to solve paper puzzles without a screen</Link></li>
      </ul>
    </section>
    <AdSlot slotId="printables-hub-footer" />
  </div>;
}
