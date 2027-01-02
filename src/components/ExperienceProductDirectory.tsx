import { useEffect, useRef, useState } from 'react';
import { getSectionEntries } from '../content/catalogCache';
import { tagMatches } from '../content/discoveryTaxonomy';
import { availabilityLabel, experienceAvailability } from '../content/experienceAvailability';
import { Link } from 'react-router';
import { SectionHeading } from './Primitives';
import {
  getExperienceProductUrl,
  getPublishedExperienceProducts,
  type ExperienceProduct,
} from '../content/experienceProducts';
import { getExperienceTheme } from '../content/experienceThemes';
import type { ExperienceItem, PublishedCatalogEntry } from '../content/schemas';

export type StudioCategoryFilter = 'all' | 'games' | 'productivity';

/** Catalog slugs playable right in the browser (presentation: interactive-demo). */
const PLAY_SLUGS = ['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary'] as const;

interface ExperienceDrawerData {
  readonly slug: string;
  readonly title: string;
  readonly badge: string;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly ctaLabel: string;
  readonly ctaPath: string;
  readonly appLegalSlug?: string;
}

const androidActionLabel = (slug: string): string =>
  slug === 'coosjoint' ? 'Explore café release'
    : slug === 'twosecondwitness' ? 'See reflex modes'
      : slug === 'profivue' ? 'Review reseller metrics'
        : 'Explore riding checklists';

export function ExperienceProductDirectory({
  activeFilter = 'all', availability = 'all', tag = 'all',
}: {
  activeFilter?: StudioCategoryFilter; availability?: string; tag?: string;
}) {
  const entries = getSectionEntries('experiences');
  const eligible = (slug: string) => entries.some(entry => entry.kind === 'experience' && entry.slug === slug && (availability === 'all' || experienceAvailability(entry) === availability) && tagMatches(entry.tags, tag));
  const products = getPublishedExperienceProducts().filter(product => eligible(product.slug));
  const brcTheme = getExperienceTheme('barn-road-chronicles');
  const [drawer, setDrawer] = useState<ExperienceDrawerData | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const entryBySlug = new Map<string, ExperienceItem>(
    entries
      .filter((entry): entry is Extract<PublishedCatalogEntry, { kind: 'experience' }> => entry.kind === 'experience')
      .map((entry) => [entry.slug, entry]),
  );
  const playEntries = PLAY_SLUGS
    .map((slug) => entryBySlug.get(slug))
    .filter((entry): entry is ExperienceItem => entry !== undefined && eligible(entry.slug));
  // The hero category pills still narrow each group: the browser games are all
  // Games-category releases, while the Android group splits games vs utilities.
  const showPlayGroup = activeFilter !== 'productivity' && playEntries.length > 0;
  const androidProducts = products.filter((product) =>
    activeFilter === 'all'
      ? true
      : activeFilter === 'games'
        ? product.category === 'Games & Interactive Releases'
        : product.category === 'Practical Utilities');
  const showAndroidGroup = androidProducts.length > 0;

  const openDrawer = (slug: string, ctaLabel: string) => {
    const entry = entryBySlug.get(slug);
    if (!entry || entry.kind !== 'experience') return;
    setDrawer({
      slug,
      title: entry.title,
      badge: availabilityLabel(entry),
      summary: entry.summary,
      highlights: entry.documentation?.keyFeatures?.slice(0, 3) ?? [],
      ctaLabel,
      ctaPath: `/experiences/${slug}/`,
      appLegalSlug: entry.appLegalSlug,
    });
  };

  const closeDrawer = () => {
    const slug = drawer?.slug;
    setDrawer(null);
    if (slug) {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>(`[data-experience-details="${slug}"]`)?.focus();
      });
    }
  };

  useEffect(() => {
    if (!drawer) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawer(null);
        const slug = drawer.slug;
        window.requestAnimationFrame(() => {
          document.querySelector<HTMLButtonElement>(`[data-experience-details="${slug}"]`)?.focus();
        });
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawer]);

  const detailsButton = (slug: string, ctaLabel: string, title: string) => (
    <button
      type="button"
      className="button button--secondary exp-details-button"
      data-experience-details={slug}
      aria-haspopup="dialog"
      aria-label={`Details and highlights: ${title}`}
      onClick={() => openDrawer(slug, ctaLabel)}
    >
      Details
    </button>
  );

  const renderProductCard = (product: ExperienceProduct) => {
    const theme = getExperienceTheme(product.slug);
    const isEditorial = product.slug === 'profivue' || product.slug === 'rideside';
    const detailAction = androidActionLabel(product.slug);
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
              {detailsButton(product.slug, detailAction, product.name)}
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
  };

  const renderPlayCard = (entry: ExperienceItem) => (
    <article
      key={entry.id}
      className="ittybitty-play-card"
      data-card-theme={entry.slug}
      data-experience-category={entry.category}
      data-local-game={entry.slug}
    >
      <div className="ittybitty-product-card__banner">
        <div className="ittybitty-product-card__topline">
          <span className="ittybitty-product-card__brand">ITTYBITTYBITES</span>
          <span className="ittybitty-product-card__motif">Play in your browser</span>
        </div>
        <div className="ittybitty-product-card__chips">
          <span className="studio-chip studio-chip--category">Game</span>
          <span className="studio-chip studio-chip--platform">HTML5 · local browser</span>
        </div>
      </div>
      <div className="ittybitty-product-card__body">
        <h3>{entry.title}</h3>
        <p>{entry.summary}</p>
        <div className="ittybitty-product-card__availability">
          <span className="experience-platform-badge">Play Here</span>
        </div>
        <div className="ittybitty-product-card__bottom">
          <div className="ittybitty-product-card__actions">
            <Link
              className="button button--primary"
              to={`/experiences/${entry.slug}/`}
              aria-label={`Play Here: ${entry.title}`}
              data-experience-detail-link={entry.slug}
              data-experience-detail-kind="interactive-demo"
            >
              Play Here · {entry.title}
            </Link>
            {detailsButton(entry.slug, `Play Here · ${entry.title}`, entry.title)}
          </div>
        </div>
      </div>
    </article>
  );

  return (
    <div className="ittybitty-products" data-experience-product-directory="ittybittybites">
      {showPlayGroup && (
        <section
          className="ittybitty-products__category exp-group"
          id="play-in-browser"
          data-experience-group="play-in-browser"
          aria-labelledby="exp-play-title"
        >
          <SectionHeading id="exp-play-title" eyebrow="Play in Browser · HTML5" title="Built-in HTML5 games">
            Three IttyBittyBites games that run right here in your browser — no downloads, no account, and no
            purchases. Banner ads appear outside the play area only; the games themselves stay ad-free.
          </SectionHeading>
          <div className="exp-carousel">
            <div className="exp-track exp-track--play">
              {playEntries.some((entry) => entry.slug === 'barn-road-chronicles') && (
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
                      <h3>Barn Road Chronicles: Act 1 & Act 2</h3>
                      <p>
                        Play the supplied Act 1 & Act 2 build here: inspect the 1958 postcard, restore the barn circuit, free the Apex Atom, then drive to Pine Valley and follow Silas’s trail across ten responsive scenes.
                      </p>
                    </div>
                    <div className="ittybitty-prototype-card__actions">
                      <span className="experience-platform-badge">Play Here · ad-free play area</span>
                      <Link
                        className="button button--primary"
                        to="/experiences/barn-road-chronicles/"
                        aria-label="Play Barn Road Chronicles: Act 1 & Act 2"
                        data-experience-detail-link="barn-road-chronicles"
                        data-experience-detail-kind="interactive-demo"
                      >
                        Play Act 1 & Act 2
                      </Link>
                      {detailsButton('barn-road-chronicles', 'Play Act 1 & Act 2', 'Barn Road Chronicles: Act 1 & Act 2')}
                    </div>
                  </div>
                </article>
              )}
              {playEntries.filter((entry) => entry.slug !== 'barn-road-chronicles').map(renderPlayCard)}
            </div>
          </div>
          <p className="exp-swipe-hint">Swipe to browse · tap Details for highlights.</p>
        </section>
      )}

      {showAndroidGroup && (
        <section
          className="ittybitty-products__category exp-group"
          id="android-apps"
          data-experience-group="android-apps"
          aria-labelledby="exp-android-title"
        >
          <SectionHeading id="exp-android-title" eyebrow="Android Apps · Google Play releases" title="Android apps">
            Four Android-only IttyBittyBites apps — casual café and reflex games plus two practical utilities.
            Each detail page covers modes, features, and the trailer with official store links; there is no iOS release.
          </SectionHeading>
          <div className="exp-carousel">
            <div className="exp-track exp-track--android">
              {androidProducts.map(renderProductCard)}
            </div>
          </div>
          <p className="exp-swipe-hint">Swipe to browse · tap Details for highlights.</p>
        </section>
      )}

      {drawer && (
        <div className="exp-drawer" data-experience-drawer={drawer.slug}>
          <button
            type="button"
            className="exp-drawer__backdrop"
            aria-label="Close details"
            onClick={closeDrawer}
          />
          <div className="exp-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="exp-drawer-title">
            <div className="exp-drawer__head">
              <span className="experience-platform-badge">{drawer.badge}</span>
              <button
                type="button"
                className="button button--secondary exp-drawer__close"
                ref={closeButtonRef}
                aria-label={`Close details for ${drawer.title}`}
                onClick={closeDrawer}
              >
                Close
              </button>
            </div>
            <h3 id="exp-drawer-title">{drawer.title}</h3>
            <p>{drawer.summary}</p>
            {drawer.highlights.length > 0 && (
              <>
                <h4>Highlights</h4>
                <ul className="exp-drawer__highlights">
                  {drawer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                </ul>
              </>
            )}
            <div className="exp-drawer__actions">
              <Link className="button button--primary" to={drawer.ctaPath}>{drawer.ctaLabel}</Link>
              {drawer.appLegalSlug && (
                <>
                  <Link to={`/privacy/${drawer.appLegalSlug}/`}>Privacy Policy</Link>
                  <span aria-hidden="true">·</span>
                  <Link to={`/terms/${drawer.appLegalSlug}/`}>Terms of Service</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
