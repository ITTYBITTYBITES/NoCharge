import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const vite = await createServer({
  configFile: path.join(root, 'vite.config.ts'),
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const escapeHtml = (value = '') => value
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

try {
  const [{ render }, site, themes] = await Promise.all([
    vite.ssrLoadModule('/src/entry-server.tsx'),
    vite.ssrLoadModule('/src/site.ts'),
    vite.ssrLoadModule('/src/theme/holidayCalendar.ts'),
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

  const withSEO = (template, seo) => {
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

  // Permanent alias documents. They are written for static hosting compatibility
  // only: `noindex,follow`, canonical to the published record, inline redirect,
  // and deliberately excluded from site.prerenderPages so sitemap/ad inventory
  // keeps describing canonical pages alone.
  for (const aliasPage of site.contentAliasPages) {
    const html = withSEO(templateForRoute(aliasPage.path), aliasPage.seo).replace(
      '<!--app-html-->',
      await render(aliasPage.path),
    );
    const target = path.join(dist, ...aliasPage.path.split('/').filter(Boolean), 'index.html');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html, 'utf8');
    console.log(`  aliased ${aliasPage.path} -> ${aliasPage.seo.canonical}`);
  }

  for (const route of site.prerenderPages) {
    const html = withSEO(templateForRoute(route.path), route.seo).replace('<!--app-html-->', await render(route.path));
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
  const notFoundHtml = withSEO(templateForRoute('/__nocharge_not_found__/'), site.NOT_FOUND_SEO)
    .replace('<!--app-html-->', await render('/__nocharge_not_found__/'))
    .replace('</head>', `${canonicalizeScript}</head>`);
  await writeFile(path.join(dist, '404.html'), notFoundHtml, 'utf8');

  // Generate the public LLM directory from the same published registry as the pages.
  const [{ getToolGroups }, { getPrintableCategories }] = await Promise.all([
    vite.ssrLoadModule('/src/content/toolDiscovery.ts'),
    vite.ssrLoadModule('/src/content/printableDiscovery.ts'),
  ]);
  const llmsBase = await readFile(path.join(root, 'public/llms.txt'), 'utf8');
  const toolDirectory = getToolGroups().map((group) =>
    `### ${group.category}\n\n${group.description}\n\n${group.entries.map((tool) => `- [${tool.title}](https://nocharge.net/tools/${tool.slug}/): ${tool.summary}`).join('\n')}`
  ).join('\n\n');
  const printableDirectory = getPrintableCategories().map((category) =>
    `### [${category.name}](https://nocharge.net${category.path})\n\n${category.entries.map((entry) => `- [${entry.title}](https://nocharge.net/printables/${entry.slug}/): ${entry.summary}`).join('\n')}`
  ).join('\n\n');
  await writeFile(
    path.join(dist, 'llms.txt'),
    `${llmsBase.trimEnd()}\n\n## Browser Tools by Category\n\n${toolDirectory}\n\n## Printables by Category\n\n${printableDirectory}\n`,
    'utf8',
  );

  const urls = site.indexablePaths
    .map((route) => `  <url><loc>${escapeHtml(new URL(route, site.SITE_URL).toString())}</loc></url>`)
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  await writeFile(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');
  console.log(`  generated sitemap.xml (${site.indexablePaths.length} indexable URL${site.indexablePaths.length === 1 ? '' : 's'})`);
} finally {
  await vite.close();
}
