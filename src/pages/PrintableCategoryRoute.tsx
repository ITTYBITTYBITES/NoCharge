import { PrintableTopicBrowser } from '../components/PrintableTopicBrowser';
import { Link, useParams } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { ContentCard } from '../components/ContentCard';
import { PageIntro, SectionHeading } from '../components/Primitives';
import { getPrintableCategoryBySlug } from '../content/printableDiscovery';
import { foldAsciiCase } from '../lib/localePinning';
import { NotFoundPage } from './NotFoundPage';

export function PrintableCategoryRoute() {
  const { slug } = useParams();
  const category = getPrintableCategoryBySlug(slug);
  if (!category) return <NotFoundPage />;

  return (
    <div className="page-container destination-page printable-category-page" data-printable-category={category.slug}>
      <PageIntro
        eyebrow={`Printables / ${category.name}`}
        title={category.name}
        lead={`Browse ${category.entries.length} browser-ready ${category.entries.length === 1 ? 'sheet' : 'sheets'} in ${foldAsciiCase(category.name)}. Choose Letter or A4 on a sheet, then print or save a clean PDF from your browser.`}
        breadcrumb={[{ label: 'Printables', href: '/printables/' }, { label: category.name }]}
        status={false}
      />
      <PrintableTopicBrowser collectionName={category.name} />
      <section className="catalog-directory" aria-labelledby="printable-category-directory-title">
        <SectionHeading
          id="printable-category-directory-title"
          eyebrow="The published sheets"
          title={`Choose a ${foldAsciiCase(category.name)} page.`}
          aside={<span className="catalog-count">{category.entries.length} {category.entries.length === 1 ? 'sheet' : 'sheets'}</span>}
        >
          Each printable is static HTML and vector artwork. The sheet controls run locally; nothing needs an account or a server-side generator.
        </SectionHeading>
        <div className="catalog-grid">
          {category.entries.map((entry) => <ContentCard key={entry.id} entry={entry} />)}
        </div>
      </section>
      <p className="printable-category-back"><Link to="/printables/">← All printables</Link></p>
      <AdSlot slotId="printables-category-footer" />
    </div>
  );
}
