import { getSectionEntries } from '../content/catalogCache';
import { tagMatches } from '../content/discoveryTaxonomy';
import { experienceAvailability } from '../content/experienceAvailability';
import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import {
  EXPERIENCE_PRODUCT_CATEGORIES,
  getExperienceProductUrl,
  getPublishedExperienceProducts,
  type ExperienceProductCategory,
} from '../content/experienceProducts';
import { getExperienceTheme } from '../content/experienceThemes';

export type StudioCategoryFilter = 'all' | 'games' | 'productivity';

const filterToCategory: Record<Exclude<StudioCategoryFilter, 'all'>, ExperienceProductCategory> = {
  games: 'Games & Interactive Releases',
  productivity: 'Practical Utilities',
};

export function ExperienceProductDirectory({
  activeFilter = 'all', availability = 'all', tag = 'all',
}: {
  activeFilter?: StudioCategoryFilter; availability?: string; tag?: string;
}) {
  const entries = getSectionEntries('experiences');
  const eligible = (slug: string) => entries.some(entry => entry.kind === 'experience' && entry.slug === slug && (availability === 'all' || experienceAvailability(entry) === availability) && tagMatches(entry.tags, tag));
  const products = getPublishedExperienceProducts().filter(product => eligible(product.slug));
  const brcTheme = getExperienceTheme('barn-road-chronicles');
  const visibleCategories = activeFilter === 'all'
    ? EXPERIENCE_PRODUCT_CATEGORIES
    : EXPERIENCE_PRODUCT_CATEGORIES.filter((category) => category === filterToCategory[activeFilter]);

  return (
    <div className="ittybitty-products" data-experience-product-directory="ittybittybites">
      {(activeFilter === 'all' || activeFilter === 'games') && <div className="daily-grid">
        {entries.filter(entry => ['shattered-foil', 'yearglass-sanctuary'].includes(entry.slug) && eligible(entry.slug)).map(entry => <article className="daily-card" key={entry.id}>
          <p>ITTYBITTYBITES · Play Here</p><h3>{entry.title}</h3><p>{entry.summary}</p>
          <Link className="button button--primary" to={`/experiences/${entry.slug}/`}>Play Here · {entry.title}</Link>
        </article>)}
      </div>}
      {visibleCategories.map((category) => {
        const categoryIndex = EXPERIENCE_PRODUCT_CATEGORIES.indexOf(category);
        const categoryProducts = products.filter((product) => product.category === category);
        const headingId = `ittybitty-category-${categoryIndex + 1}`;
        const isGamesGroup = category === 'Games & Interactive Releases';
        return (
          <section
            key={category}
            className="ittybitty-products__category"
            aria-labelledby={headingId}
            data-experience-category-group={category}
          >
            <SectionHeading
              id={headingId}
              eyebrow={isGamesGroup ? 'IttyBittyBites · Games & Releases' : 'IttyBittyBites · Practical Workflows'}
              title={category}
            >
              {isGamesGroup
                ? 'Play Barn Road Chronicles, Shattered Foil and Yearglass Sanctuary locally, or explore the separate Android releases.'
                : 'Compare reseller estimates and organize boat or personal-watercraft checklists, craft notes, and trip details.'}
            </SectionHeading>
            {categoryProducts.length > 0 || (isGamesGroup && eligible('barn-road-chronicles')) ? (
              <div className={`ittybitty-products__grid${isGamesGroup ? ' ittybitty-products__grid--bento-games' : ' ittybitty-products__grid--bento-utilities'}`}>
                {categoryProducts.map((product) => {
                  const theme = getExperienceTheme(product.slug);
                  const isEditorial = product.slug === 'profivue' || product.slug === 'rideside';
                  const detailAction = product.slug === 'coosjoint' ? 'Explore café release'
                    : product.slug === 'twosecondwitness' ? 'See reflex modes'
                      : product.slug === 'profivue' ? 'Review reseller metrics'
                        : 'Explore riding checklists';
                  return (
                    <article
                      key={product.id}
                      className="ittybitty-product-card"
                      data-experience-product-id={product.id}
                      data-experience-category={product.category}
                      data-experience-canonical={getExperienceProductUrl(product)}
                      data-card-theme={product.slug}
                    >
                      <div className="ittybitty-product-card__banner">
                        <div className="ittybitty-product-card__topline">
                          <span className="ittybitty-product-card__brand">ITTYBITTYBITES</span>
                          <span className="ittybitty-product-card__motif">{theme?.motifBadge ?? 'Official Micro-Site'}</span>
                        </div>
                        <div className="ittybitty-product-card__chips">
                          <span className="studio-chip studio-chip--category">{theme?.categoryBadge ?? (isEditorial ? 'Productivity' : 'Game')}</span>
                          <span className="studio-chip studio-chip--platform">{product.platform}</span>
                        </div>
                      </div>
                      <div className="ittybitty-product-card__body">
                        <h3>{product.name}</h3>
                        <p>{product.summary}</p>
                        <div className="ittybitty-product-card__availability">
                          <span className="experience-platform-badge">{isEditorial ? 'Product Overview' : 'Android App'}</span>
                        </div>
                        <div className="ittybitty-product-card__bottom">
                          <div className="ittybitty-product-card__actions">
                            <Link
                              className="button button--primary"
                              to={product.canonicalPath}
                              aria-label={`${detailAction}: ${product.name}`}
                              data-experience-detail-link={product.slug}
                              data-experience-detail-kind={isEditorial ? 'editorial-mini-site' : 'showcase'}
                            >
                              {detailAction}
                            </Link>
                            {product.slug === 'coosjoint' && (
                              <Link
                                className="button button--secondary"
                                to="/experiences/coosjoint/theater/"
                                aria-label="Watch animated series: Coo's Joint Theater"
                                data-experience-theater-link="coosjoint"
                              >
                                Watch animated series →
                              </Link>
                            )}
                          </div>
                          {theme?.appLegalSlug && (
                            <div className="ittybitty-product-card__legal" aria-label={`${product.name} legal documents`}>
                              <Link to={`/privacy/${theme.appLegalSlug}/`}>Privacy Policy</Link>
                              <span aria-hidden="true">·</span>
                              <Link to={`/terms/${theme.appLegalSlug}/`}>Terms of Service</Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
                {isGamesGroup && eligible('barn-road-chronicles') && (
                  <article
                    className="ittybitty-prototype-card"
                    data-card-theme="barn-road-chronicles"
                    data-experience-category="Games & Interactive Releases"
                    data-local-game="barn-road-chronicles"
                  >
                    <div className="ittybitty-prototype-card__banner">
                      <span className="ittybitty-product-card__brand">ITTYBITTYBITES</span>
                      <span className="ittybitty-product-card__motif">{brcTheme?.motifBadge ?? 'Lantern Field Journal'}</span>
                      <div className="ittybitty-product-card__chips">
                        <span className="studio-chip studio-chip--category">Playable game</span>
                        <span className="studio-chip studio-chip--platform">HTML5 · local browser</span>
                      </div>
                    </div>
                    <div className="ittybitty-prototype-card__body">
                      <div className="ittybitty-prototype-card__copy">
                        <h3>Barn Road Chronicles: Act 1</h3>
                        <p>
                          Play the supplied Act 1 build here: inspect the 1958 postcard, restore the barn circuit, free the Apex Atom, and follow Silas’s trail across five responsive scenes.
                        </p>
                      </div>
                      <div className="ittybitty-prototype-card__actions">
                        <span className="experience-platform-badge">Play Here · ad-free play area</span>
                        <Link
                          className="button button--primary"
                          to="/experiences/barn-road-chronicles/"
                          aria-label="Play Barn Road Chronicles: Act 1"
                          data-experience-detail-link="barn-road-chronicles"
                          data-experience-detail-kind="interactive-demo"
                        >
                          Play Act 1
                        </Link>
                      </div>
                    </div>
                  </article>
                )}
              </div>
            ) : (
              <p className="ittybitty-products__empty">No application is currently published in this category.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
