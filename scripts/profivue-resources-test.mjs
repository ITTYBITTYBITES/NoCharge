import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
try {
  const registry = await vite.ssrLoadModule('/src/content/registry.ts');
  const guide = registry.getPublishedBySlug('guides', 'reseller-profit-fees-margin-and-sourcing-checklist');
  const app = registry.getPublishedBySlug('experiences', 'profivue');
  assert.ok(guide && app);
  assert.deepEqual(registry.getRelatedEntries(app).map(entry => entry.id), [guide.id]);
  assert.deepEqual(registry.getRelatedEntries(guide).map(entry => entry.id), [app.id]);
  const html = await readFile('dist/guides/reseller-profit-fees-margin-and-sourcing-checklist/index.html', 'utf8');
  const overview = await readFile('dist/experiences/profivue/index.html', 'utf8');
  for (const anchor of ['build-a-reusable-resale-cost-checklist', 'work-through-one-fictional-resale-example', 'compare-break-even-price-with-a-sourcing-ceiling']) {
    assert.ok(html.includes(`id="${anchor}"`));
    assert.ok(overview.includes(`/guides/${guide.slug}/#${anchor}`));
  }
  // Independent arithmetic for the clearly fictional model in the guide.
  const net = 50 * (1 - 0.12) - 18 - 6 - 1 - 0.30;
  const rounded = value => Number(value.toFixed(2));
  assert.equal(rounded(net), 18.70);
  assert.equal(rounded((18 + 6 + 1 + 0.30) / 0.88), 28.75);
  assert.equal(rounded(50 * 0.88 - 6 - 1 - 0.30 - 15), 21.70);
  for (const value of ['$18.70', '$28.75', '$21.70', '37.4%', '103.9%', '74.8%']) assert.ok(html.includes(value), `worked example includes ${value}`);
  assert.match(html, /fictional charges/);
  assert.match(html, /does not reproduce or verify/);
  assert.match(html, /denominator/);
  console.log('ProfiVue website resources passed: published guide, reciprocal discovery, checklist anchors, independent worked arithmetic and explicit scope limits.');
} finally { await vite.close(); }
