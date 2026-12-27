import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const [registry, topics] = await Promise.all([vite.ssrLoadModule('/src/content/registry.ts'), vite.ssrLoadModule('/src/content/printableTopics.ts')]);
  const bytes = await readFile('dist/llms.txt');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert.match(text, /^# NoCharge\n\n> .+/u);
  assert.equal((text.match(/^# /gmu) || []).length, 1);
  for (const section of ['Arcade', 'App Experiences', 'Tools', 'Guides', 'Printables topics', 'Printable kits']) assert.ok(text.includes(`## ${section}\n`));
  const links = [...text.matchAll(/\]\(([^)]+)\)/gu)].map(match => match[1]);
  assert.ok(links.length > 100);
  for (const link of links) {
    const url = new URL(link);
    assert.equal(url.origin, 'https://nocharge.net');
    assert.ok(!url.search && !url.hash, link);
    await access(`dist${url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname}`);
  }
  for (const topic of topics.getPublishedPrintableTopics()) assert.ok(links.includes(`https://nocharge.net${topics.getPrintableTopicPath(topic.slug)}`));
  const entries = registry.getPublishedEntries(registry.contentRegistry);
  for (const entry of entries) {
    const route = registry.getContentPath(entry);
    if (entry.section !== 'printables') assert.ok(links.includes(`https://nocharge.net${route}`), route);
    if (!['arcade', 'tools', 'experiences', 'printables'].includes(entry.section)) continue;
    const html = await readFile(`dist${route}index.html`, 'utf8');
    const match = html.match(/<script id="structured-data" type="application\/ld\+json">([\s\S]*?)<\/script>/u);
    assert.ok(match, route);
    const schema = JSON.parse(match[1]);
    const nodes = schema['@graph'] ?? [schema];
    const hasType = (node, type) => [node['@type']].flat().includes(type);
    const type = entry.kind === 'arcade' ? 'VideoGame' : entry.kind === 'tool' ? 'WebApplication' : entry.kind === 'printable' ? 'CreativeWork' : entry.presentation === 'interactive-demo' ? 'WebApplication' : 'SoftwareApplication';
    const item = nodes.find(node => hasType(node, type));
    assert.ok(item && item.name && item.url === `https://nocharge.net${route}`, route);
    if (entry.kind === 'arcade' || entry.kind === 'tool' || entry.kind === 'experience' && entry.presentation === 'interactive-demo') {
      assert.equal(item.isAccessibleForFree, true, route);
      assert.equal(item.operatingSystem, 'Any (Web Browser)', route);
      assert.equal(item.browserRequirements, 'Requires HTML5 and JavaScript', route);
      assert.ok(item.applicationCategory, route);
    }
    if (entry.kind === 'arcade' || entry.kind === 'printable') assert.equal(item.genre, entry.category, route);
    if (entry.kind === 'printable') assert.equal(item.isAccessibleForFree, true, route);
    if (entry.kind === 'experience' && entry.presentation !== 'interactive-demo') assert.equal(item.operatingSystem, 'Android', route);
  }
  console.log(`AI discovery: ${links.length} canonical links and ${entries.length} published entries checked.`);
} finally { await vite.close(); }
