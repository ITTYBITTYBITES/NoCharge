import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { visibleTextContrast } from './visible-text-contrast.mjs';
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
let events;try{events=(await loader.ssrLoadModule('/src/theme/holidayCalendar.ts')).holidayCalendar.map(e=>e.id);}finally{await loader.close();}
const server=await preview({preview:{host:'0.0.0.0',port:4198,strictPort:true}});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
let checks=0;
try {
 for(const width of [320,1440])for(const mode of ['light','dark']) {
  const context=await browser.newContext({viewport:{width,height:1000},locale:'en-US'});
  await context.addInitScript(m=>{localStorage.setItem('nocharge-theme',m);localStorage.setItem('nocharge-seasonal-mode','auto');},mode);
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='localhost'?r.continue():r.abort());
  const page=await context.newPage();
  for(const slug of ['handwriting-practice-print-stroke-direction-practice','handwriting-practice-print-lowercase-round-letters'])for(const event of ['none',...events]){
   await page.goto(`http://localhost:4198/printables/${slug}/?previewEvent=${event}`);
   await page.getByLabel('Paper size',{exact:true}).selectOption('letter');
   await page.locator('.paper-workspace').scrollIntoViewIfNeeded();
   assert.deepEqual(await page.evaluate(visibleTextContrast),[],`${slug}/${event}/${mode}/${width}: unchanged 4.5:1 contrast floor`);
   const fills=await page.locator('.paper-workspace text').evaluateAll(ts=>ts.map(t=>getComputedStyle(t).fill));
   assert.ok(fills.length>0&&fills.every(fill=>fill==='rgb(102, 102, 102)'));
   checks++;
  }
  await context.close();
 }
 console.log(`Paper contrast: ${checks} handwriting/event/theme/viewport combinations meet the unchanged 4.5:1 text floor.`);
}finally{await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));}
