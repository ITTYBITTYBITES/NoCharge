import { InitialLocaleContext } from './i18n/useT';
import { stripLocalePrefix } from './i18n/config';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { App, pageRouteIdForPath } from './App';
import type { PageRouteId, ServerPageComponents } from './App';
import { ThemeProvider } from './theme/ThemeProvider';
import { SeasonalThemeProvider } from './theme/SeasonalThemeProvider';
import { ConsentProvider } from './theme/ConsentProvider';

async function serverPageComponentsFor(routeId: PageRouteId, pathname: string): Promise<ServerPageComponents> {
  switch (routeId) {
    case 'home': return { home: (await import('./pages/HomePage')).HomePage };
    case 'arcadeTrophies': return { arcadeTrophies: (await import('./pages/ArcadeProgressPages')).ArcadeTrophyPage };
    case 'arcadeSync': return { arcadeSync: (await import('./pages/ArcadeProgressPages')).ArcadeSyncPage };
    case 'arcadeDaily': return { arcadeDaily: (await import('./pages/ArcadeDailyPage')).ArcadeDailyPage };
    case 'arcadeHub': return { arcadeHub: (await import('./pages/ArcadePage')).ArcadePage };
    case 'coosShop': return { coosShop: (await import('./pages/CoosJointShopPage')).CoosJointShopPage };
    case 'coosTheater': return { coosTheater: (await import('./pages/CoosJointTheaterPage')).CoosJointTheaterPage };
    case 'experiencesHub': return { experiencesHub: (await import('./pages/ExperiencesPage')).ExperiencesPage };
    case 'toolsHub': return { toolsHub: (await import('./pages/ToolsPage')).ToolsPage };
    case 'guidesHub': return { guidesHub: (await import('./pages/GuidesPage')).GuidesPage };
    case 'printablesHub': return { printablesHub: (await import('./pages/PrintablesHubPage')).PrintablesHubPage };
    case 'printablesTopic': return { printablesTopic: (await import('./pages/PrintableTopicRoute')).PrintableTopicRoute };
    case 'printablesCategory': return { printablesCategory: (await import('./pages/PrintableCategoryRoute')).PrintableCategoryRoute };
    case 'printablesHoliday': return { printablesHoliday: (await import('./pages/PrintableHolidayPage')).PrintableHolidayPage };
    case 'printablesKits': return { printablesKits: (await import('./pages/PrintableKitsPage')).PrintableKitsPage };
    case 'printableDetail': return { printableDetail: (await import('./pages/PrintablePageRoute')).PrintablePageRoute };
    case 'discover': return { discover: (await import('./pages/DiscoverPage')).DiscoverPage };
    case 'shop': return { shop: (await import('./pages/ShopPage')).ShopPage };
    case 'storefrontBrand': return { storefrontBrand: (await import('./pages/StorefrontBrandPage')).StorefrontBrandRoute };
    case 'arcadeCategory': return { arcadeCategory: (await import('./pages/ArcadeCategoryRoute')).ArcadeCategoryRoute };
    case 'arcadeDetail': {
      const { ContentPageRoute } = await import('./pages/ContentPageRoute');
      return { arcadeDetail: () => <ContentPageRoute section="arcade" /> };
    }
    case 'experienceDetail': {
      const { ContentPageRoute } = await import('./pages/ContentPageRoute');
      return { experienceDetail: () => <ContentPageRoute section="experiences" /> };
    }
    case 'toolsDetail': {
      const { ContentPageRoute } = await import('./pages/ContentPageRoute');
      return { toolsDetail: () => <ContentPageRoute section="tools" /> };
    }
    case 'toolEmbed': {
      const { ContentPageRoute } = await import('./pages/ContentPageRoute');
      return { toolEmbed: () => <ContentPageRoute section="tools" embed /> };
    }
    case 'guideDetail': {
      const { ContentPageRoute } = await import('./pages/ContentPageRoute');
      return { guideDetail: () => <ContentPageRoute section="guides" /> };
    }
    case 'contentAlias': return { contentAlias: (await import('./pages/AliasRedirectPage')).AliasRedirectPage };
    case 'notFound': return { notFound: (await import('./pages/NotFoundPage')).NotFoundPage };
    case 'search': return { search: (await import('./pages/SearchPage')).SearchPage };
    case 'about': return { about: (await import('./pages/AboutPage')).AboutPage };
    case 'contact': return { contact: (await import('./pages/ContactPage')).ContactPage };
    case 'advertising': return { advertising: (await import('./pages/AdvertisingPage')).AdvertisingPage };
    case 'articlesHub': return { articlesHub: (await import('./pages/EditorialHubPages')).ArticlesHubPage };
    case 'articleDetail': {
      const slug = pathname.split(/[?#]/, 1)[0].split('/').filter(Boolean)[1] ?? '';
      const { loadArticle } = await import('./content/articleContent');
      const article = await loadArticle(slug);
      if (!article) return { articleDetail: (await import('./pages/NotFoundPage')).NotFoundPage };
      const { ArticlePage } = await import('./pages/ArticlesPage');
      return { articleDetail: () => <ArticlePage article={article} /> };
    }
    case 'setupHub': return { setupHub: (await import('./pages/EditorialHubPages')).QuietSetupHubPage };
    case 'setupDetail': {
      const slug = pathname.split(/[?#]/, 1)[0].split('/').filter(Boolean)[1] ?? '';
      const { loadSetupArticle } = await import('./content/setupContent');
      const article = await loadSetupArticle(slug);
      if (!article) return { setupDetail: (await import('./pages/NotFoundPage')).NotFoundPage };
      const { QuietSetupArticle } = await import('./pages/SetupPage');
      return { setupDetail: () => <QuietSetupArticle article={article} /> };
    }
    case 'privacy': {
      const { LegalPage } = await import('./pages/LegalPages');
      return { privacy: () => <LegalPage kind="privacy" /> };
    }
    case 'terms': {
      const { LegalPage } = await import('./pages/LegalPages');
      return { terms: () => <LegalPage kind="terms" /> };
    }
    case 'appLegal': return { appLegal: (await import('./pages/AppLegalPage')).AppLegalPage };
    case 'studioHome': return { studioHome: (await import('./studio/routes/StudioHome')).StudioHome };
    case 'studioHub': return { studioHub: (await import('./studio/routes/ColorStudioHub')).ColorStudioHub };
    case 'studioArtwork': return { studioArtwork: (await import('./studio/routes/ArtworkWorkspace')).ArtworkWorkspace };
  }
}

export async function render(url: string): Promise<string> {
  const basename = import.meta.env.BASE_URL;
  const normalizedBase = basename.endsWith('/') ? basename : `${basename}/`;
  const location = normalizedBase === '/'
    ? url
    : `${normalizedBase}${url.replace(/^\/+/, '')}`;
  const pageComponents = await serverPageComponentsFor(pageRouteIdForPath(url), url);

  return renderToString(
    <InitialLocaleContext.Provider value={stripLocalePrefix(url).locale}>
      <ThemeProvider>
        <SeasonalThemeProvider>
          <ConsentProvider>
            <StaticRouter basename={normalizedBase} location={location}>
              <App pageComponents={pageComponents} />
            </StaticRouter>
          </ConsentProvider>
        </SeasonalThemeProvider>
      </ThemeProvider>
    </InitialLocaleContext.Provider>,
  );
}
