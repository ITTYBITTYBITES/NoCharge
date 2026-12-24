import { createServer } from 'vite';
const vite = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { getPrintableCategories } = await vite.ssrLoadModule('/src/content/printableDiscovery.ts');
  const cats = getPrintableCategories();
  for (const c of cats) console.log(String(c.entries.length).padStart(3), c.id, '|', c.name, '|', c.path);
  console.log('total', cats.reduce((n, c) => n + c.entries.length, 0));
} finally { await vite.close(); }
