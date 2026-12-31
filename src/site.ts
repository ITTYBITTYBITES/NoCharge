import { categoryLabel, resolveCategory } from './content/discoveryTaxonomy';
import { coosJointMerch } from './content/coosJointMerch';
import { getPublishedPrintableTopics, getPrintableTopicPath } from './content/printableTopics';
import { stripLocalePrefix, isPhase3LocalizedPath } from './i18n/config';
import {
  CONTENT_SECTIONS,
  contentRegistry,
  getContentPath,
  getPublishedBySection,
  getPublishedEntries,
} from './content/registry';
import type { PublishedCatalogEntry } from './content/schemas';
import { breadcrumbListSchema } from './lib/breadcrumbs';
import { APP_LEGAL_SLUGS, getAppLegalRecord, type AppLegalKind } from './content/appLegalPolicies';
import { getPublishedStorefronts, getStorefrontBySlug } from './integrations/storefronts';
import { canonicalDetailPath, contentAliases } from './content/aliases';
import articlesCatalog from './content/articlesCatalog.json';
import articlesHubMeta from './content/articlesHubMeta.json';
import setupHubMeta from './content/setupHubMeta.json';
import { toolHubFaq } from './content/toolDiscovery';
import { getPrintableCategories, getPrintableCategoryPath } from './content/printableDiscovery';
import { getPrintableKits, PRINTABLE_KITS_PATH } from './content/printableKits';
import { getHolidayCollectionEntries, HOLIDAY_COLLECTION_PATH } from './content/holidayCollection';
import { SITE_URL } from './siteUrl';
import { localizedPageSEO } from './seo/localizedPageSEO';
import { theaterFaq, theaterSeries } from './content/coosJointTheater';
import { STUDIO_ARTWORKS, STUDIO_HUB_INDEXABLE, studioArtworkPath } from './studio/data/studioHubIndex';
import { setupArticleCatalog } from './content/setupContent';
import { NOCHARGE_FACEBOOK_URL } from './siteSocialProfiles';
import { LEVEL_DESIGN_TOPIC_SLUG } from './content/level-design-workflow';
export { footerNavigation, primaryNavigation } from './siteNavigation';

export const SITE_NAME = 'NoCharge';
export { SITE_URL };
const SITE_HOME_URL = `${SITE_URL}/`;
const SITE_ORGANIZATION_ID = `${SITE_HOME_URL}#organization`;
const SITE_WEBSITE_ID = `${SITE_HOME_URL}#website`;
const SITE_DESCRIPTION = 'NoCharge brings together browser games, product and game showcases, practical local-first tools, original guides, and browser-made printable pages.';

function organizationReference() {
  return {
    '@type': 'Organization',
    '@id': SITE_ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_HOME_URL,
  };
}

import type { PageSEO } from './seo/pageSeoTypes';
export type { PageSEO };

function pageSEO(
  path: string,
  title: string,
  description: string,
  indexable = false,
  structuredData?: Record<string, unknown>,
): PageSEO {
  return {
    title,
    description,
    robots: indexable ? 'index,follow' : 'noindex,follow',
    canonical: new URL(path, SITE_URL).toString(),
    ...(structuredData ? { structuredData } : indexable ? { structuredData: { '@context': 'https://schema.org', '@type': 'CreativeWork', name: title, description, url: new URL(path, SITE_URL).toString() } } : {}),
  };
}

function experienceSchemaTypes(entry: Extract<PublishedCatalogEntry, { kind: 'experience' }>): string[] {
  if (entry.slug === 'barn-road-chronicles' || entry.slug === 'shattered-foil') return ['WebApplication', 'VideoGame'];
  if (entry.slug === 'yearglass-sanctuary') return ['WebApplication'];
  if (entry.slug === 'coosjoint' || entry.slug === 'twosecondwitness') return ['SoftwareApplication', 'VideoGame'];
  return ['SoftwareApplication', 'MobileApplication'];
}

function experienceApplicationCategory(entry: Extract<PublishedCatalogEntry, { kind: 'experience' }>): string {
  if (entry.category === 'Games & Interactive Releases') return 'GameApplication';
  return entry.slug === 'profivue' ? 'FinanceApplication' : 'UtilitiesApplication';
}

/** Hub copy from live registry counts, shared by the meta description and the directory JSON-LD. */
function printablesHubDescription(sheetCount: number): string {
  const section = CONTENT_SECTIONS.find((candidate) => candidate.id === 'printables');
  return `${section?.description ?? ''} Browse ${sheetCount} printable ${sheetCount === 1 ? 'sheet' : 'sheets'} in ${getPrintableCategories().length} collections and ${getPublishedPrintableTopics().length} topics.`.trim();
}

function sectionStructuredData(section: (typeof CONTENT_SECTIONS)[number]): Record<string, unknown> {
  const canonical = new URL(section.path, SITE_URL).toString();
  const base = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: section.title,
    url: canonical,
    description: section.description,
  };

  if (section.id !== 'tools' && section.id !== 'guides' && section.id !== 'experiences' && section.id !== 'printables') return base;

  const entries = getPublishedBySection(section.id);
  const itemAnchor = section.id === 'guides' ? 'article' : section.id === 'printables' ? 'creativework' : 'application';
  const directory = {
    ...base,
    '@id': `${canonical}#directory`,
    isPartOf: { '@id': SITE_WEBSITE_ID },
    mainEntity: {
      '@type': 'ItemList',
      '@id': `${canonical}#published-items`,
      name: section.title,
      numberOfItems: entries.length,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      itemListElement: entries.map((entry, index) => {
        const itemUrl = new URL(getContentPath(entry), SITE_URL).toString();
        const itemType = entry.kind === 'experience'
          ? experienceSchemaTypes(entry)
          : section.id === 'tools' ? 'WebApplication' : section.id === 'printables' ? 'CreativeWork' : 'Article';
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': itemType,
            '@id': `${itemUrl}#${itemAnchor}`,
            name: entry.title,
            ...(entry.kind === 'experience' && entry.alternateNames?.length ? { alternateName: [...entry.alternateNames] } : {}),
            description: entry.summary,
            url: itemUrl,
          },
        };
      }),
    },
  };
  if (section.id === 'printables') {
    const { '@context': _printablesContext, ...printablesCollection } = directory;
    printablesCollection.description = printablesHubDescription(entries.length);
    const breadcrumb = breadcrumbListSchema([{ label: 'Printables', href: section.path }], { includeHome: true, canonical, siteUrl: SITE_URL });
    return {
      '@context': 'https://schema.org',
      '@graph': [
        printablesCollection,
        ...(breadcrumb ? [{ ...breadcrumb, '@id': `${canonical}#breadcrumb` }] : []),
      ],
    };
  }
  if (section.id !== 'tools') return directory;
  const { '@context': _context, ...collection } = directory;
  return { '@context': 'https://schema.org', '@graph': [collection, {
    '@type': 'FAQPage', '@id': `${canonical}#faq`, url: canonical,
    mainEntity: toolHubFaq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
  }] };
}

const sectionPages = CONTENT_SECTIONS.map((section) => {
  const count = getPublishedBySection(section.id).length;
  const description = section.id === 'experiences'
    ? 'Play Barn Road Chronicles: Act 1 locally, explore Coo\'s Joint: Coffee Idle and The 2-Second Witness, and review ProfiVue and RideSide utilities from ITTYBITTYBITES.'
    : section.id === 'printables'
      ? printablesHubDescription(count)
      : `${section.description} Browse ${count} published ${count === 1 ? 'entry' : 'entries'} in the ${section.title} directory.`;
  return {
    path: section.path,
    title: section.title,
    seo: pageSEO(
      section.path,
      `${section.title} | NoCharge`,
      description,
      true,
      sectionStructuredData(section),
    ),
  };
});

const theaterPath = '/experiences/coosjoint/theater/';
const theaterUrl = `${SITE_URL}${theaterPath}`;
const theaterDescription = "Explore Coo's Joint and Coos Joint animated series and episodes, connected to Coo's Joint: Coffee Idle by ITTYBITTYBITES.";
const theaterSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': ['WebPage', 'CollectionPage'], '@id': `${theaterUrl}#page`, url: theaterUrl, name: "Coo's Joint Theater", description: theaterDescription, hasPart: theaterSeries.map((series) => ({ '@id': `${theaterUrl}#series-${series.slug}` })) },
    ...theaterSeries.map((series) => ({ '@type': 'CreativeWorkSeries', '@id': `${theaterUrl}#series-${series.slug}`, name: series.title, alternateName: series.alternateNames, description: series.summary, url: `${theaterUrl}#series-${series.slug}`, hasPart: series.episodes.map((episode) => ({ '@id': `${theaterUrl}#episode-${series.slug}-${episode.id}` })) })),
    // Every short is playable on this page after a click, so `url` is the on-page
    // anchor that owns it, `embedUrl` is the privacy-preserving player, and
    // `sameAs` records the YouTube watch page. `thumbnailUrl` reuses the local
    // WebP poster, so the claim never depends on a remote thumbnail. Upload dates
    // and runtimes stay absent until the channel data is verified.
    ...theaterSeries.flatMap((series) => series.episodes.map((episode) => ({
      '@type': 'VideoObject',
      '@id': `${theaterUrl}#episode-${series.slug}-${episode.id}`,
      name: episode.title,
      description: episode.synopsis,
      url: `${theaterUrl}#episode-${series.slug}-${episode.id}`,
      thumbnailUrl: `${SITE_URL}${episode.posterImage}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${episode.youtubeVideoId}`,
      sameAs: `https://youtu.be/${episode.youtubeVideoId}`,
      ...(episode.publishDate ? { uploadDate: episode.publishDate } : {}),
      ...(episode.duration ? { duration: episode.duration } : {}),
    }))),
    { '@type': 'FAQPage', mainEntity: theaterFaq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })) },
  ],
};

export const sitePages = [
  { path: '/arcade/trophies/', title: 'Local Trophy Case', seo: pageSEO('/arcade/trophies/', 'Local Arcade Trophy Case | NoCharge', 'Browser-local Arcade ranks, mastery tiers and cumulative daily badges.', true) },
  { path: '/arcade/sync/', title: 'Sync Arcade Progress', seo: pageSEO('/arcade/sync/', 'Sync Arcade Progress | NoCharge', 'Preview and merge local Arcade progress with a private link, QR or JSON backup.', true) },
  { path: '/arcade/daily/', title: 'Daily Arcade Challenges', seo: pageSEO('/arcade/daily/', 'Daily Arcade Challenges | NoCharge', 'Play dated Word Loom and Nonogram challenges with a daily spotlight and browser-local completion badges.', true) },
  {
    path: '/coos-joint-shop/',
    title: coosJointMerch.title,
    seo: pageSEO('/coos-joint-shop/', coosJointMerch.seoTitle, coosJointMerch.description, true, {
      '@context': 'https://schema.org', '@type': ['WebPage', 'CollectionPage'],
      '@id': `${SITE_URL}/coos-joint-shop/#page`, url: `${SITE_URL}/coos-joint-shop/`,
      name: coosJointMerch.title, description: coosJointMerch.description,
      isPartOf: { '@id': SITE_WEBSITE_ID },
    }),
  },
  { path: theaterPath, title: "Coo's Joint Theater", seo: pageSEO(theaterPath, "Coo's Joint Theater | NoCharge", theaterDescription, true, theaterSchema) },
  {
    path: '/',
    title: 'Home',
    seo: pageSEO(
      '/',
      'NoCharge — Play, explore, get things done',
      'Play browser games including the local Barn Road Chronicles HTML5 build, explore Android releases, use practical tools, print browser-made activity sheets, and read original guides on NoCharge.',
      true,
      {
        '@context': 'https://schema.org',
        '@graph': [
          {
            ...organizationReference(),
            description: SITE_DESCRIPTION,
            sameAs: [NOCHARGE_FACEBOOK_URL],
          },
          {
            '@type': 'WebSite',
            '@id': SITE_WEBSITE_ID,
            name: SITE_NAME,
            url: SITE_HOME_URL,
            description: 'A home for browser games, Android release showcases, local-first tools, useful guides, and browser-made printables.',
            inLanguage: 'en',
            publisher: { '@id': SITE_ORGANIZATION_ID },
            sameAs: [NOCHARGE_FACEBOOK_URL],
          },
        ],
      },
    ),
  },
  {
    path: HOLIDAY_COLLECTION_PATH,
    title: 'Winter & holiday printables',
    seo: (() => {
      const entries = getHolidayCollectionEntries();
      const description = `A December collection of ${entries.length} published printable mazes, sudokus, writing prompts, journals and a scorecard. Print on US Letter or A4 from your browser, with no account or upload.`;
      return pageSEO(HOLIDAY_COLLECTION_PATH, 'Winter & holiday printables | NoCharge', description, true, {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}${HOLIDAY_COLLECTION_PATH}#collection`,
        name: 'Winter & holiday printables',
        url: new URL(HOLIDAY_COLLECTION_PATH, SITE_URL).toString(),
        description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/printables/#directory` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: entries.length,
          itemListOrder: 'https://schema.org/ItemListUnordered',
          itemListElement: entries.map((entry, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: new URL(getContentPath(entry), SITE_URL).toString(),
            name: entry.title,
          })),
        },
      });
    })(),
  },
  {
    path: PRINTABLE_KITS_PATH,
    title: 'Printable kits',
    seo: (() => {
      const kits = getPrintableKits().filter((kit) => kit.sheets.length > 0);
      const canonical = new URL(PRINTABLE_KITS_PATH, SITE_URL).toString();
      const description = `${kits.length} curated printable kits, each with a companion guide: sheets grouped for game night, winter evenings, nonograms, word searches, Dots & Boxes, tic-tac-toe, bridges and loops, and number paths. Print on US Letter or A4 from your browser.`;
      return pageSEO(PRINTABLE_KITS_PATH, 'Printable kits | NoCharge', description, true, {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonical}#collection`,
            name: 'Printable kits',
            url: canonical,
            description,
            inLanguage: 'en',
            isPartOf: { '@id': `${SITE_URL}/printables/#directory` },
            breadcrumb: { '@id': `${canonical}#breadcrumb` },
            mainEntity: { '@id': `${canonical}#kits` },
          },
          {
            '@type': 'ItemList',
            '@id': `${canonical}#kits`,
            numberOfItems: kits.length,
            itemListOrder: 'https://schema.org/ItemListUnordered',
            itemListElement: kits.map((kit, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: `${canonical}#kit-${kit.id}`,
              name: `${kit.title} printable kit`,
            })),
          },
          {
            '@id': `${canonical}#breadcrumb`,
            ...breadcrumbListSchema([
              { label: 'Printables', href: '/printables/' },
              { label: 'Printable Kits', href: PRINTABLE_KITS_PATH },
            ], { includeHome: true, canonical, siteUrl: SITE_URL }),
          },
        ],
      });
    })(),
  },
  ...sectionPages,
  {
    path: '/discover/',
    title: 'Discover',
    seo: pageSEO('/discover/', 'Discover the NoCharge library', 'Browse published NoCharge browser games including the local Barn Road Chronicles build, Android release pages, local-first tools, and original guides. Filter by section, category, tag, or featured status.', true),
  },
  {
    path: '/search/',
    title: 'Search',
    seo: pageSEO('/search/', 'Search NoCharge', 'Search published NoCharge games, experiences, tools, and guides by title, description, category, section, or tag.'),
  },
  {
    path: '/shop/',
    title: 'Shop',
    seo: pageSEO('/shop/', 'Shop | NoCharge', 'The NoCharge store is unavailable. No listings, outbound store links, or checkout are offered on this page.'),
  },
  {
    path: '/about/',
    title: 'About NoCharge',
    seo: pageSEO('/about/', 'About NoCharge', 'Explore NoCharge: free browser games, interactive experiences, practical tools, guides and Letter/A4 printables without required signup.', true),
  },
  {
    path: '/contact/',
    title: 'Contact',
    seo: pageSEO('/contact/', 'Contact NoCharge', 'Limited contact details for accessibility-barrier reports; no general contact form or support inbox is live.'),
  },
  {
    path: '/advertising/',
    title: 'Advertising Disclosure',
    seo: pageSEO(
      '/advertising/',
      'Advertising Disclosure | NoCharge',
      'Standard display banners are served by Adsterra inside sandboxed frames; AdSense and H5 Games Ads remain dormant. Quiet Setup may contain direct Amazon Associates links with qualifying-purchase disclosures; no non-Amazon affiliate program is active.',
      true,
    ),
  },
  {
    path: '/privacy/',
    title: 'Privacy',
    seo: pageSEO('/privacy/', 'Privacy | NoCharge', 'Privacy information for the NoCharge website: local browser preferences, game and tool activity, consent-gated analytics, Adsterra banners, optional Amazon Associates links in Quiet Setup, external services, and the limited accessibility-barrier reporting address.', true),
  },
  {
    path: '/terms/',
    title: 'Terms',
    seo: pageSEO('/terms/', 'Terms of Use | NoCharge', 'Terms for the NoCharge browser Arcade, local HTML5 Experience, client-side utilities, Quiet Setup articles with optional Amazon Associates links, third-party display banners, and external release links; app policies are separate.', true),
  },
] as const;

const appLegalPages: PrerenderPage[] = APP_LEGAL_SLUGS.flatMap((slug) =>
  (['privacy', 'terms'] as const).map((kind: AppLegalKind) => {
    const record = getAppLegalRecord(slug)!;
    const documentTitle = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service';
    const path = `/${kind}/${slug}/`;
    const sourceProvided = record.status === 'source-provided' && Boolean(record.policies?.[kind]?.length);
    const description = sourceProvided
      ? `Publisher-supplied ${kind === 'privacy' ? 'privacy policy' : 'terms of service'} for ${record.appName}; the publisher source is identified on the page.`
      : `Publisher draft for ${record.appName}. The supplied source is marked incomplete, so this page does not present it as a final ${kind === 'privacy' ? 'privacy policy' : 'terms of service'}.`;
    return {
      path,
      title: `${record.appName} ${documentTitle}`,
      seo: pageSEO(path, `${documentTitle} — ${record.appName} | NoCharge`, description, sourceProvided),
    };
  }),
);

/** Studio shell pages (docs/studio/architecture.md §1, §2.5): the /studio/ entry
 *  route is indexable and canonical, so query/user-state variants resolve to it;
 *  the Color Studio hub stays noindex until it passes 12 webReady sheets, and
 *  artwork pages remain dynamic-only until that threshold. */
export const studioPages: PrerenderPage[] = [
  {
    path: '/studio/',
    title: 'NoCharge Studio',
    // Dedicated Color Studio social card. The og:image/twitter:image swap is
    // prerendered (scripts/prerender.mjs), so link unfurls see this card without
    // client-side hydration.
    // TODO: `public/og/color-studio.png` is not committed yet. Wire the card
    // only with a real 1200x630 PNG at that path — do not commit a placeholder
    // binary. Verify with `node scripts/generate-studio-og.mjs --check`; see
    // docs/studio/architecture.md §2.6.
    seo: {
      ...pageSEO('/studio/', 'NoCharge Studio | NoCharge', 'NoCharge Studio is a quiet, browser-local coloring desk. Color line-art sheets in your browser with saves that stay on your device — no account and no uploads.', true),
      ogImage: new URL('/og/color-studio.png', SITE_URL).toString(),
      ogImageAlt: 'NoCharge Color Studio — color line-art sheets right in your browser',
    },
  },
  {
    path: '/studio/color-studio/',
    title: 'Color Studio',
    seo: pageSEO('/studio/color-studio/', 'Color Studio | NoCharge', 'Color Studio sheets are colored right in the browser and saved on your device, with PDF download and shareable links.', STUDIO_HUB_INDEXABLE),
  },
];

/* Artwork pages prerender only once the hub is indexable (>=12 webReady
   sheets, architecture.md §2.5); below that they stay dynamic-only and the
   artwork-path SEO branch below serves noindex,follow. */
export const studioArtworkPages: PrerenderPage[] = STUDIO_HUB_INDEXABLE
  ? STUDIO_ARTWORKS
      .filter((artwork) => artwork.webReady)
      .map((artwork) => ({
        path: studioArtworkPath(artwork.slug),
        title: artwork.title,
        seo: {
          ...pageSEO(studioArtworkPath(artwork.slug), `${artwork.title} — Color Studio | NoCharge`, `Color ${artwork.title} in the browser with Color Studio. Saves stay on your device, finished sheets download as a PDF.`, true),
          ogImage: new URL(`/studio/art/${artwork.slug}/og.png`, SITE_URL).toString(),
          ogImageAlt: `${artwork.title} line-art sheet from NoCharge Color Studio`,
        },
      }))
  : [];

import { NOT_FOUND_SEO } from './seo/notFoundSeo';
export { NOT_FOUND_SEO };

export function normalizePath(pathname: string): string {
  const pathOnly = pathname.split(/[?#]/, 1)[0] || '/';
  if (pathOnly === '/') return '/';
  return `/${pathOnly.split('/').filter(Boolean).join('/')}/`;
}

export interface PrerenderPage {
  path: string;
  title: string;
  seo: PageSEO;
}

export const articlePrerenderPages: PrerenderPage[] = articlesCatalog.map((article) => {
  const canonical = new URL(article.path, SITE_URL).toString();
  const webpageId = `${canonical}#webpage`;
  const articleId = `${canonical}#article`;
  const image = article.image ? new URL(article.image, SITE_URL).toString() : undefined;
  return {
    path: article.path,
    title: article.title,
    seo: {
      ...pageSEO(article.path, article.seoTitle, article.description, true, {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': webpageId,
          url: canonical,
          name: article.title,
          description: article.description,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_WEBSITE_ID },
          mainEntity: { '@id': articleId },
        },
        {
          '@type': 'Article',
          '@id': articleId,
          headline: article.title,
          description: article.description,
          url: canonical,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          articleSection: article.category,
          inLanguage: 'en',
          mainEntityOfPage: { '@id': webpageId },
          isPartOf: { '@id': SITE_WEBSITE_ID },
          author: organizationReference(),
          publisher: organizationReference(),
          ...(image ? { image } : {}),
        },
      ],
      }),
      ...(image ? { ogImage: image, ogImageAlt: `${article.title} — NoCharge Articles` } : {}),
    },
  };
});

export const editorialHubPages: PrerenderPage[] = [
  {
    path: '/articles/',
    title: 'Articles',
    seo: pageSEO('/articles/', articlesHubMeta.seoTitle, articlesHubMeta.description, true, {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${new URL('/articles/', SITE_URL).toString()}#collection`,
      name: articlesHubMeta.title,
      url: new URL('/articles/', SITE_URL).toString(),
      description: articlesHubMeta.description,
      isPartOf: { '@id': SITE_WEBSITE_ID },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: articlesCatalog.length,
        itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: articlesCatalog.map((article, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Article',
            headline: article.title,
            description: article.description,
            url: new URL(article.path, SITE_URL).toString(),
          },
        })),
      },
    }),
  },
  {
    path: '/setup/',
    title: 'Quiet Setup',
    seo: pageSEO('/setup/', setupHubMeta.seoTitle, setupHubMeta.description, true, {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${new URL('/setup/', SITE_URL).toString()}#collection`,
      name: setupHubMeta.title,
      url: new URL('/setup/', SITE_URL).toString(),
      description: setupHubMeta.description,
      isPartOf: { '@id': SITE_WEBSITE_ID },
      numberOfItems: setupArticleCatalog.length,
    }),
  },
];

export const publishedStorefrontPages: PrerenderPage[] = getPublishedStorefronts().map((brand) => {
  const path = `/shop/${brand.slug}/`;
  return {
    path,
    title: brand.brandName,
    seo: {
      title: brand.seoTitle,
      description: brand.seoDescription,
      robots: 'index,follow',
      canonical: new URL(path, SITE_URL).toString(),
    },
  };
});

function contentStructuredData(entry: PublishedCatalogEntry, canonical: string): Record<string, unknown> {
  if (entry.kind === 'guide') {
    const webpageId = `${canonical}#webpage`;
    const articleId = `${canonical}#article`;
    const faq = entry.faq ?? [];
    const guideImage = (entry as { image?: string | null }).image;
    const image = guideImage ? new URL(guideImage, SITE_URL).toString() : undefined;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        ...(faq.length ? [{
          '@type': 'FAQPage',
          '@id': `${canonical}#faq`,
          url: canonical,
          isPartOf: { '@id': webpageId },
          mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
        }] : []),
        {
          '@type': 'WebPage',
          '@id': webpageId,
          url: canonical,
          name: entry.title,
          description: entry.summary,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_WEBSITE_ID },
          mainEntity: { '@id': articleId },
        },
        {
          '@type': 'Article',
          '@id': articleId,
          headline: entry.title,
          description: entry.summary,
          url: canonical,
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          articleSection: entry.category,
          keywords: entry.tags,
          inLanguage: 'en',
          mainEntityOfPage: { '@id': webpageId },
          isPartOf: { '@id': SITE_WEBSITE_ID },
          author: organizationReference(),
          publisher: organizationReference(),
          ...(image ? { image } : {}),
        },
      ],
    };
  }

  if (entry.kind === 'tool') {
    const webpageId = `${canonical}#webpage`;
    const applicationId = `${canonical}#application`;
    const faqId = `${canonical}#faq`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': webpageId,
          url: canonical,
          name: entry.title,
          description: entry.summary,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_WEBSITE_ID },
          mainEntity: { '@id': applicationId },
        },
        {
          '@type': 'WebApplication',
          '@id': applicationId,
          name: entry.title,
          description: entry.summary,
          applicationCategory: entry.category,
          operatingSystem: 'Any (Web Browser)',
          browserRequirements: 'Requires HTML5 and JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          embedUrl: `${canonical}embed/`,
          url: canonical,
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          keywords: entry.tags,
          inLanguage: 'en',
          mainEntityOfPage: { '@id': webpageId },
          isPartOf: { '@id': SITE_WEBSITE_ID },
        },
        {
          '@type': 'FAQPage',
          '@id': faqId,
          url: canonical,
          isPartOf: { '@id': webpageId },
          mainEntity: entry.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    };
  }

  if (entry.kind === 'experience') {
    const webpageId = `${canonical}#webpage`;
    const applicationId = `${canonical}#application`;
    const faqId = `${canonical}#faq`;
    const editorial = entry.presentation === 'editorial-mini-site';
    const showcase = entry.presentation === 'showcase';
    const localGame = ['barn-road-chronicles', 'shattered-foil', 'yearglass-sanctuary'].includes(entry.slug);
    const androidApp = editorial || showcase && Boolean(entry.googlePlayUrl);
    const schemaType = experienceSchemaTypes(entry);
    const trailerUrls = (entry.youtubeTrailers ?? []).map((trailer) => `https://youtu.be/${trailer.videoId}`);
    const sameAs = [entry.googlePlayUrl, entry.itchIoUrl, entry.facebookUrl, ...trailerUrls].filter((value): value is string => Boolean(value));
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': webpageId,
          url: canonical,
          name: entry.title,
          description: entry.summary,
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_WEBSITE_ID },
          mainEntity: { '@id': applicationId },
        },
        {
          '@type': schemaType,
          '@id': applicationId,
          name: entry.title,
          ...(entry.alternateNames?.length ? { alternateName: [...entry.alternateNames] } : {}),
          description: entry.summary,
          applicationCategory: experienceApplicationCategory(entry),
          operatingSystem: androidApp ? 'Android' : 'Any (Web Browser)',
          ...(!androidApp ? { browserRequirements: 'Requires HTML5 and JavaScript', isAccessibleForFree: true } : {}),
          ...(schemaType.includes('VideoGame') ? { genre: entry.category } : {}),
          url: canonical,
          ...(sameAs.length ? { sameAs } : {}),
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          keywords: [...entry.tags],
          featureList: [...entry.documentation.keyFeatures],
          inLanguage: 'en',
          mainEntityOfPage: { '@id': webpageId },
          isPartOf: { '@id': SITE_WEBSITE_ID },
          ...(editorial || showcase || localGame
            ? {
                publisher: {
                  '@type': 'Organization',
                  '@id': `${SITE_HOME_URL}#ittybittybites`,
                  name: 'ITTYBITTYBITES',
                  url: `${SITE_URL}/experiences/`,
                  sameAs: ['https://ittybittybites.itch.io/'],
                },
              }
            : { creator: organizationReference() }),
        },
        {
          '@type': 'FAQPage',
          '@id': faqId,
          url: canonical,
          isPartOf: { '@id': webpageId },
          mainEntity: entry.documentation.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    };
  }

  if (entry.kind === 'printable') {
    const webpageId = `${canonical}#webpage`;
    const creativeWorkId = `${canonical}#creativework`;
    const printableTopicForEntry = getPublishedPrintableTopics().find(topic => topic.entries.some(sheet => sheet.id === entry.id));
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': webpageId,
          url: canonical,
          name: entry.title,
          description: entry.summary,
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          inLanguage: 'en',
          isPartOf: { '@id': SITE_WEBSITE_ID },
          mainEntity: { '@id': creativeWorkId },
        },
        {
          '@type': 'CreativeWork',
          '@id': creativeWorkId,
          name: entry.title,
          description: entry.summary,
          url: canonical,
          genre: entry.category,
          keywords: [...entry.tags],
          datePublished: entry.publishedAt,
          dateModified: entry.updatedAt,
          inLanguage: 'en',
          encodingFormat: 'text/html',
          isAccessibleForFree: true,
          creator: organizationReference(),
          mainEntityOfPage: { '@id': webpageId },
          isPartOf: { '@id': SITE_WEBSITE_ID },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonical}#breadcrumb`,
          // Same trail the sheet renders in PageIntro: Home, Printables, category, topic, sheet.
          ...breadcrumbListSchema([
            { label: 'Printables', href: '/printables/' },
            { label: entry.category, href: getPrintableCategoryPath(entry.category) },
            ...(printableTopicForEntry ? [{ label: printableTopicForEntry.name, href: getPrintableTopicPath(printableTopicForEntry.slug) }] : []),
            { label: entry.title, href: `/printables/${entry.slug}/` },
          ], { includeHome: true, canonical, siteUrl: SITE_URL }),
        },
      ],
    };
  }

  // Preserve the existing Arcade structured-data contract.
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: entry.title,
    description: entry.seo.description,
    applicationCategory: entry.category,
    operatingSystem: 'Any (Web Browser)',
    browserRequirements: 'Requires HTML5 and JavaScript',
    genre: entry.category,
    url: canonical,
    isAccessibleForFree: true,
  };
}

export const publishedContentPages: PrerenderPage[] = getPublishedEntries(contentRegistry).map((entry) => {
  const path = getContentPath(entry);
  const canonical = new URL(path, SITE_URL).toString();
  const guideImage = (entry as { image?: string | null }).image;
  const ogImage = guideImage ? new URL(guideImage, SITE_URL).toString() : undefined;
  return {
    path,
    title: entry.title,
    seo: {
      title: entry.seo.title,
      description: entry.seo.description,
      robots: 'index,follow',
      canonical,
      structuredData: contentStructuredData(entry, canonical),
      ...(ogImage ? { ogImage, ogImageAlt: `${entry.title} — NoCharge Guides` } : {}),
    },
  };
});

export const printableTopicPages: PrerenderPage[] = getPublishedPrintableTopics().map(topic => {
  const path = getPrintableTopicPath(topic.slug);
  const title = `${topic.name}: ${topic.entries.length} printable ${topic.entries.length === 1 ? 'sheet' : 'sheets'} | NoCharge`;
  const description = topic.slug === LEVEL_DESIGN_TOPIC_SLUG
    ? 'Plan a level on paper with free Letter and A4 sheets: beat charts, top-down and isometric grids, encounter arenas, puzzle chains and playtest logs.'
    : `Browse ${topic.entries.length} ${topic.name.toLowerCase()} printable ${topic.entries.length === 1 ? 'sheet' : 'sheets'} with clear instructions and answer guides where useful. Print on Letter or A4, with no account or upload.`;
  return { path, title, seo: pageSEO(path, title, description, true, {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: topic.name,
    url: new URL(path, SITE_URL).toString(), description, inLanguage: 'en',
    // Positions and names come from the shared sanitizer, so a missing category
    // record drops that crumb instead of emitting an unnamed position.
    breadcrumb: breadcrumbListSchema([
      { label: 'Printables', href: '/printables/' },
      { label: getPrintableCategories().find(category => category.slug === topic.collection)?.name, href: `/printables/categories/${topic.collection}/` },
      { label: topic.name, href: path },
    ], { includeHome: false, canonical: new URL(path, SITE_URL).toString(), siteUrl: SITE_URL }),
    mainEntity: { '@type': 'ItemList', numberOfItems: topic.entries.length,
      itemListElement: topic.entries.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, url: new URL(getContentPath(entry), SITE_URL).toString(), name: entry.title })) },
  }) };
});

export const printableCategoryPages: PrerenderPage[] = getPrintableCategories().map((category) => {
  const path = category.path;
  const canonical = new URL(path, SITE_URL).toString();
  const title = `${category.name} printables | NoCharge`;
  const description = `Browse ${category.entries.length} browser-ready printable ${category.entries.length === 1 ? 'sheet' : 'sheets'} in ${category.name}. Choose US Letter or A4, then print or save a clean PDF from your browser.`;
  return {
    path,
    title,
    seo: pageSEO(path, title, description, true, {
      '@context': 'https://schema.org',
      '@graph': [{
        '@type': 'CollectionPage',
        '@id': `${canonical}#collection`,
        name: `${category.name} printables`,
        url: canonical,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/printables/#directory` },
        mainEntity: {
          '@type': 'ItemList',
          '@id': `${canonical}#published-sheets`,
          name: `${category.name} printable sheets`,
          numberOfItems: category.entries.length,
          itemListOrder: 'https://schema.org/ItemListUnordered',
          itemListElement: category.entries.map((entry, index) => {
            const itemUrl = new URL(getContentPath(entry), SITE_URL).toString();
            return {
              '@type': 'ListItem',
              position: index + 1,
              item: {
                '@type': 'CreativeWork',
                '@id': `${itemUrl}#creativework`,
                name: entry.title,
                description: entry.summary,
                url: itemUrl,
              },
            };
          }),
        },
      }],
    }),
  };
});

export const toolEmbedPages: PrerenderPage[] = getPublishedBySection('tools').map((entry) => {
  const canonicalPath = getContentPath(entry);
  const path = `${canonicalPath}embed/`;
  return {
    path,
    title: `${entry.title} embed | NoCharge`,
    seo: {
      title: `${entry.title} | NoCharge Tools`,
      description: `Interactive embedded view of ${entry.title}.`,
      robots: 'noindex,follow',
      canonical: new URL(canonicalPath, SITE_URL).toString(),
    },
  };
});

function quietSetupStructuredData(article: (typeof setupArticleCatalog)[number]): Record<string, unknown> {
  const canonical = new URL(article.path, SITE_URL).toString();
  const webpageId = `${canonical}#webpage`;
  const articleId = `${canonical}#article`;
  const breadcrumbId = `${canonical}#breadcrumb`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': webpageId,
        url: canonical,
        name: article.title,
        description: article.description,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        inLanguage: 'en',
        isPartOf: { '@id': SITE_WEBSITE_ID },
        mainEntity: { '@id': articleId },
        breadcrumb: { '@id': breadcrumbId },
      },
      {
        '@type': 'Article',
        '@id': articleId,
        headline: article.title,
        description: article.description,
        url: canonical,
        image: new URL(article.image, SITE_URL).toString(),
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        articleSection: article.topic,
        inLanguage: 'en',
        mainEntityOfPage: { '@id': webpageId },
        isPartOf: { '@id': SITE_WEBSITE_ID },
        author: organizationReference(),
        publisher: organizationReference(),
      },
      {
        '@id': breadcrumbId,
        ...breadcrumbListSchema([
          { label: 'Home', href: '/' },
          { label: 'Quiet Setup', href: '/setup/' },
          { label: article.title, href: article.path },
        ], { includeHome: false, canonical, siteUrl: SITE_URL }),
      },
    ],
  };
}

export const quietSetupPages: PrerenderPage[] = setupArticleCatalog.map((article) => ({
  path: article.path,
  title: article.title,
  seo: {
    ...pageSEO(article.path, article.seoTitle, article.description, true, quietSetupStructuredData(article)),
    ogImage: new URL(article.image, SITE_URL).toString(),
    ogImageAlt: `${article.title} — NoCharge Quiet Setup`,
  },
}));

function arcadeCategorySEO(path: string): PageSEO | undefined {
  const match = normalizePath(path).match(/^\/arcade\/categories\/([^/]+)\/$/);
  if (!match) return undefined;
  const slug = match[1];
  const rawCategory = resolveCategory(slug, getPublishedBySection('arcade').map(entry => entry.category));
  const category = rawCategory ? categoryLabel(rawCategory) : undefined;
  if (!category) return undefined;
  return pageSEO(path, `${category} games | NoCharge Arcade`, `Published browser games in the ${category} category.`, false);
}


/**
 * Alias documents. A shared, non-canonical address still renders a real HTML
 * document on static hosting: it is `noindex,follow`, points `rel="canonical"`
 * at the published record, and carries an inline redirect that runs before the
 * app mounts. It is never added to the sitemap and never becomes a detail route.
 */
export const contentAliasPages: PrerenderPage[] = contentAliases.map((alias) => {
  const target = canonicalDetailPath(alias);
  const targetUrl = new URL(target, SITE_URL).toString();
  return {
    path: alias.aliasPath,
    title: `Moved to ${target}`,
    seo: {
      title: 'Moved | NoCharge',
      description: `This address has moved permanently to ${targetUrl}.`,
      robots: 'noindex,follow',
      canonical: targetUrl,
      redirectTo: target,
    },
  };
});

export { localizedPageSEO };

export function getPageSEO(pathname: string): PageSEO {
  const { locale, basePath } = stripLocalePrefix(pathname);
  if (locale !== 'en' && isPhase3LocalizedPath(basePath)) {
    return localizedPageSEO(getPageSEO(basePath), locale, basePath);
  }
  const normalized = normalizePath(pathname);
  const staticPage = sitePages.find((page) => page.path === normalized);
  if (staticPage) return staticPage.seo;

  const editorialPage = [...editorialHubPages, ...articlePrerenderPages].find((page) => page.path === normalized);
  if (editorialPage) return editorialPage.seo;

  const appLegalPage = appLegalPages.find((page) => page.path === normalized);
  if (appLegalPage) return appLegalPage.seo;

  const studioPage = [...studioPages, ...studioArtworkPages].find((page) => page.path === normalized);
  if (studioPage) return studioPage.seo;
  if (/^\/studio\/color-studio\/art\/[^/]+\/$/u.test(normalized)) {
    return {
      title: 'Color Studio | NoCharge',
      description: 'Color Studio sheets are colored right in the browser and saved on your device.',
      robots: 'noindex,follow',
      canonical: new URL(normalized, SITE_URL).toString(),
    };
  }

  const contentPage = publishedContentPages.find((page) => page.path === normalized);
  if (contentPage) return contentPage.seo;

  const printableCategoryPage = [...printableCategoryPages, ...printableTopicPages].find((page) => page.path === normalized);
  if (printableCategoryPage) return printableCategoryPage.seo;

  const aliasPage = contentAliasPages.find((page) => page.path === normalized);
  if (aliasPage) return aliasPage.seo;

  const toolEmbedPage = toolEmbedPages.find((page) => page.path === normalized);
  if (toolEmbedPage) return toolEmbedPage.seo;

  const setupPage = quietSetupPages.find((page) => page.path === normalized);
  if (setupPage) return setupPage.seo;

  const categoryPage = arcadeCategorySEO(normalized);
  if (categoryPage) return categoryPage;

  const storefrontMatch = normalized.match(/^\/shop\/([^/]+)\/$/);
  if (storefrontMatch) {
    const brand = getStorefrontBySlug(storefrontMatch[1]);
    if (brand && brand.status === 'published') {
      return publishedStorefrontPages.find((page) => page.path === normalized)?.seo ?? {
        title: `${brand.brandName} | NoCharge Shop`,
        description: 'This brand storefront page is being prepared.',
        robots: 'noindex,follow',
      };
    }
  }
  return NOT_FOUND_SEO;
}

export const prerenderPages: PrerenderPage[] = [
  ...sitePages.map((page) => ({ path: page.path, title: page.title, seo: page.seo })),
  ...editorialHubPages,
  ...articlePrerenderPages,
  ...appLegalPages,
  ...studioPages,
  ...studioArtworkPages,
  ...publishedContentPages,
  ...printableCategoryPages,
  ...printableTopicPages,
  ...toolEmbedPages,
  ...quietSetupPages,
  ...publishedStorefrontPages,
];
export const prerenderPaths = prerenderPages.map((page) => page.path);
export const indexablePaths = prerenderPages.filter((page) => page.seo.robots === 'index,follow').map((page) => page.path);
