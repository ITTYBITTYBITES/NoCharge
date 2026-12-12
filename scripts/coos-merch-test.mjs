import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const site = await vite.ssrLoadModule('/src/site.ts');
  const { pageRouteIdForPath } = await vite.ssrLoadModule('/src/App.tsx');
  assert.equal(pageRouteIdForPath('/coos-joint-shop/'), 'coosShop');
  assert.ok(site.indexablePaths.includes('/coos-joint-shop/'));
  let externalLinks = 0; let noticeLinks = 0;
  for (const page of site.prerenderPages) {
    const file = `dist${page.path === '/' ? '/' : page.path}index.html`;
    const html = await readFile(file, 'utf8');
    const external = [...html.matchAll(/<a\b[^>]*href="https:\/\/coosjoint\.printful\.me\/"[^>]*>/gu)];
    if (external.length) assert.equal(page.path, '/coos-joint-shop/', 'only notice links to Printful');
    externalLinks += external.length;
    const internal = [...html.matchAll(/<a\b[^>]*href="\/coos-joint-shop\/"[^>]*>/gu)];
    if (internal.length) assert.equal(page.path, '/experiences/coosjoint/', 'notice is linked only from the experience');
    noticeLinks += internal.length;
  }
  assert.equal(externalLinks, 1);
  assert.equal(noticeLinks, 2);
  const html = await readFile('dist/coos-joint-shop/index.html', 'utf8');
  const article = html.match(/<article\b[^>]*data-coos-merch-notice[^>]*>([\s\S]*?)<\/article>/u)?.[1];
  assert.ok(article);
  assert.doesNotMatch(article, /\b(?:sponsored|current|legacy|old|archive|transition)\b/iu);
  assert.doesNotMatch(article, /<iframe|<script|\$\d|data-ad-slot/iu);
  assert.equal((article.match(/<img\b/gu) ?? []).length, 1, 'one collection image, no product grid');
  assert.match(article, /collection-1280\.webp/);
  assert.match(article, /United States only/);
  assert.match(article, /made to order/);
  assert.doesNotMatch(article.replace(/<[^>]+>/gu, ''), /Printful|\btest\b/iu, 'customer copy names the collection, not the provider or a test');
  assert.doesNotMatch(html.match(/<title>(.*?)<\/title>/u)?.[1] ?? '', /Printful|\btest\b/iu);
  assert.match(html, /CollectionPage/);
  assert.doesNotMatch(html, /"@type":"(?:Product|Offer|AggregateRating)"/u);
  assert.match(article, /Collection questions/);
  assert.match(article, /crewnecks/);
  const links = [...article.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gu)];
  assert.equal(links.length, 2);
  for (const link of links) assert.match(link[2], /US shipping only/u);
  assert.match(links[0][1], /target="_blank"/u);
  assert.match(links[0][1], /rel="noopener noreferrer"/u);
  assert.match(links[1][1], /href="\/experiences\/coosjoint\/"/u);
  assert.doesNotMatch(article, /http-equiv|window\.location|onclick=/iu);
  console.log('Coo’s Joint merch contracts passed: prerender/sitemap, exact two-hop links, no nav/storefront/tracking additions, US-only copy and new-tab plain anchor.');
} finally { await vite.close(); }
