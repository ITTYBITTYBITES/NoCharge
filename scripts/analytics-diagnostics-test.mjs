import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const analytics = await vite.ssrLoadModule('/src/integrations/analytics.ts');
  const listeners = {};
  globalThis.window = {
    location: { origin: 'https://example.test', pathname: '/arcade/last-token/', search: '?secret=alice#private', href: 'https://example.test/arcade/last-token/?secret=alice#private' },
    innerWidth: 375, innerHeight: 812,
    addEventListener: (name, handler) => { listeners[name] = handler; },
  };
  window.self = window;
  window.top = window;
  globalThis.location = { hostname: 'example.test' };
  globalThis.document = { title: 'Test', referrer: '', cookie: '', querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild() {} } };
  const diagnostics = await vite.ssrLoadModule('/src/integrations/diagnostics.ts');
  diagnostics.installDiagnostics(); diagnostics.installDiagnostics();
  assert.deepEqual(Object.keys(listeners).sort(), ['error', 'unhandledrejection']);
  listeners.error({ message: 'alice secret' });
  analytics.trackNoChargeEvent({ type: 'printable_print', item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' });
  assert.equal(window.dataLayer, undefined, 'unconsented diagnostics and custom events never create a dataLayer');

  analytics.syncAnalyticsConsent(true);
  assert.equal(typeof window.__NOCHARGE_ANALYTICS__?.track, 'function', 'consent sync registers the concrete GA4 adapter');
  analytics.trackToolEmbedLoad('sudoku-helper');
  assert.equal(window.dataLayer.filter(x => Array.from(x)[1] === 'tool_embed_load').length, 0, 'top-level non-embed pages emit no tool embed event');
  const initial = window.dataLayer.map(x => Array.from(x));
  const config = initial.find(x => x[0] === 'config')[2];
  assert.equal(config.page_location, 'https://example.test/arcade/last-token/');
  analytics.trackPageView('/arcade/last-token/?secret=alice#private', 'Test');
  analytics.trackPageView('/arcade/last-token/?another=private', 'Test');
  analytics.trackNoChargeEvent({ type: 'game_start', game_slug: 'last-token', mode: 'standard' });
  analytics.trackNoChargeEvent({ type: 'game_level_complete', game_slug: 'last-token', mode: 'standard', level: 3 });
  analytics.trackNoChargeEvent({ type: 'game_complete', game_slug: 'last-token', mode: 'standard' });
  analytics.trackNoChargeEvent({ type: 'game_over', game_slug: 'last-token', mode: 'practice' });
  analytics.trackNoChargeEvent({ type: 'printable_print', item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' });
  analytics.trackNoChargeEvent({ type: 'printable_download', item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' });
  analytics.trackNoChargeEvent({ type: 'tool_run', tool_name: 'json-workbench', action: 'format' });
  analytics.trackNoChargeEvent({ type: 'printable_print', item_id: 'printable-space-word-search', printable_slug: 'space-word-search?secret=alice', category: 'Words & Language', locale: 'en' });
  analytics.trackNoChargeEvent({ type: 'tool_run', tool_name: 'json-workbench', action: 'format?secret=alice' });
  analytics.trackNoChargeEvent({ type: 'tool_run', tool_name: 'json-workbench' });
  diagnostics.captureDiagnostic('render');
  listeners.error({ message: 'alice secret', error: new Error('alice') });
  listeners.unhandledrejection({ reason: 'alice secret' });

  let entries = window.dataLayer.map(x => Array.from(x));
  const events = entries.filter(x => x[0] === 'event');
  assert.equal(events.filter(x => x[1] === 'page_view').length, 1, 'manual page views dedupe the same path without sending query/hash');
  const page = events.find(x => x[1] === 'page_view')[2];
  assert.equal(page.page_path, '/arcade/last-token/');
  assert.equal(page.page_location, 'https://example.test/arcade/last-token/');
  assert.equal(page.page_referrer, '');

  const eventByName = (name) => events.filter(x => x[1] === name).map(x => x[2]);
  assert.deepEqual(eventByName('game_start'), [{ game_slug: 'last-token', mode: 'standard' }]);
  assert.deepEqual(eventByName('game_level_complete'), [{ game_slug: 'last-token', mode: 'standard', level: 3 }]);
  assert.deepEqual(eventByName('game_complete'), [{ game_slug: 'last-token', mode: 'standard' }]);
  assert.deepEqual(eventByName('game_over'), [{ game_slug: 'last-token', mode: 'practice' }]);
  assert.deepEqual(eventByName('printable_print'), [{ item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' }]);
  assert.deepEqual(eventByName('printable_download'), [{ item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' }]);
  assert.deepEqual(eventByName('tool_run'), [
    { tool_name: 'json-workbench', action: 'format' },
    { tool_name: 'json-workbench' },
  ], 'unsafe actions are dropped while a valid mode-less tool run remains safe');
  assert.ok(!JSON.stringify(entries).includes('alice') && !JSON.stringify(entries).includes('private'));

  const errors = eventByName('game_error');
  assert.equal(errors.length, 3);
  assert.deepEqual(errors.map(x => x.error_category).sort(), ['promise', 'render', 'runtime']);
  assert.ok(errors.every(x => x.game_id === 'last-token' && x.viewport_width === 'under_400'));

  window.location.pathname = '/tools/sudoku-helper/embed/';
  window.location.search = '?embed=1&secret=alice';
  document.referrer = 'https://Publisher.Example/embed/tool?token=alice#private';
  analytics.trackToolEmbedLoad('sudoku-helper');
  analytics.trackToolEmbedLoad('sudoku-helper');
  entries = window.dataLayer.map(x => Array.from(x));
  let embedEvents = entries.filter(x => x[1] === 'tool_embed_load');
  assert.equal(embedEvents.length, 1, 'the explicit embed query emits one event per page path');
  assert.deepEqual(embedEvents[0][2], { tool_slug: 'sudoku-helper', embed_host: 'publisher.example' });
  assert.ok(!JSON.stringify(embedEvents).includes('alice') && !JSON.stringify(embedEvents).includes('private'));

  window.location.pathname = '/tools/contrast-checker/embed/';
  window.location.search = '';
  document.referrer = 'not a valid URL';
  Object.defineProperty(window, 'top', { configurable: true, get() { throw new Error('cross-origin frame access'); } });
  analytics.trackToolEmbedLoad('contrast-checker?token=alice');
  analytics.trackToolEmbedLoad('contrast-checker?token=alice');
  entries = window.dataLayer.map(x => Array.from(x));
  embedEvents = entries.filter(x => x[1] === 'tool_embed_load');
  assert.equal(embedEvents.length, 2, 'a cross-origin frame-check exception still detects the embed and deduplicates it');
  assert.deepEqual(embedEvents[1][2], { tool_slug: 'unknown', embed_host: 'unknown' }, 'unsafe slugs and referrers fall back to safe values');
  assert.ok(!JSON.stringify(embedEvents).includes('alice') && !JSON.stringify(embedEvents).includes('token'));

  Object.defineProperty(window, 'top', { configurable: true, writable: true, value: window });
  window.location.pathname = '/tools/word-counter/';
  window.location.search = '?embed=1';
  document.referrer = 'https://another.example/page';
  analytics.trackToolEmbedLoad('word-counter');
  entries = window.dataLayer.map(x => Array.from(x));
  embedEvents = entries.filter(x => x[1] === 'tool_embed_load');
  assert.equal(embedEvents.length, 3, 'embed=1 is honored even outside a frame');
  assert.deepEqual(embedEvents[2][2], { tool_slug: 'word-counter', embed_host: 'another.example' });

  assert.equal(analytics.diagnosticRoute('/es/arcade/last-token/').gameId, 'last-token');
  window.location.pathname = '/arcade/user-secret/';
  analytics.trackNoChargeEvent({ type: 'game_start', game_slug: 'user-secret?name=alice', mode: 'standard' });
  diagnostics.captureDiagnostic('runtime');
  entries = window.dataLayer.map(x => Array.from(x));
  assert.equal(entries.filter(x => x[1] === 'game_start').length, 1, 'unsafe game identifiers are discarded');
  assert.equal(entries.at(-1)[1], 'site_error');
  assert.ok(!JSON.stringify(entries).includes('user-secret'));

  analytics.syncAnalyticsConsent(false);
  const eventCountBeforeDecline = window.dataLayer.filter(x => Array.from(x)[0] === 'event').length;
  analytics.trackNoChargeEvent({ type: 'game_complete', game_slug: 'last-token', mode: 'standard' });
  window.__NOCHARGE_ANALYTICS__?.track({ type: 'printable_print', item_id: 'printable-space-word-search', printable_slug: 'space-word-search', category: 'Words & Language', locale: 'en' });
  analytics.trackNoChargeEvent({ type: 'tool_run', tool_name: 'json-workbench', action: 'format' });
  analytics.trackToolEmbedLoad('session-planner');
  listeners.error({ message: 'declined' });
  analytics.trackDiagnostic('game_error');
  assert.equal(window.dataLayer.filter(x => Array.from(x)[0] === 'event').length, eventCountBeforeDecline, 'declined events, including direct adapter calls, are never queued');
  delete globalThis.window;
  analytics.trackNoChargeEvent({ type: 'tool_run', tool_name: 'session-planner' });
  console.log('Analytics adapter tests passed: central consent gate, snake_case events, safe params, path/embed dedupe, and diagnostic redaction.');
} finally {
  delete globalThis.window; delete globalThis.document; delete globalThis.location;
  await vite.close();
}
