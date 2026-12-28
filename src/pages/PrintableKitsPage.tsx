import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { PrintableKitsDirectory } from '../components/PrintableKits';
import { PageIntro } from '../components/Primitives';
import { getPrintableKits } from '../content/printableKits';

/** Subpage of /printables/: every curated kit with its sheets and companion guide. */
export function PrintableKitsPage() {
  const kits = getPrintableKits().filter(kit => kit.sheets.length > 0);
  return <div className="page-container destination-page printable-kits-page" data-printable-kits-page>
    <PageIntro
      sectionKind="printables"
      eyebrow="Printables / Kits"
      title="Printable kits."
      lead={`${kits.length} curated ${kits.length === 1 ? 'kit' : 'kits'} of published sheets, each with a companion guide. Choose US Letter or A4, then print or save a PDF from your browser.`}
      breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Printables', href: '/printables/' }, { label: 'Printable Kits' }]}
      status={false}
    />
    <PrintableKitsDirectory />
    <p className="printable-category-back printables-kits-back"><Link to="/printables/">← All printables</Link></p>
    <AdSlot slotId="printables-category-footer" />
  </div>;
}
