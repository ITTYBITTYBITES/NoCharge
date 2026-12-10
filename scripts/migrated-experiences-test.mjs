import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
const v=await createServer({server:{middlewareMode:true},logLevel:'error',optimizeDeps:{noDiscovery:true}});
try{
 const r=await v.ssrLoadModule('/src/content/registry.ts');
 for(const slug of ['shattered-foil','yearglass-sanctuary']){
  const e=r.getPublishedBySlug('experiences',slug);assert.equal(e.kind,'experience');assert.equal(e.presentation,'interactive-demo');
  assert.equal(e.h5GamesAdsCandidate,undefined);assert.equal(e.appLegalSlug,undefined);
  const html=await readFile(`dist/experiences/${slug}/index.html`,'utf8');
  assert.ok(html.includes(`https://nocharge.net/experiences/${slug}/`));
  assert.ok(!html.includes('arcade-inline-banner-strip'));assert.ok(!html.includes('data-ad-slot='));
 }
 assert.deepEqual(r.validateContentRegistry(r.contentRegistry),[]);
 const base='src/modules/experiences/';
 const {SaveEngine}=await v.ssrLoadModule('/'+base+'yearglass/storage/SaveEngine.ts');
 const save=new SaveEngine();await save.open();await save.put('test',{value:1});assert.deepEqual(await save.get('test'),{value:1});await save.clear();assert.equal(await save.get('test'),null);save.close();
 const {GrowthSystem}=await v.ssrLoadModule('/'+base+'yearglass/simulation/GrowthSystem.ts');
 const growth=new GrowthSystem();assert.ok(growth); // module remains dependency-free in Node/SSR
 for(const name of ['ShatteredFoil.tsx','YearglassSanctuary.tsx','initShatteredFoil.js','yearglass/simulation/SimulationEngine.ts']){
  const source=await readFile(base+name,'utf8');
  assert.doesNotMatch(source,/useArcadeGameRuntime|ArcadeRuntimeProvider|nocharge-arcade-v1|nocharge:arcade-slice-v1|serviceWorker|caches\.delete/);
 }
 const {shatteredFoilMarkup}=await v.ssrLoadModule('/'+base+'shatteredFoilMarkup.ts');
 assert.doesNotMatch(shatteredFoilMarkup,/on(?:click|change|input)=|<script|bottom-ad-space|consentModal|sponsorSplash/);
 const ui=await readFile(base+'yearglass/ui/UIOverlay.ts','utf8');assert.ok(ui.includes('escapeMarkup(e.message)'));
 console.log('Migrated Experience checks passed: native registry/SEO/ad isolation, storage fallback, SSR-safe modules, no legacy updater or inline handlers, and escaped journal rendering.');
}finally{await v.close();}
