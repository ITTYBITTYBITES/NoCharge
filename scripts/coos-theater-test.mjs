import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { theaterSeries } = await vite.ssrLoadModule('/src/content/coosJointTheater.ts');
  const { ClickToLoadYouTubeTrailer } = await vite.ssrLoadModule('/src/components/ClickToLoadYouTubeTrailer.tsx');
  const { pageRouteIdForPath } = await vite.ssrLoadModule('/src/App.tsx');
  const site = await vite.ssrLoadModule('/src/site.ts');
  const path = '/experiences/coosjoint/theater/';
  const html = await readFile('dist/experiences/coosjoint/theater/index.html', 'utf8');
  assert.equal(pageRouteIdForPath(path), 'coosTheater');
  assert(site.indexablePaths.includes(path));
  assert.doesNotMatch(html, /<iframe|youtube(?:-nocookie)?\.com|ytimg\.com/i);
  assert(!html.includes('bNMkbd4iv-g'));
  assert.equal(new Set(theaterSeries.map((s) => s.slug)).size, theaterSeries.length);
  const episodes = theaterSeries.flatMap((series) => series.episodes);
  assert.equal(new Set(episodes.map((e) => e.youtubeVideoId)).size, episodes.length);
  for (const series of theaterSeries) {
    assert(html.includes(`id="series-${series.slug}"`));
    for (const episode of series.episodes) {
      assert.match(episode.youtubeVideoId, /^[\w-]{11}$/);
      assert(html.includes(`data-youtube-video-id="${episode.youtubeVideoId}"`));
    }
  }
  const graph = site.getPageSEO(path).structuredData['@graph'];
  assert.equal(graph.filter((x) => x['@type'] === 'CreativeWorkSeries').length, theaterSeries.length);
  assert.equal(graph.filter((x) => x['@type'] === 'VideoObject').length, episodes.length);
  assert(graph.some((x) => x['@type'] === 'FAQPage'));
  let tree;
  act(() => { tree = TestRenderer.create(React.createElement('div', null,
    ...episodes.slice(0, 2).map((e) => React.createElement(ClickToLoadYouTubeTrailer, { key: e.id, title: e.title, videoId: e.youtubeVideoId, experienceSlug: e.id })))); });
  assert.equal(tree.root.findAllByType('iframe').length, 0);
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
