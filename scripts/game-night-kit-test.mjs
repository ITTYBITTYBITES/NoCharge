import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { gameNightKit: kit } = await vite.ssrLoadModule('/src/content/gameNightKit.ts');
  const r = await vite.ssrLoadModule('/src/content/registry.ts');
  const links = kit.sections.flatMap(section => section.links);
  assert.equal(kit.sections.length, 4);
  for (const link of links) {
    const entry = r.getPublishedEntries().find(entry => r.getContentPath(entry) === link.path);
    assert.ok(entry || link.path === '/printables/categories/tabletop-game-night/' || link.path === '/printables/holiday/', link.path);
    assert.ok(!link.path.startsWith('/experiences/'));
  }
  for (const slug of ['dots-and-boxes','four-in-a-row','checkers','mancala','reversi','gomoku','nine-mens-morris','last-token','pass-the-picture']) assert.ok(links.some(link => link.path === `/arcade/${slug}/`));
  assert.equal(links.filter(link => link.path === '/tools/tournament-bracket/').length, 2, 'one existing tool supplies both bracket and group modes');
  const html = await readFile('dist/guides/game-night-kit/index.html', 'utf8');
  for (const link of links) assert.ok(html.includes(`href="${link.path}"`), link.label);
  assert.ok(!html.includes('href="/experiences/coosjoint/"'), 'no Experience promotions in family kit');
  console.log('PASS Game Night Kit: four steps, existing canonical assets, nine same-device games, bracket/group modes, no Experience promotions');
} finally { await vite.close(); }
