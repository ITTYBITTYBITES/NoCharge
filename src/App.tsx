import { stripLocalePrefix, PHASE3_PREFIX_LOCALES } from './i18n/config';
import { Fragment, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ElementType } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router';
import { SiteLayout } from './layouts/SiteLayout';
import { StudioLayout } from './studio/StudioLayout';
import { usePageSEO } from './seo/usePageSEO';
import { loadArticle } from './content/articleContent';
import { CONTENT_ALIAS_ROUTE_ID, contentAliases, getContentAlias } from './content/aliases';
import { loadSetupArticle } from './content/setupContent';
import { useConsent } from './theme/ConsentProvider';
import { trackPageView } from './integrations/analytics';
import { registerRoutePrefetch } from './lib/routePrefetch';
import { warmCatalogsForRouteId } from './content/loaders';
import type { PageSEO } from './seo/pageSeoTypes';
import { mainContentHeight } from './lib/routePendingHeight';

export type PageRouteId =
  | 'home'
  | 'arcadeTrophies'
  | 'arcadeSync'
  | 'arcadeDaily'
  | 'arcadeHub'
  | 'experiencesHub'
  | 'coosShop'
  | 'coosTheater'
  | 'toolsHub'
  | 'guidesHub'
  | 'printablesHub'
  | 'printablesTopic'
  | 'printablesCategory'
  | 'printablesHoliday'
  | 'printablesKits'
  | 'printableDetail'
  | 'discover'
  | 'shop'
  | 'storefrontBrand'
  | 'arcadeCategory'
  | 'arcadeDetail'
  | 'experienceDetail'
  | 'toolsDetail'
  | 'toolEmbed'
  | 'guideDetail'
  | 'contentAlias'
  | 'notFound'
  | 'search'
  | 'about'
  | 'contact'
  | 'advertising'
  | 'articlesHub'
  | 'articleDetail'
  | 'setupHub'
  | 'setupDetail'
  | 'privacy'
  | 'terms'
  | 'appLegal'
  | 'studioHome'
  | 'studioHub'
  | 'studioArtwork';

export type PageComponents = Partial<Record<PageRouteId, ElementType>>;
/** Server-only component overrides keep every prerender synchronous and complete. */
export type ServerPageComponents = PageComponents;

type PageLoader = () => Promise<{ default: ComponentType }>;

/**
 * Route loaders warm the route's own section catalog in parallel with the page
 * chunk (never other sections), so a route render always finds its catalog in
 * the synchronous cache behind `catalogCache.ts`.
 */
const withCatalogWarm = (routeId: PageRouteId, loader: PageLoader): PageLoader =>
  () => Promise.all([warmCatalogsForRouteId(routeId), loader()]).then(([, result]) => result);

const pageLoaders: Record<PageRouteId, PageLoader> = {
  home: withCatalogWarm('home', () => import('./pages/HomePage').then(({ HomePage }) => ({ default: HomePage }))),
  arcadeTrophies: withCatalogWarm('arcadeTrophies', () => import('./pages/ArcadeProgressPages').then(m => ({ default: m.ArcadeTrophyPage }))),
  arcadeSync: withCatalogWarm('arcadeSync', () => import('./pages/ArcadeProgressPages').then(m => ({ default: m.ArcadeSyncPage }))),
  arcadeDaily: withCatalogWarm('arcadeDaily', () => import('./pages/ArcadeDailyPage').then(({ ArcadeDailyPage }) => ({ default: ArcadeDailyPage }))),
  arcadeHub: withCatalogWarm('arcadeHub', () => import('./pages/ArcadePage').then(({ ArcadePage }) => ({ default: ArcadePage }))),
  coosShop: withCatalogWarm('coosShop', () => import('./pages/CoosJointShopPage').then(({ CoosJointShopPage }) => ({ default: CoosJointShopPage }))),
  coosTheater: withCatalogWarm('coosTheater', () => import('./pages/CoosJointTheaterPage').then(({ CoosJointTheaterPage }) => ({ default: CoosJointTheaterPage }))),
  experiencesHub: withCatalogWarm('experiencesHub', () => import('./pages/ExperiencesPage').then(({ ExperiencesPage }) => ({ default: ExperiencesPage }))),
  toolsHub: withCatalogWarm('toolsHub', () => import('./pages/ToolsPage').then(({ ToolsPage }) => ({ default: ToolsPage }))),
  guidesHub: withCatalogWarm('guidesHub', () => import('./pages/GuidesPage').then(({ GuidesPage }) => ({ default: GuidesPage }))),
  printablesHub: withCatalogWarm('printablesHub', () => import('./pages/PrintablesHubPage').then(({ PrintablesHubPage }) => ({ default: PrintablesHubPage }))),
  printablesTopic: withCatalogWarm('printablesTopic', () => import('./pages/PrintableTopicRoute').then(({ PrintableTopicRoute }) => ({ default: PrintableTopicRoute }))),
  printablesCategory: withCatalogWarm('printablesCategory', () => import('./pages/PrintableCategoryRoute').then(({ PrintableCategoryRoute }) => ({ default: PrintableCategoryRoute }))),
  printablesHoliday: withCatalogWarm('printablesHoliday', () => import('./pages/PrintableHolidayPage').then(({ PrintableHolidayPage }) => ({ default: PrintableHolidayPage }))),
  printablesKits: withCatalogWarm('printablesKits', () => import('./pages/PrintableKitsPage').then(({ PrintableKitsPage }) => ({ default: PrintableKitsPage }))),
  printableDetail: withCatalogWarm('printableDetail', () => import('./pages/PrintablePageRoute').then(({ PrintablePageRoute }) => ({ default: PrintablePageRoute }))),
  discover: withCatalogWarm('discover', () => import('./pages/DiscoverPage').then(({ DiscoverPage }) => ({ default: DiscoverPage }))),
  shop: withCatalogWarm('shop', () => import('./pages/ShopPage').then(({ ShopPage }) => ({ default: ShopPage }))),
  storefrontBrand: withCatalogWarm('storefrontBrand', () => import('./pages/StorefrontBrandPage').then(({ StorefrontBrandRoute }) => ({ default: StorefrontBrandRoute }))),
  arcadeCategory: withCatalogWarm('arcadeCategory', () => import('./pages/ArcadeCategoryRoute').then(({ ArcadeCategoryRoute }) => ({ default: ArcadeCategoryRoute }))),
  arcadeDetail: withCatalogWarm('arcadeDetail', () => import('./pages/ContentPageRoute').then(({ ContentPageRoute }) => ({ default: () => <ContentPageRoute section="arcade" /> }))),
  experienceDetail: withCatalogWarm('experienceDetail', () => import('./pages/ContentPageRoute').then(({ ContentPageRoute }) => ({ default: () => <ContentPageRoute section="experiences" /> }))),
  toolsDetail: withCatalogWarm('toolsDetail', () => import('./pages/ContentPageRoute').then(({ ContentPageRoute }) => ({ default: () => <ContentPageRoute section="tools" /> }))),
  toolEmbed: withCatalogWarm('toolEmbed', () => import('./pages/ContentPageRoute').then(({ ContentPageRoute }) => ({ default: () => <ContentPageRoute section="tools" embed /> }))),
  guideDetail: withCatalogWarm('guideDetail', () => import('./pages/ContentPageRoute').then(({ ContentPageRoute }) => ({ default: () => <ContentPageRoute section="guides" /> }))),
  contentAlias: withCatalogWarm('contentAlias', () => import('./pages/AliasRedirectPage').then(({ AliasRedirectPage }) => ({ default: AliasRedirectPage }))),
  notFound: withCatalogWarm('notFound', () => import('./pages/NotFoundPage').then(({ NotFoundPage }) => ({ default: NotFoundPage }))),
  search: withCatalogWarm('search', () => import('./pages/SearchPage').then(({ SearchPage }) => ({ default: SearchPage }))),
  about: withCatalogWarm('about', () => import('./pages/AboutPage').then(({ AboutPage }) => ({ default: AboutPage }))),
  contact: withCatalogWarm('contact', () => import('./pages/ContactPage').then(({ ContactPage }) => ({ default: ContactPage }))),
  advertising: withCatalogWarm('advertising', () => import('./pages/AdvertisingPage').then(({ AdvertisingPage }) => ({ default: AdvertisingPage }))),
  articlesHub: withCatalogWarm('articlesHub', () => import('./pages/EditorialHubPages').then(({ ArticlesHubPage }) => ({ default: ArticlesHubPage }))),
  articleDetail: withCatalogWarm('articleDetail', () => import('./pages/ArticlesPage').then(({ ArticlePageRoute }) => ({ default: ArticlePageRoute }))),
  setupHub: withCatalogWarm('setupHub', () => import('./pages/EditorialHubPages').then(({ QuietSetupHubPage }) => ({ default: QuietSetupHubPage }))),
  setupDetail: withCatalogWarm('setupDetail', () => import('./pages/SetupPage').then(({ SetupPageRoute }) => ({ default: SetupPageRoute }))),
  privacy: withCatalogWarm('privacy', () => import('./pages/LegalPages').then(({ LegalPage }) => ({ default: () => <LegalPage kind="privacy" /> }))),
  terms: withCatalogWarm('terms', () => import('./pages/LegalPages').then(({ LegalPage }) => ({ default: () => <LegalPage kind="terms" /> }))),
  appLegal: withCatalogWarm('appLegal', () => import('./pages/AppLegalPage').then(({ AppLegalPage }) => ({ default: AppLegalPage }))),
  // Studio loaders deliberately skip catalog warming (docs/studio/architecture.md §2.4).
  studioHome: () => import('./studio/routes/StudioHome').then(({ StudioHome }) => ({ default: StudioHome })),
  studioHub: () => import('./studio/routes/ColorStudioHub').then(({ ColorStudioHub }) => ({ default: ColorStudioHub })),
  studioArtwork: () => import('./studio/routes/ArtworkWorkspace').then(({ ArtworkWorkspace }) => ({ default: ArtworkWorkspace })),
};

const clientPageComponents: Record<PageRouteId, ElementType> = {
  home: lazy(pageLoaders.home),
  arcadeTrophies: lazy(pageLoaders.arcadeTrophies),
  arcadeSync: lazy(pageLoaders.arcadeSync),
  arcadeDaily: lazy(pageLoaders.arcadeDaily),
  arcadeHub: lazy(pageLoaders.arcadeHub),
  experiencesHub: lazy(pageLoaders.experiencesHub),
  coosShop: lazy(pageLoaders.coosShop),
  coosTheater: lazy(pageLoaders.coosTheater),
  toolsHub: lazy(pageLoaders.toolsHub),
  guidesHub: lazy(pageLoaders.guidesHub),
  printablesHub: lazy(pageLoaders.printablesHub),
  printablesTopic: lazy(pageLoaders.printablesTopic),
  printablesCategory: lazy(pageLoaders.printablesCategory),
  printablesHoliday: lazy(pageLoaders.printablesHoliday),
  printablesKits: lazy(pageLoaders.printablesKits),
  printableDetail: lazy(pageLoaders.printableDetail),
  discover: lazy(pageLoaders.discover),
  shop: lazy(pageLoaders.shop),
  storefrontBrand: lazy(pageLoaders.storefrontBrand),
  arcadeCategory: lazy(pageLoaders.arcadeCategory),
  arcadeDetail: lazy(pageLoaders.arcadeDetail),
  experienceDetail: lazy(pageLoaders.experienceDetail),
  toolsDetail: lazy(pageLoaders.toolsDetail),
  toolEmbed: lazy(pageLoaders.toolEmbed),
  guideDetail: lazy(pageLoaders.guideDetail),
  contentAlias: lazy(pageLoaders.contentAlias),
  notFound: lazy(pageLoaders.notFound),
  search: lazy(pageLoaders.search),
  about: lazy(pageLoaders.about),
  contact: lazy(pageLoaders.contact),
  advertising: lazy(pageLoaders.advertising),
  articlesHub: lazy(pageLoaders.articlesHub),
  articleDetail: lazy(pageLoaders.articleDetail),
  setupHub: lazy(pageLoaders.setupHub),
  setupDetail: lazy(pageLoaders.setupDetail),
  privacy: lazy(pageLoaders.privacy),
  terms: lazy(pageLoaders.terms),
  appLegal: lazy(pageLoaders.appLegal),
  studioHome: lazy(pageLoaders.studioHome),
  studioHub: lazy(pageLoaders.studioHub),
  studioArtwork: lazy(pageLoaders.studioArtwork),
};

function normalizePath(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/, 1)[0] || '/';
  if (pathOnly === '/') return '/';
  return `/${pathOnly.split('/').filter(Boolean).join('/')}/`;
}

export function pageRouteIdForPath(pathname: string): PageRouteId {
  const route = normalizePath(stripLocalePrefix(pathname).basePath);
  if (route === '/') return 'home';
  if (route === '/arcade/') return 'arcadeHub';
  if (route === '/coos-joint-shop/') return 'coosShop';
  if (route === '/experiences/coosjoint/theater/') return 'coosTheater';
  if (route === '/experiences/') return 'experiencesHub';
  if (route === '/tools/') return 'toolsHub';
  if (route === '/guides/') return 'guidesHub';
  if (route === '/printables/') return 'printablesHub';
  if (/^\/printables\/topics\/[^/]+\/$/u.test(route)) return 'printablesTopic';
  if (/^\/printables\/categories\/[^/]+\/$/u.test(route)) return 'printablesCategory';
  if (route === '/printables/holiday/') return 'printablesHoliday';
  if (route === '/printables/kits/') return 'printablesKits';
  if (/^\/printables\/[^/]+\/$/u.test(route)) return 'printableDetail';
  if (route === '/arcade/trophies/') return 'arcadeTrophies';
  if (route === '/arcade/sync/') return 'arcadeSync';
  if (route === '/arcade/daily/') return 'arcadeDaily';
  if (route === '/discover/') return 'discover';
  if (route === '/shop/') return 'shop';
  if (/^\/shop\/[^/]+\/$/u.test(route)) return 'storefrontBrand';
  if (getContentAlias(route)) return CONTENT_ALIAS_ROUTE_ID;
  if (/^\/arcade\/categories\/[^/]+\/$/u.test(route)) return 'arcadeCategory';
  if (/^\/arcade\/[^/]+\/$/u.test(route)) return 'arcadeDetail';
  if (/^\/experiences\/[^/]+\/$/u.test(route)) return 'experienceDetail';
  if (/^\/tools\/[^/]+\/embed\/$/u.test(route)) return 'toolEmbed';
  if (/^\/tools\/[^/]+\/$/u.test(route)) return 'toolsDetail';
  if (/^\/guides\/[^/]+\/$/u.test(route)) return 'guideDetail';
  if (route === '/search/') return 'search';
  if (route === '/about/') return 'about';
  if (route === '/contact/') return 'contact';
  if (route === '/advertising/') return 'advertising';
  if (route === '/articles/') return 'articlesHub';
  if (/^\/articles\/[^/]+\/$/u.test(route)) return 'articleDetail';
  if (route === '/setup/') return 'setupHub';
  if (/^\/setup\/[^/]+\/$/u.test(route)) return 'setupDetail';
  if (route === '/studio/') return 'studioHome';
  if (route === '/studio/color-studio/') return 'studioHub';
  if (/^\/studio\/color-studio\/art\/[^/]+\/$/u.test(route)) return 'studioArtwork';
  if (/^\/(?:privacy|terms)\/[^/]+\/$/u.test(route)) return 'appLegal';
  if (route === '/privacy/') return 'privacy';
  if (route === '/terms/') return 'terms';
  return 'notFound';
}

/** Resolve only the initial route component before hydration to avoid suspending
 * a server-rendered boundary while its lazy page chunk is still in flight. */
export async function preloadPageForPath(pathname: string): Promise<{ routeId: PageRouteId; component: ComponentType }> {
  const routeId = pageRouteIdForPath(pathname);
  if (routeId === 'articleDetail') {
    const slug = normalizePath(pathname).split('/')[2] ?? '';
    const article = await loadArticle(slug);
    if (!article) {
      const { NotFoundPage } = await import('./pages/NotFoundPage');
      return { routeId, component: NotFoundPage };
    }
    const { ArticlePage } = await import('./pages/ArticlesPage');
    return { routeId, component: () => <ArticlePage article={article} /> };
  }
  if (routeId === 'setupDetail') {
    const slug = normalizePath(pathname).split('/')[2] ?? '';
    const article = await loadSetupArticle(slug);
    if (!article) {
      const { NotFoundPage } = await import('./pages/NotFoundPage');
      return { routeId, component: NotFoundPage };
    }
    const { QuietSetupArticle } = await import('./pages/SetupPage');
    return { routeId, component: () => <QuietSetupArticle article={article} /> };
  }
  const { default: component } = await pageLoaders[routeId]();
  return { routeId, component };
}

// The layout installs the listeners; App owns the loaders so both share the
// module cache (and SiteLayout never has to import App).
registerRoutePrefetch({
  resolveRouteId: (pathname) => pageRouteIdForPath(pathname),
  loadPath: (pathname) => preloadPageForPath(pathname),
});

/**
 * Quiet pending state while a route chunk is in flight.
 *
 * It replaces the old `Loading page…` sentence, which flashed in place of the
 * page. The block holds the height the outgoing page had, so the footer does not
 * jump while the chunk downloads (CLS 0.0000), and a hairline progress rule is
 * the only paint. Screen readers still hear one polite status message.
 */
function RoutePending() {
  const height = mainContentHeight();
  return (
    <div className="route-pending" role="status" aria-live="polite" aria-busy="true" style={height ? { minHeight: height } : undefined}>
      <span className="route-pending__bar" aria-hidden="true" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

function RoutedPage({ routeId, pageComponents }: { routeId: PageRouteId; pageComponents?: PageComponents }) {
  const Page = pageComponents?.[routeId] ?? clientPageComponents[routeId];
  return (
    <Suspense fallback={<RoutePending />}>
      <Page />
    </Suspense>
  );
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function scrollInstantlyToTop(): void {
  window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
}

function scrollInstantlyToHash(hash: string): () => void {
  const fragment = hash.startsWith('#sync=') ? '' : hash.slice(1);
  if (!fragment) {
    scrollInstantlyToTop();
    return () => {};
  }

  let targetId = fragment;
  try {
    targetId = decodeURIComponent(fragment);
  } catch {
    // Keep the literal fragment as a fallback if the URL contains bad escapes.
  }

  let observer: MutationObserver | null = null;
  let timeoutId: number | null = null;
  const stopWatching = () => {
    observer?.disconnect();
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  };
  const scrollToTarget = () => {
    const target = document.getElementById(targetId);
    if (!target) return false;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    stopWatching();
    return true;
  };

  if (scrollToTarget()) return stopWatching;

  // Clear any previous route's retained scroll while a lazy destination loads.
  // If its fragment is rendered shortly after the route transition, move there.
  scrollInstantlyToTop();
  observer = new MutationObserver(() => { scrollToTarget(); });
  observer.observe(document.body, { childList: true, subtree: true });
  timeoutId = window.setTimeout(stopWatching, 5_000);
  return stopWatching;
}

function RouteScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousLocation = useRef({ key: location.key, pathname: location.pathname, hash: location.hash });

  useIsomorphicLayoutEffect(() => {
    const previous = previousLocation.current;
    if (previous.key === location.key) return;
    previousLocation.current = { key: location.key, pathname: location.pathname, hash: location.hash };

    // Filter-only navigation should not move the directory away from its controls.
    if (previous.pathname === location.pathname && previous.hash === location.hash) return;
    // Leave POP navigation to the browser's native scroll restoration.
    if (navigationType === 'POP') return;
    if (location.hash) return scrollInstantlyToHash(location.hash);
    scrollInstantlyToTop();
  }, [location.key, location.pathname, location.hash, navigationType]);

  return null;
}

function AnalyticsPageTracker({
  pageSEO,
  resolvedSeoPath,
}: {
  pageSEO: PageSEO | null;
  resolvedSeoPath: string | null;
}) {
  const location = useLocation();
  const { analyticsAccepted } = useConsent();
  const initialPath = useRef(location.pathname);
  const hasNavigated = useRef(false);

  if (location.pathname !== initialPath.current) {
    hasNavigated.current = true;
  }

  useEffect(() => {
    if (!analyticsAccepted) return;
    const pagePath = location.pathname;
    if (!hasNavigated.current) {
      trackPageView(pagePath, document.title);
      return;
    }
    if (resolvedSeoPath !== location.pathname || !pageSEO) return;
    trackPageView(pagePath, pageSEO.title);
  }, [analyticsAccepted, location.pathname, pageSEO, resolvedSeoPath]);

  return null;
}

function RouteContent({ pageComponents }: { pageComponents?: PageComponents }) {
  const location = useLocation();
  const initialPath = useRef(location.pathname);
  const hasClientNavigated = useRef(false);
  const [pageSEO, setPageSEO] = useState<PageSEO | null>(null);
  const [resolvedSeoPath, setResolvedSeoPath] = useState<string | null>(null);

  // Static HTML already has its final SEO metadata. Load the larger metadata
  // module only after client navigation, not during the initial route load.
  useEffect(() => {
    if (initialPath.current === location.pathname && !hasClientNavigated.current) return;
    hasClientNavigated.current = true;
    initialPath.current = location.pathname;
    let cancelled = false;
    void import('./seo/clientPageSeo').then(({ getClientPageSEO }) => {
      if (cancelled) return;
      setPageSEO(getClientPageSEO(location.pathname));
      setResolvedSeoPath(location.pathname);
    });
    return () => { cancelled = true; };
  }, [location.pathname]);
  usePageSEO(pageSEO);

  const page = (routeId: PageRouteId) => <RoutedPage routeId={routeId} pageComponents={pageComponents} />;

  return (
    <>
      <AnalyticsPageTracker
        pageSEO={pageSEO}
        resolvedSeoPath={resolvedSeoPath}
      />
      <Routes>
      <Route path="/" element={page('home')} />
      {PHASE3_PREFIX_LOCALES.map((loc) => (
        <Fragment key={loc}>
          <Route key={`${loc}-home`} path={`/${loc}/`} element={page('home')} />
          <Route key={`${loc}-arcade`} path={`/${loc}/arcade/`} element={page('arcadeHub')} />
          <Route key={`${loc}-tools`} path={`/${loc}/tools/`} element={page('toolsHub')} />
          <Route key={`${loc}-about`} path={`/${loc}/about/`} element={page('about')} />
          <Route key={`${loc}-advertising`} path={`/${loc}/advertising/`} element={page('advertising')} />
          <Route key={`${loc}-privacy`} path={`/${loc}/privacy/`} element={page('privacy')} />
          <Route key={`${loc}-terms`} path={`/${loc}/terms/`} element={page('terms')} />
        </Fragment>
      ))}
      <Route path="/arcade/" element={page('arcadeHub')} />
      <Route path="/experiences/" element={page('experiencesHub')} />
      <Route path="/tools/" element={page('toolsHub')} />
      <Route path="/guides/" element={page('guidesHub')} />
      <Route path="/printables/" element={page('printablesHub')} />
      <Route path="/printables/topics/:slug/" element={page('printablesTopic')} />
      <Route path="/printables/categories/:slug/" element={page('printablesCategory')} />
      <Route path="/printables/holiday/" element={page('printablesHoliday')} />
      <Route path="/printables/kits/" element={page('printablesKits')} />
      <Route path="/printables/:slug/" element={page('printableDetail')} />
      <Route path="/discover/" element={page('discover')} />
      <Route path="/coos-joint-shop/" element={page('coosShop')} />
      <Route path="/shop/" element={page('shop')} />
      <Route path="/shop/:brandSlug/" element={page('storefrontBrand')} />
      <Route path="/arcade/categories/:slug/" element={page('arcadeCategory')} />
      <Route path="/arcade/trophies/" element={page('arcadeTrophies')} />
      <Route path="/arcade/sync/" element={page('arcadeSync')} />
      <Route path="/arcade/daily/" element={page('arcadeDaily')} />
      <Route path="/arcade/:slug/" element={page('arcadeDetail')} />
      <Route path="/experiences/coosjoint/theater/" element={page('coosTheater')} />
      <Route path="/experiences/:slug/" element={page('experienceDetail')} />
      {/* Static one-hop aliases outrank the "/<section>/:slug/" patterns below. */}
      {contentAliases.map((alias) => (
        <Route key={alias.aliasPath} path={alias.aliasPath} element={page(CONTENT_ALIAS_ROUTE_ID)} />
      ))}
      <Route path="/tools/:slug/embed/" element={page('toolEmbed')} />
      <Route path="/tools/:slug/" element={page('toolsDetail')} />
      <Route path="/guides/:slug/" element={page('guideDetail')} />
      <Route path="/discover/collections/:slug/" element={page('notFound')} />
      <Route path="/search/" element={page('search')} />
      <Route path="/about/" element={page('about')} />
      <Route path="/contact/" element={page('contact')} />
      <Route path="/advertising/" element={page('advertising')} />
      <Route path="/articles/" element={page('articlesHub')} />
      <Route path="/articles/:slug/" element={page('articleDetail')} />
      <Route path="/setup/" element={page('setupHub')} />
      <Route path="/setup/:slug/" element={page('setupDetail')} />
      <Route path="/privacy/" element={page('privacy')} />
      <Route path="/terms/" element={page('terms')} />
      <Route path="/privacy/:appSlug/" element={page('appLegal')} />
      <Route path="/terms/:appSlug/" element={page('appLegal')} />
      <Route path="/studio/" element={page('studioHome')} />
      <Route path="/studio/color-studio/" element={page('studioHub')} />
      <Route path="/studio/color-studio/art/:slug/" element={page('studioArtwork')} />
      <Route path="*" element={page('notFound')} />
      </Routes>
    </>
  );
}

/** True for any `/studio/…` path (locale prefix stripped), used to branch layouts. */
export function isStudioPathname(pathname: string): boolean {
  const { basePath } = stripLocalePrefix(pathname);
  return basePath.split('/').filter(Boolean)[0] === 'studio';
}

export function App({ pageComponents }: { pageComponents?: PageComponents } = {}) {
  const { pathname } = useLocation();
  const content = (
    <>
      <RouteScrollManager />
      <RouteContent pageComponents={pageComponents} />
    </>
  );
  // Studio is a standalone shell (docs/studio/architecture.md §2.1): it
  // never renders inside the main site layout or its chrome.
  return isStudioPathname(pathname)
    ? <StudioLayout>{content}</StudioLayout>
    : <SiteLayout>{content}</SiteLayout>;
}
