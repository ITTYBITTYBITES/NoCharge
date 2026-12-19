import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
const loader = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { getPublishedPrintableTopics, getPrintableTopicPath } = await loader.ssrLoadModule('/src/content/printableTopics.ts');
  const { getPageSEO } = await loader.ssrLoadModule('/src/site.ts');
  const plan = JSON.parse(readFileSync('docs/printables/production-plan.json', 'utf8'));
  const topics = getPublishedPrintableTopics();
  assert.ok(topics.length > 0, 'the published topic directory is non-empty');
  assert.equal(topics.length, plan.categories.length, 'every planned printable leaf has a published topic route');
  assert.deepEqual([...topics.map(topic => topic.slug)].sort(), plan.categories.map(category => category.slug).sort());
  assert.equal(new Set(topics.map(topic => topic.slug)).size, topics.length, 'printable topic slugs are unique');
  const hub = readFileSync('dist/printables/index.html', 'utf8');
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  for (const topic of topics) {
    const path = getPrintableTopicPath(topic.slug);
    assert.ok(hub.includes(`href="${path}"`), `${path}: native hub link`);
    assert.ok(sitemap.includes(`https://nocharge.net${path}`), `${path}: indexed`);
    assert.equal(getPageSEO(path).robots, 'index,follow');
    const html = readFileSync(`dist${path}index.html`, 'utf8');
    assert.ok(html.includes(`data-printable-topic="${topic.slug}"`));
    assert.ok(html.includes(`rel="canonical" href="https://nocharge.net${path}"`));
    assert.ok(html.includes('BreadcrumbList'), `${path}: breadcrumb schema`);
    for (const entry of topic.entries) {
      assert.ok(html.includes(`href="/printables/${entry.slug}/"`), `${path}: static sheet link ${entry.slug}`);
      assert.ok(readFileSync(`dist/printables/${entry.slug}/index.html`, 'utf8').includes('data-printable-sheet'));
    }
  }
  const featuredHtml = hub.slice(hub.indexOf('<section class="printables-featured"'), hub.indexOf('<section class="section-spacing"'));
  assert.equal((featuredHtml.match(/<article class="catalog-card printable-sheet-card(?: printable-sheet-card--preview)?"/gu) ?? []).length, 6);
  assert.ok(hub.includes('/printables/pixel-sail-color-by-number/'), 'unassigned legacy sheet remains discoverable');
  console.log(`PASS all ${topics.length} topic routes: native hub/sheet links, static content, canonical, sitemap, breadcrumbs and six featured sheets.`);
} finally { await loader.close(); }
