import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { theaterSeries, getTheaterChannelMetadata } = await vite.ssrLoadModule('/src/content/coosJointTheater.ts');
  const { ClickToLoadYouTubeTrailer } = await vite.ssrLoadModule('/src/components/ClickToLoadYouTubeTrailer.tsx');
  const { pageRouteIdForPath } = await vite.ssrLoadModule('/src/App.tsx');
  const site = await vite.ssrLoadModule('/src/site.ts');
  const path = '/experiences/coosjoint/theater/';
  const html = await readFile('dist/experiences/coosjoint/theater/index.html', 'utf8');
  assert.equal(pageRouteIdForPath(path), 'coosTheater');
  assert(site.indexablePaths.includes(path));
  // Privacy gate: no iframe and no remote asset is requested before a click. The
  // only nocookie reference in the initial HTML is the declarative `embedUrl` in
  // the VideoObject JSON-LD, which requests nothing by itself.
  assert.doesNotMatch(html, /<iframe|ytimg\.com|youtube\.com\//iu);
  assert(!html.includes('bNMkbd4iv-g'));
  assert.equal(new Set(theaterSeries.map((s) => s.slug)).size, theaterSeries.length);
  const episodes = theaterSeries.flatMap((series) => series.episodes);
  assert.equal(new Set(episodes.map((e) => e.youtubeVideoId)).size, episodes.length);
  assert.equal(episodes.length, 18, 'the theater lists all 18 verified animated shorts');
  assert.equal(new Set(episodes.map((e) => e.posterImage)).size, episodes.length, 'every episode references a unique local poster');
  for (const episode of episodes) {
    assert.match(episode.posterImage, /^\/images\/coosjoint\/theater\/[\w-]+\.(?:png|jpg|jpeg|webp)$/u, `${episode.id} uses a local theater poster path`);
    assert((await stat(`public${episode.posterImage}`)).size > 0, 'poster asset exists');
    assert(html.includes(`src="${episode.posterImage}"`), 'poster is prerendered');
    assert.ok(!/https?:\/\//u.test(episode.posterImage), `${episode.id} poster is not a remote URL`);
  }
  for (const series of theaterSeries) {
    assert(html.includes(`id="series-${series.slug}"`));
    for (const episode of series.episodes) {
      assert.match(episode.youtubeVideoId, /^[\w-]{11}$/);
      assert(html.includes(`data-youtube-video-id="${episode.youtubeVideoId}"`));
    }
  }
  const graph = site.getPageSEO(path).structuredData['@graph'];
  assert.equal(graph.filter((x) => x['@type'] === 'CreativeWorkSeries').length, theaterSeries.length);
  const videos = graph.filter((x) => x['@type'] === 'VideoObject');
  assert.equal(videos.length, episodes.length);
  assert(graph.some((x) => x['@type'] === 'FAQPage'));
  // Video indexing fields: the poster is the local WebP, the player is the
  // nocookie embed, the page anchor owns the video, and the watch page is sameAs.
  for (const [index, episode] of episodes.entries()) {
    const video = videos[index];
    assert.equal(video.thumbnailUrl, `https://nocharge.net${episode.posterImage}`, `${episode.id} thumbnail reuses the local poster`);
    assert.equal(video.embedUrl, `https://www.youtube-nocookie.com/embed/${episode.youtubeVideoId}`, `${episode.id} embedUrl points at the nocookie player`);
    assert.equal(video.sameAs, `https://youtu.be/${episode.youtubeVideoId}`, `${episode.id} sameAs records the watch page`);
    assert.equal(video.url, `https://nocharge.net${path}#${video['@id'].split('#')[1]}`, `${episode.id} url is the on-page anchor that owns it`);
    assert.equal(video.uploadDate, episode.publishDate, `${episode.id} never invents an upload date`);
    assert.equal(video.duration, episode.duration, `${episode.id} never invents a runtime`);
  }
  // Backfilled channel metadata: every mapped short now carries the verified
  // date and runtime, the sitemap agrees, and no episode invents scene prose.
  for (const episode of episodes) {
    const metadata = getTheaterChannelMetadata(episode.youtubeVideoId);
    assert.ok(metadata, `${episode.id} (${episode.youtubeVideoId}) has verified channel metadata`);
    assert.match(metadata.uploadDate, /^\d{4}-\d{2}-\d{2}$/u, `${episode.id} upload date is a channel date`);
    assert.match(metadata.duration, /^PT\d+S$/u, `${episode.id} runtime is ISO 8601`);
    assert.equal(episode.publishDate, metadata.uploadDate, `${episode.id} carries the verified publish date`);
    assert.equal(episode.duration, metadata.duration, `${episode.id} carries the verified runtime`);
  }
  const dateCounts = episodes.reduce((counts, episode) => {
    counts.set(episode.publishDate, (counts.get(episode.publishDate) ?? 0) + 1);
    return counts;
  }, new Map());
  assert.deepEqual([...dateCounts.entries()].sort(),
    [['2026-11-22', 6], ['2026-11-24', 3], ['2026-11-25', 1], ['2026-11-28', 1], ['2026-11-29', 7]],
    'the verified publish dates keep their exact arc distribution');
  // Quirks: the one empty channel description, and the title that stays local.
  const midnightDelivery = episodes.find((episode) => episode.youtubeVideoId === 'eH9UyWRxDhM');
  assert.equal(midnightDelivery?.channelDescription, null, 'Midnight Delivery records the empty channel description explicitly');
  assert.match(midnightDelivery?.synopsis ?? '', /^The channel lists this animated short as/u, 'the empty description keeps the factual catalog line, not invented scene text');
  assert.equal(midnightDelivery?.keyBeats.length, 0, 'the empty description adds no invented beats');
  assert.equal(getTheaterChannelMetadata('eH9UyWRxDhM').channelDescription, null, 'the metadata map keeps the empty description distinct from unverified');
  assert.equal(episodes.filter((episode) => episode.channelDescription === null).length, 1, 'only the one short records a published-nothing description');
  const leftoverRoast = episodes.find((episode) => episode.youtubeVideoId === 'VSkMBIo0HSs');
  assert.equal(leftoverRoast?.title, 'Thanksgiving Special: Leftover Roast', 'the Leftover Roast display title is unchanged');
  assert.equal(getTheaterChannelMetadata('VSkMBIo0HSs').uploadDate, '2026-11-22', 'Leftover Roast stays mapped by ID');
  assert.equal(getTheaterChannelMetadata('not-a-real-id'), undefined, 'an unmapped video ID has no metadata');
  assert.doesNotMatch(html, /shortDescription|channelDescription/u, 'the raw channel fields never leak into the page');
  assert.equal((html.match(/youtube-nocookie\.com/gu) ?? []).length, episodes.length, 'the only nocookie reference in the initial HTML is one embedUrl per episode');
  assert.doesNotMatch(html, /autoplay/u, 'no player is pre-armed in the initial HTML');
  // The video sitemap is built from the same verified list.
  const videoSitemap = await readFile('dist/video-sitemap.xml', 'utf8');
  assert.match(videoSitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:video="http:\/\/www\.google\.com\/schemas\/sitemap-video\/1\.1">/u);
  assert.equal((videoSitemap.match(/<url>/gu) ?? []).length, 1, 'the theater page is the single video sitemap entry');
  assert.ok(videoSitemap.includes(`<loc>https://nocharge.net${path}</loc>`), 'the video sitemap locates the theater page');
  assert.equal((videoSitemap.match(/<video:video>/gu) ?? []).length, episodes.length, 'every verified short has one video entry');
  for (const episode of episodes) {
    assert.ok(videoSitemap.includes(`<video:player_loc>https://www.youtube-nocookie.com/embed/${episode.youtubeVideoId}</video:player_loc>`), `${episode.id} player_loc uses the nocookie player`);
    assert.ok(videoSitemap.includes(`<video:thumbnail_loc>https://nocharge.net${episode.posterImage}</video:thumbnail_loc>`), `${episode.id} thumbnail_loc reuses the local poster`);
    assert.ok(videoSitemap.includes(`<video:title>${episode.title}</video:title>`), `${episode.id} title is carried into the sitemap`);
  }
  // Every verified runtime and publish date reaches the sitemap, in episode order.
  const verifiedSeconds = episodes.map((episode) => /^PT(?:([\d]+)S)$/u.exec(episode.duration ?? '')?.[1]).filter(Boolean);
  assert.equal(verifiedSeconds.length, episodes.length, 'every episode has a verified runtime');
  assert.deepEqual((videoSitemap.match(/<video:duration>(\d+)<\/video:duration>/gu) ?? []),
    verifiedSeconds.map((seconds) => `<video:duration>${seconds}</video:duration>`),
    'the sitemap carries exactly the verified runtimes');
  assert.deepEqual((videoSitemap.match(/<video:publication_date>([^<]+)<\/video:publication_date>/gu) ?? []),
    episodes.map((episode) => `<video:publication_date>${episode.publishDate}T00:00:00+00:00</video:publication_date>`),
    'the sitemap normalizes each verified date to UTC midnight in episode order');
  assert.doesNotMatch(videoSitemap, /<video:publication_date>(?!\d{4}-\d{2}-\d{2}T00:00:00\+00:00)/u, 'no publication date carries an invented time of day');
  const robotsTxt = await readFile('dist/robots.txt', 'utf8');
  assert.ok(robotsTxt.includes('Sitemap: https://nocharge.net/video-sitemap.xml'), 'robots.txt advertises the generated video sitemap');
  let tree;
  act(() => { tree = TestRenderer.create(React.createElement('div', null,
    ...episodes.slice(0, 2).map((e) => React.createElement(ClickToLoadYouTubeTrailer, { key: e.id, title: e.title, videoId: e.youtubeVideoId, experienceSlug: e.id, posterImage: e.posterImage, posterAlt: `${e.title} poster artwork` })))); });
  assert.equal(tree.root.findAllByType('iframe').length, 0);
  assert.equal(tree.root.findAllByType('img').length, 2);
  assert.equal(tree.root.findAllByType('img')[0].props.src, episodes[0].posterImage);
  assert.doesNotMatch(html, /youtube-trailer__eyebrow|youtube-trailer__note|youtube-trailer__play"/);
  const showcase = await readFile('dist/experiences/coosjoint/index.html', 'utf8');
  assert.match(showcase, /class="experience-showcase__cta" href="\/experiences\/coosjoint\/theater\/"/);
  const buttons = tree.root.findAllByType('button');
  assert.equal(buttons.length, 2);
  assert.equal(buttons[0].props['data-trailer-click-only'], 'true');
  act(() => buttons[1].props.onClick());
  const frames = tree.root.findAllByType('iframe');
  assert.equal(frames.length, 1);
  assert.equal(frames[0].props.src, `https://www.youtube-nocookie.com/embed/${episodes[1].youtubeVideoId}?autoplay=1&rel=0`);
  assert.equal(tree.root.findAllByType('button').length, 1);
  console.log(`Theater checks passed (${theaterSeries.length} series, ${episodes.length} unique episodes, click isolation and prerender privacy).`);
} finally { await vite.close(); }
