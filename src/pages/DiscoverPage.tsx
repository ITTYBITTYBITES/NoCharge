import { categoryMatches, tagMatches } from '../content/discoveryTaxonomy';
import { DiscoveryTagOptions } from '../components/DiscoveryTagOptions';
import { useMemo } from 'react';
import { useDirectoryQuery } from '../hooks/useDirectoryQuery';
import { resolveFacet } from '../content/directoryFilters';
import { Link } from 'react-router';
import { AdSlot } from '../components/AdSlot';
import { ContentCard } from '../components/ContentCard';
import { DestinationGlyph } from '../components/Icons';
import { EmptyState, PageIntro, SectionHeading } from '../components/Primitives';
import type { ContentSection } from '../content/schemas';
import { CONTENT_SECTIONS } from '../content/sections';
import { getPublishedManifestEntries, getManifestFacets } from '../content/manifest';
import { articleCatalogEntries } from '../content/articleContent';
import { compareForDisplay, compareUpdatedAt } from '../lib/localePinning';
import { useT } from '../i18n/useT';

export function DiscoverPage() {
  const entries = getPublishedManifestEntries();
  const sectionFacets = getManifestFacets();
  const { params, update } = useDirectoryQuery();
  const section = sectionFacets.sections.some(item => item.id === params.get('section')) ? params.get('section')! : 'all';
  const sectionEntries = entries.filter(entry => section === 'all' || entry.section === section);
  const facets = getManifestFacets(section === 'all' ? undefined : section as ContentSection);
  const category = resolveFacet(params.get('category'), facets.categories, 'category');
  const tag = resolveFacet(params.get('tag'), facets.tags, 'tag');
  const featuredOnly = params.get('featured') === '1';
  const { t, tn } = useT();
  // Rail cards use editorial-pick-card, not catalog-card: directory tests
  // count .catalog-card page-wide on /discover/ and must measure the directory only.
  const featuredArticles = articleCatalogEntries.filter((article) => article.featured);

  const visibleEntries = useMemo(() => entries
    .filter((entry) => section === 'all' || entry.section === section)
    .filter((entry) => categoryMatches(entry.category, category))
    .filter((entry) => tagMatches(entry.tags, tag))
    .filter((entry) => !featuredOnly || entry.featured)
    .sort((left, right) => Number(right.featured) - Number(left.featured)
      || compareUpdatedAt(right.updatedAt, left.updatedAt)
      || compareForDisplay(left.title, right.title)),
  [entries, section, category, tag, featuredOnly]);

  const clearFilters = () => update({ section: null, category: null, tag: null, featured: null });

  return (
    <div className="page-container destination-page discover-page">
      <PageIntro
        sectionKind="discover"
        eyebrow="06 / Find something"
        title="Good things, ready to explore."
        lead="Browse lightweight Arcade browser games, richer App Experiences, practical tools, and guides. Arcade and App Experiences are separate sections; choose either to see only its entries and filters."
        breadcrumb={[{ label: 'Discover' }]}
        status={false}
      />
      {featuredArticles.length > 0 && (
        <section className="section-spacing" aria-labelledby="discover-editorial-picks-title">
          <SectionHeading id="discover-editorial-picks-title" eyebrow="From the Articles" title="Editorial picks." aside={<Link to="/articles/">All articles</Link>}>
            Longer reads about how the games work and why they are built the way they are.
          </SectionHeading>
          <div className="catalog-grid">
            {featuredArticles.map((article) => (
              <article key={article.slug} className="editorial-pick-card" data-article-slug={article.slug}>
                {article.image && (
                  <Link to={article.path} aria-hidden="true" tabIndex={-1}>
                    <img src={article.image} alt="" loading="lazy" style={{ width: '100%', height: 'auto', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} />
                  </Link>
                )}
                <div className="catalog-card__meta">
                  <span>Article</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.category}</span>
                  <span className="catalog-card__featured">Featured</span>
                </div>
                <h3><Link className="catalog-card__title-link" to={article.path}>{article.title}</Link></h3>
                <p>{article.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="discover-directory" aria-labelledby="discover-library-title">
        <SectionHeading id="discover-library-title" eyebrow="The published library" title="Find a useful next click." aside={<span className="catalog-count">{tn('catalog.count.entries', sectionEntries.length)}</span>}>
          Every card links to its public detail page. Draft and archived records are not included in these results or filters.
        </SectionHeading>
        <noscript>Filtering requires JavaScript; all published links remain available below.</noscript>
        <div className="catalog-filters catalog-filters--discover" aria-label={t('filters.discoverGroup')}>
          <label>
            <span>{t('filters.section')}</span>
            <select aria-label={t('filters.bySection')} value={section} onChange={(event) => update({ section: event.target.value === 'all' ? null : event.target.value, category: null, tag: null })}>
              <option value="all">{t('filters.allSections')}</option>
              {sectionFacets.sections.map((item) => <option key={item.id} value={item.id}>{item.label} ({item.count})</option>)}
            </select>
          </label>
          <label>
            <span>{t('filters.category')}</span>
            <select aria-label={t('filters.discoverCategory')} value={category} onChange={(event) => update({ category: event.target.value === 'all' ? null : event.target.value })}>
              <option value="all">{t('filters.allCategories')}</option>
              {facets.categories.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span>{t('filters.tag')}</span>
            <select aria-label={t('filters.discoverTag')} value={tag} onChange={(event) => update({ tag: event.target.value === 'all' ? null : event.target.value })}>
              <option value="all">{t('filters.allTags')}</option>
              <DiscoveryTagOptions tags={facets.tags} />
            </select>
          </label>
          <label className="catalog-checkbox">
            <input type="checkbox" checked={featuredOnly} onChange={(event) => update({ featured: event.target.checked ? '1' : null })} />
            <span>{t('filters.featuredOnly')}</span>
          </label>
        </div>
        <p className="catalog-results-count" aria-live="polite">{tn('catalog.results.showingPublished', sectionEntries.length, { visible: visibleEntries.length, total: sectionEntries.length })}</p>
        {visibleEntries.length > 0 ? (
          <div className="catalog-grid">
            {visibleEntries.map((entry) => <ContentCard key={entry.id} entry={entry} />)}
          </div>
        ) : (
          <div className="catalog-empty-state">
            <EmptyState kind="discover" eyebrow="No matching entries" title="Nothing published matches those filters.">
              Clear the filters to browse the complete public library.
            </EmptyState>
            <button className="button button--secondary" type="button" onClick={clearFilters}>{t('filters.clear')}</button>
          </div>
        )}
      </section>

      <section className="section-spacing" aria-labelledby="discover-section-links-title">
        <SectionHeading id="discover-section-links-title" eyebrow="Browse by destination" title="Choose a section." />
        <div className="explore-links">
          {CONTENT_SECTIONS.map((item, index) => (
            <Link key={item.id} className="explore-link" to={item.path}>
              <span className="explore-link__glyph"><DestinationGlyph kind={item.icon} /></span>
              <span className="explore-link__body"><strong>{item.title}</strong><small>{item.description}</small></span>
              <span className="explore-link__num">{String(index + 1).padStart(2, '0')}</span>
            </Link>
          ))}
        </div>
      </section>
      <AdSlot slotId="discover-footer" />
    </div>
  );
}
