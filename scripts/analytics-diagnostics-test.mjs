import assert from 'node:assert/strict';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const analytics = await vite.ssrLoadModule('/src/integrations/analytics.ts');
  const listeners = {};
  globalThis.window = {
    location: { origin: 'https://example.test', pathname: '/arcade/last-token/', href: 'https://example.test/arcade/last-token/?secret=alice#private' },
    innerWidth: 375, innerHeight: 812,
    addEventListener: (name, handler) => { listeners[name] = handler; },
  };
  globalThis.location = { hostname: 'example.test' };
  globalThis.document = { title: 'Test', cookie: '', querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild() {} } };
  const diagnostics = await vite.ssrLoadModule('/src/integrations/diagnostics.ts');
  diagnostics.installDiagnostics(); diagnostics.installDiagnostics();
  assert.deepEqual(Object.keys(listeners).sort(), ['error', 'unhandledrejection']);
  listeners.error({ message: 'alice secret' });
  assert.equal(window.dataLayer, undefined, 'denied events never queue');
  analytics.syncAnalyticsConsent(true);
  const initial = window.dataLayer.map(x => Array.from(x));
  const config = initial.find(x => x[0] === 'config')[2];
  assert.equal(config.page_location, 'https://example.test/arcade/last-token/');
  analytics.trackPageView('/arcade/last-token/?secret=alice#private', 'Test');
  analytics.trackPageView('/arcade/last-token/?another=private', 'Test');
  analytics.trackDiagnostic('game_start');
  listeners.error({ message: 'alice secret', error: new Error('alice') });
  listeners.unhandledrejection({ reason: 'alice secret' });
  diagnostics.captureDiagnostic('render');
  let entries = window.dataLayer.map(x => Array.from(x));
  assert.equal(entries.filter(x => x[1] === 'page_view').length, 1);
  const page = entries.find(x => x[1] === 'page_view')[2];
  assert.equal(page.page_path, '/arcade/last-token/');
  assert.equal(page.page_location, 'https://example.test/arcade/last-token/');
  const events = entries.filter(x => ['game_start', 'game_error'].includes(x[1]));
  assert.equal(events.length, 4);
  assert.deepEqual(events.slice(1).map(x => x[2].error_category), ['runtime', 'promise', 'render']);
  assert.ok(events.every(x => x[2].game_id === 'last-token' && x[2].viewport_width === 'under_400'));
  assert.ok(!JSON.stringify(entries).includes('alice') && !JSON.stringify(entries).includes('private'));
  assert.equal(analytics.diagnosticRoute('/es/arcade/last-token/').gameId, 'last-token');
  window.location.pathname = '/arcade/user-secret/';
  analytics.trackDiagnostic('game_start');
  diagnostics.captureDiagnostic('runtime');
  entries = window.dataLayer.map(x => Array.from(x));
  assert.equal(entries.filter(x => x[1] === 'game_start').length, 1);
  assert.equal(entries.at(-1)[1], 'site_error');
  assert.ok(!JSON.stringify(entries).includes('user-secret'));
  analytics.syncAnalyticsConsent(false);
  const before = window.dataLayer.length;
  listeners.error({ message: 'declined' });
  analytics.trackDiagnostic('game_complete');
  assert.equal(window.dataLayer.length, before, 'declined events are not queued');
  console.log('Analytics diagnostics tests passed.');
} finally {
  delete globalThis.window; delete globalThis.document; delete globalThis.location;
  await vite.close();
}
