import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';


const PHASE3_PATHS = ['/', '/arcade/', '/tools/', '/about/', '/advertising/', '/privacy/', '/terms/'];
const PHASE3_LOCALES = ['en', 'es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it'];
const ORIGIN = 'https://nocharge.net';

function stripLocale(routePath) {
  for (const loc of ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    if (routePath === `/${loc}/`) return { locale: loc, basePath: '/' };
    if (routePath.startsWith(`/${loc}/`)) return { locale: loc, basePath: routePath.slice(loc.length + 1) };
  }
  return { locale: 'en', basePath: routePath };
}

function localizedUrl(basePath, loc) {
  if (loc === 'en') return `${ORIGIN}${basePath}`;
  return basePath === '/' ? `${ORIGIN}/${loc}/` : `${ORIGIN}/${loc}${basePath}`;
}

function buildHreflangTags(basePath) {
  if (!PHASE3_PATHS.includes(basePath)) return '';
  const tags = PHASE3_LOCALES.map(
    (loc) => `<link rel="alternate" hreflang="${loc}" href="${escapeHtml(localizedUrl(basePath, loc))}" />`
  );
  tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(localizedUrl(basePath, 'en'))}" />`);
  return tags.join('\n    ');
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

/** Registry-derived inventory bullets for public/llms-full.txt. Replaces the hand-typed counts. */
function registryInventoryLines({ entries, categories, topics, kits, prerenderedRoutes, sitemapUrls, articles, setup, studioBullet }) {
  const count = (kind) => entries.filter((entry) => entry.kind === kind).length;
  const total = entries.length;
  const kitSheets = kits.reduce((sum, kit) => sum + kit.sheets.length, 0);
  return [
    `- **${total} published registry details:** ${count('arcade')} Arcade games, ${count('experience')} App Experiences, ${count('tool')} Tools, ${count('guide')} Guides, and ${count('printable')} Printables.`,
    `- Printables are grouped into ${categories.length} collections and ${topics.length} topics. ${kits.length} curated kits place ${kitSheets} sheet links beside their companion guides or collections.`,
    `- Each of the **${count('arcade')} Arcade games** has a decorative inline SVG card preview; all **${count('tool')} Tools** have an approved registry-backed icon.`,
    `- **${prerenderedRoutes} prerender route records** are in the base route inventory.`,
    `- The sitemap lists **${sitemapUrls} canonical URLs**, including localized URLs for the seven non-English locales.`,
    `- ${studioBullet}`,
    `- Articles (${articles} details) and Quiet Setup (${setup} details) are separate editorial catalogs and are not included in the ${total} registry-detail total.`,
  ].join('\n');
}

const escapeHtml = (value = '') => value
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

try {
  const [{ render }, site, themes, adPreconnect] = await Promise.all([
    vite.ssrLoadModule('/src/entry-server.tsx'),
    vite.ssrLoadModule('/src/site.ts'),
    vite.ssrLoadModule('/src/theme/holidayCalendar.ts'),
    vite.ssrLoadModule('/src/lib/adPreconnect.ts'),
  ]);
  const calendarJson = JSON.stringify(themes.holidayCalendar)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
  const baseTemplate = (await readFile(path.join(dist, 'index.html'), 'utf8'))
    .replaceAll('__NOCHARGE_HOLIDAY_CALENDAR_JSON__', calendarJson);
  if (baseTemplate.includes('__NOCHARGE_HOLIDAY_CALENDAR_JSON__')) {
    throw new Error('Holiday calendar JSON was not embedded in the HTML template.');
  }

  const templateForRoute = (routePath) => {
    const template = baseTemplate.replace('__NOCHARGE_PRERENDER_PATH__', escapeHtml(routePath));
    if (template.includes('__NOCHARGE_PRERENDER_PATH__')) {
      throw new Error(`Prerender route marker was not replaced for ${routePath}.`);
    }
    return template;
  };

  const withSEO = (template, seo, routePath = seo.canonical?.replace('https://nocharge.net', '') || '/') => {
    const jsonLd = seo.structuredData
      ? JSON.stringify(seo.structuredData).split('<').join(String.fromCharCode(92) + 'u003c')
      : '';
    let html = template
      .replaceAll('__SEO_TITLE__', escapeHtml(seo.title))
      .replaceAll('__SEO_DESCRIPTION__', escapeHtml(seo.description))
      .replaceAll('__SEO_ROBOTS__', escapeHtml(seo.robots))
      .replaceAll('__OG_TITLE__', escapeHtml(seo.title))
      .replaceAll('__OG_DESCRIPTION__', escapeHtml(seo.description))
      .replaceAll('__OG_URL__', escapeHtml(seo.canonical ?? ''))
      .replaceAll('__SEO_JSONLD__', jsonLd);

    if (!seo.structuredData) {
      html = html.replace('<script id="structured-data" type="application/ld+json"></script>', '');
    }
    if (seo.ogImage) {
      // Per-page social card: swap the site-wide og:image and twitter:image for this page's own image.
      html = html
        .replace(/<meta property="og:image" content="[^"]*" \/>/u, `<meta property="og:image" content="${escapeHtml(seo.ogImage)}" />`)
        .replace(/<meta name="twitter:image" content="[^"]*" \/>/u, `<meta name="twitter:image" content="${escapeHtml(seo.ogImage)}" />`)
        .replace(/<meta property="og:image:alt" content="[^"]*" \/>/u, `<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt ?? '')}" />`);
      if (!/\.png(?:\?.*)?$/u.test(seo.ogImage)) {
        // The template's og:image:type/width/height describe the default PNG card;
        // drop them for other formats/sizes rather than mislabel this page's image.
        html = html.replace(/<meta property="og:image:(?:type|width|height)"[^>]*\s*\/>\n?/gu, '');
      }
    }
    const { locale: routeLocale, basePath: routeBasePath } = stripLocale(routePath);
    if (routeLocale !== 'en') {
      html = html.replace(/<html\s+lang="en"/u, `<html lang="${routeLocale}" data-locale="${routeLocale}"`);
    }
    const hreflangTags = buildHreflangTags(routeBasePath);
    if (hreflangTags) {
      html = html.replace('</head>', `    ${hreflangTags}\n  </head>`);
    }
    if (seo.canonical) {
      html = html.replace(
        '<link rel="canonical" href="__SEO_CANONICAL__" />',
        `<link rel="canonical" href="${escapeHtml(seo.canonical)}" />`,
      );
    } else {
      html = html.replace('<link rel="canonical" href="__SEO_CANONICAL__" />', '');
    }
    if (seo.redirectTo) {
      // Permanent one-hop alias: keep the query/hash a visitor arrived with and
      // replace the history entry so the back button skips the alias document.
      const script = [
        '<script>',
        '(function(){var t=', JSON.stringify(seo.redirectTo).replaceAll('<', String.fromCharCode(92) + 'u003c'), ';',
        'window.location.replace(t+window.location.search+window.location.hash);})();',
        '</script>',
      ].join('');
      html = html.replace('</head>', `${script}</head>`);
    }
    return html;
  };

  // Ad connection hints are emitted only for documents that really render a
  // slot: ad-free Experience routes never receive them. The tags come from the
  // same module the client slot uses, so the host cannot drift.
  const adPreconnectTags = adPreconnect.adPreconnectHeadTags();
  const withAdPreconnect = (html) => (html.includes('data-ad-slot=')
    ? html.replace('</head>', `    ${adPreconnectTags}\n  </head>`)
    : html);

  // Localized canonical pages include crawlable content and translated chrome.
  for (const loc of ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    for (const basePath of PHASE3_PATHS) {
      const locPath = basePath === '/' ? `/${loc}/` : `/${loc}${basePath}`;
      const basePage = site.prerenderPages.find((p) => p.path === basePath);
      if (!basePage) continue;
      const locSeo = site.localizedPageSEO(basePage.seo, loc, basePath);
      const html = withAdPreconnect(withSEO(templateForRoute(locPath), locSeo, locPath).replace('<!--app-html-->', await render(locPath)));
      const outputDir = path.join(dist, locPath.slice(1));
      await mkdir(outputDir, { recursive: true });
      await writeFile(path.join(outputDir, 'index.html'), html, 'utf8');
      console.log(`  prerendered ${locPath}`);
    }
  }

  for (const aliasPage of site.contentAliasPages) {
    const html = withAdPreconnect(withSEO(templateForRoute(aliasPage.path), aliasPage.seo).replace(
      '<!--app-html-->',
      await render(aliasPage.path),
    ));
    const target = path.join(dist, ...aliasPage.path.split('/').filter(Boolean), 'index.html');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html, 'utf8');
    console.log(`  aliased ${aliasPage.path} -> ${aliasPage.seo.canonical}`);
  }

  for (const route of site.prerenderPages) {
    const html = withAdPreconnect(withSEO(templateForRoute(route.path), route.seo).replace('<!--app-html-->', await render(route.path)));
    const routeParts = route.path.split('/').filter(Boolean);
    const output = routeParts.length === 0
      ? path.join(dist, 'index.html')
      : path.join(dist, ...routeParts, 'index.html');
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, html, 'utf8');
    console.log(`  prerendered ${route.path}`);
  }

  // Static hosting serves this document for any unknown path. Canonical URLs
  // end with "/", so a shared address such as "/tools/tournament-bracket" can be
  // normalized before the app boots instead of being reported as not found.
  const canonicalRouteSet = new Set(site.prerenderPaths.map((route) => route.replace(/\/+$/u, '') || '/'));
  const canonicalizeScript = [
    '<script>',
    '(function(){',
    'var p=window.location.pathname;',
    'if(p.length>1&&p.charAt(p.length-1)==="/")return;',
    `var known=${JSON.stringify([...canonicalRouteSet].sort())};`,
    'var k="";',
    'for(var i=0;i<known.length;i++){if(known[i]===p){k=p;break;}}',
    'if(k){window.location.replace(k+"/"+window.location.search+window.location.hash);}',
    '})();',
    '</script>',
  ].join('');
  const notFoundHtml = withAdPreconnect(withSEO(templateForRoute('/__nocharge_not_found__/'), site.NOT_FOUND_SEO)
    .replace('<!--app-html-->', await render('/__nocharge_not_found__/')))
    .replace('</head>', `${canonicalizeScript}</head>`);
  await writeFile(path.join(dist, '404.html'), notFoundHtml, 'utf8');

  // Feeds are generated from the same published data and canonical SEO as the
  // prerenderer. No runtime endpoint, tracking parameters, or user data involved.
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const topicModule = await vite.ssrLoadModule('/src/content/printableTopics.ts');
  const entries = registry.getPublishedEntries(registry.contentRegistry);
  const pages = site.prerenderPages.filter(page => page.seo.robots === 'index,follow' && page.seo.canonical);
  const topics = topicModule.getPublishedPrintableTopics();
  const image = `${ORIGIN}/og-nocharge.png`;
  const catalog = [
    ...entries.filter(entry => ['arcade', 'experiences', 'tools'].includes(entry.section)).map(entry => ({
      type: entry.section, title: entry.title, description: entry.summary, category: entry.category,
      url: new URL(registry.getContentPath(entry), ORIGIN).href, image,
    })),
    ...topics.map(topic => ({
      type: 'printables', title: topic.name, category: topic.collection,
      description: site.printableTopicPages.find(page => page.path === topicModule.getPrintableTopicPath(topic.slug)).seo.description,
      url: new URL(topicModule.getPrintableTopicPath(topic.slug), ORIGIN).href, image,
    })),
  ];
  const rss = (title, description, feedUrl, items) => `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n<title>${escapeHtml(title)}</title><link>${ORIGIN}/</link><description>${escapeHtml(description)}</description><atom:link href="${escapeHtml(feedUrl)}" rel="self" type="application/rss+xml" />\n${items.map(page => `<item><title>${escapeHtml(page.seo.title)}</title><link>${escapeHtml(page.seo.canonical)}</link><guid isPermaLink="true">${escapeHtml(page.seo.canonical)}</guid><description>${escapeHtml(page.seo.description)}</description></item>`).join('\n')}\n</channel></rss>\n`;
  await mkdir(path.join(dist, 'feeds'), { recursive: true });
  await mkdir(path.join(dist, 'printables'), { recursive: true });
  await writeFile(path.join(dist, 'feed.xml'), rss('NoCharge', 'Games, experiences, tools, guides and printables.', `${ORIGIN}/feed.xml`, pages));
  await writeFile(path.join(dist, 'printables/rss.xml'), rss('NoCharge Printables', 'Browser-ready printable activities and topics.', `${ORIGIN}/printables/rss.xml`, pages.filter(page => page.path.startsWith('/printables/'))));
  await writeFile(path.join(dist, 'feeds/catalog.json'), JSON.stringify({ version: 1, title: 'NoCharge catalog', home_page_url: `${ORIGIN}/`, items: catalog }, null, 2) + '\n');

  // Generate the public LLM directory from the same published registry as the pages.
  const kitModule = await vite.ssrLoadModule('/src/content/printableKits.ts');
  const printableKits = kitModule.getPrintableKits();
  // Color Studio hub line, derived from the studio index so the GEO files stay
  // truthful as sheets are promoted: the hub is indexable now; artwork routes
  // join the sitemap only at the indexable-sheet threshold.
  const studioModule = await vite.ssrLoadModule('/src/studio/data/studioHubIndex.ts');
  const studioDescription = 'Free browser stained-glass coloring studio: fill printable line-art sheets on screen with classic, crayon, and colored-pencil style palettes, then save, share, or print the finished art.';
  const studioBullet = `Color Studio (${ORIGIN}/studio/) is the indexable hub for browser stained-glass coloring sheets; individual artwork routes are ${studioModule.STUDIO_HUB_INDEXABLE ? 'indexable' : `excluded from the sitemap below the ${studioModule.STUDIO_HUB_MIN_INDEXABLE_SHEETS}-sheet threshold`} (currently ${studioModule.STUDIO_WEBREADY_COUNT} web-ready sheets).`;
  const [{ getPrintableCategories }, { getPublishedPrintableTopics, getPrintableTopicPath }] = await Promise.all([
    vite.ssrLoadModule('/src/content/printableDiscovery.ts'),
    vite.ssrLoadModule('/src/content/printableTopics.ts'),
  ]);
  const teacherDirectory = getPublishedPrintableTopics().map(topic => `- [${topic.name}](https://nocharge.net${getPrintableTopicPath(topic.slug)}): ${topic.entries.length} printable activities.`).join('\n');
  const cleanLine = value => value.replace(/\s+/gu, ' ').trim().replace(/[\[\]]/gu, '');
  const entryLines = section => entries.filter(entry => entry.section === section).map(entry =>
    `- [${cleanLine(entry.title)}](${new URL(registry.getContentPath(entry), ORIGIN).href}): ${cleanLine(entry.summary)}`
  ).join('\n');
  const topicLines = topics.map(topic => `- [${cleanLine(topic.name)}](${new URL(topicModule.getPrintableTopicPath(topic.slug), ORIGIN).href}): ${topic.entries.length} printable ${topic.entries.length === 1 ? 'sheet' : 'sheets'}.`).join('\n');
  const printableDirectory = `## Teacher activity categories\n\n${teacherDirectory}\n\n` + getPrintableCategories().map((category) =>
    `### [${category.name}](https://nocharge.net${category.path})\n\n${category.entries.map((entry) => `- [${entry.title}](https://nocharge.net/printables/${entry.slug}/): ${entry.summary}`).join('\n')}`
  ).join('\n\n');
  const llms = [
    '# NoCharge',
    '> NoCharge is a free, account-free browser arcade, interactive experiences hub, client-side tools portal, and printable activity library. Some Experiences are product showcases rather than browser games.',
    `## Arcade\n\n${entryLines('arcade')}`,
    `## App Experiences\n\n${entryLines('experiences')}`,
    `## Tools\n\n${entryLines('tools')}`,
    `## Guides\n\n${entryLines('guides')}`,
    `## Printables topics\n\n${topicLines}`,
    `## Printable kits\n\n${printableKits.map((kit) => {
      const href = new URL(kit.collectionPath ?? (kit.guide ? registry.getContentPath(kit.guide) : `/printables/`), ORIGIN).href;
      const guide = kit.guide ? ` Companion guide: ${new URL(registry.getContentPath(kit.guide), ORIGIN).href}.` : '';
      return `- [${cleanLine(kit.title)} kit](${href}): ${kit.sheets.length} printable ${kit.sheets.length === 1 ? 'sheet' : 'sheets'}.${guide}`;
    }).join('\n')}`,
    `## Color Studio\n\n- [Color Studio](https://nocharge.net/studio/): ${studioDescription}`,
    '## More\n\n- [Full reference](https://nocharge.net/llms-full.txt): Extended product and platform details.\n- [Printables](https://nocharge.net/printables/): Browse printable activities.\n- [Privacy](https://nocharge.net/privacy/): Local storage, advertising and analytics information.',
  ].join('\n\n') + '\n';
  await writeFile(path.join(dist, 'llms.txt'), llms, 'utf8');

  const llmsFullBase = await readFile(path.join(root, 'public/llms-full.txt'), 'utf8');
  // Written after the sitemap below, once the canonical URL count is known.

  const allSitemapPaths = [...site.indexablePaths];
  for (const loc of ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    for (const basePath of PHASE3_PATHS) {
      allSitemapPaths.push(basePath === '/' ? `/${loc}/` : `/${loc}${basePath}`);
    }
  }
  const urls = allSitemapPaths
    .map((route) => {
      const url = new URL(route, site.SITE_URL).toString();
      const { basePath } = stripLocale(route);
      if (!PHASE3_PATHS.includes(basePath)) {
        return `  <url><loc>${escapeHtml(url)}</loc></url>`;
      }
      const xhtmlLinks = PHASE3_LOCALES.map(
        (loc) => `    <xhtml:link rel="alternate" hreflang="${loc}" href="${escapeHtml(localizedUrl(basePath, loc))}" />`
      ).concat([
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(localizedUrl(basePath, 'en'))}" />`
      ]).join('\n');
      return `  <url>\n    <loc>${escapeHtml(url)}</loc>\n${xhtmlLinks}\n  </url>`;
    })
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');
  console.log(`  generated sitemap.xml (${allSitemapPaths.length} indexable URL${allSitemapPaths.length === 1 ? '' : 's'})`);
  const articleCount = JSON.parse(await readFile(path.join(root, 'src/content/articlesCatalog.json'), 'utf8')).length;
  const setupCount = JSON.parse(await readFile(path.join(root, 'src/content/setupCatalog.json'), 'utf8')).length;
  const inventory = registryInventoryLines({
    entries,
    categories: getPrintableCategories(),
    topics,
    kits: printableKits,
    prerenderedRoutes: site.prerenderPages.length,
    sitemapUrls: allSitemapPaths.length,
    articles: articleCount,
    setup: setupCount,
    studioBullet,
  });
  if (!llmsFullBase.includes('{{REGISTRY_INVENTORY}}')) throw new Error('public/llms-full.txt must contain the {{REGISTRY_INVENTORY}} token');
  await writeFile(path.join(dist, 'llms-full.txt'), `${llmsFullBase.replace('{{REGISTRY_INVENTORY}}', inventory).trimEnd()}\n\n## Published Printables by Category\n\n${printableDirectory}\n`, 'utf8');

  // Video sitemap: one <url> for the theater page, one <video:video> per verified
  // short. It is generated from the same hand-checked list as the page, so an
  // unverified episode can never reach the sitemap on its own. Only the fields
  // the repository can prove are emitted: local poster, title, synopsis and the
  // privacy-preserving nocookie player.
  const { theaterSeries } = await vite.ssrLoadModule('/src/content/coosJointTheater.ts');
  const theaterRoute = '/experiences/coosjoint/theater/';
  // Convert only the ISO-8601 runtimes already verified in the source file; an
  // unparseable value is dropped rather than guessed.
  const isoDurationSeconds = (value) => {
    const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/u.exec(String(value ?? ''));
    if (!match) return null;
    const seconds = Number(match[1] ?? 0) * 86_400 + Number(match[2] ?? 0) * 3_600 + Number(match[3] ?? 0) * 60 + Number(match[4] ?? 0);
    return seconds >= 1 && seconds <= 28_800 ? seconds : null;
  };
  // Google wants a W3C datetime for <video:publication_date>. The channel data is
  // verified to the day only, so the date is normalized to UTC midnight rather
  // than inventing a time of day; the same convention is documented in
  // docs/THEATER-VIDEO-AUDIT.md.
  const publicationDate = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return null;
    return `${value}T00:00:00+00:00`;
  };
  const theaterVideos = theaterSeries.flatMap((series) => series.episodes.map((episode) => {
    const duration = isoDurationSeconds(episode.duration);
    const published = publicationDate(episode.publishDate);
    return [
      '    <video:video>',
      `      <video:thumbnail_loc>${escapeHtml(new URL(episode.posterImage, site.SITE_URL).href)}</video:thumbnail_loc>`,
      `      <video:title>${escapeHtml(episode.title)}</video:title>`,
      `      <video:description>${escapeHtml(episode.synopsis)}</video:description>`,
      `      <video:player_loc>${escapeHtml(`https://www.youtube-nocookie.com/embed/${episode.youtubeVideoId}`)}</video:player_loc>`,
      ...(duration ? [`      <video:duration>${duration}</video:duration>`] : []),
      ...(published ? [`      <video:publication_date>${published}</video:publication_date>`] : []),
      '    </video:video>',
    ].join('\n');
  }));
  if (theaterVideos.length) {
    const videoSitemap = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
      '  <url>',
      `    <loc>${escapeHtml(new URL(theaterRoute, site.SITE_URL).href)}</loc>`,
      ...theaterVideos,
      '  </url>',
      '</urlset>',
      '',
    ].join('\n');
    await writeFile(path.join(dist, 'video-sitemap.xml'), videoSitemap, 'utf8');
    console.log(`  generated video-sitemap.xml (${theaterVideos.length} verified theater short${theaterVideos.length === 1 ? '' : 's'})`);
  }
  for (const loc of ['es', 'zh-Hans', 'ko', 'pt-BR', 'hi', 'ru', 'it']) {
    const locDir = path.join(dist, loc);
    await mkdir(locDir, { recursive: true });
    const header = `# NoCharge (${loc})\n# Localized routes: ${PHASE3_PATHS.map((p) => localizedUrl(p, loc)).join(', ')}\n`;
    await writeFile(path.join(locDir, 'llms.txt'), header, 'utf8');
  }
} finally {
  await vite.close();
}
