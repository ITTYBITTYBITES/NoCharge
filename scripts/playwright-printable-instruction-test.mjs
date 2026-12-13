import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
let entries;
try { entries=(await vite.ssrLoadModule('/src/content/teacher-printables.ts')).teacherPrintables.filter(e=>e.sheetData.vocabulary); } finally {await vite.close();}
const server=await preview({preview:{host:'0.0.0.0',port:4194,strictPort:true},logLevel:'error'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
const errors=[];
try {
 const context=await browser.newContext();await stubAdsterraNetwork(context);
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await mkdir('.nocharge-review/instructional',{recursive:true});
 for(const entry of entries){
  await page.setViewportSize({width:390,height:844});
  await page.goto(`http://localhost:4194/printables/${entry.slug}/`);
  const sheet=page.locator('[data-printable-sheet]');await sheet.waitFor();
  await page.getByRole('button',{name:'Show answer key',exact:true}).waitFor();
  assert.equal(await sheet.locator('.printable-vocabulary dt').count(),entry.sheetData.vocabulary.length);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),entry.slug+' mobile overflow');
  for(const paper of ['letter','a4']){
   await page.getByLabel('Paper size',{exact:true}).selectOption(paper);
   await page.emulateMedia({media:'print'});
   assert.equal(await sheet.locator('.printable-answer-key').isVisible(),false);
   assert.ok(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+2),entry.slug+' print overflow');
   const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.ok(pdf.length>1000);
   await page.emulateMedia({media:'screen'});
  }
  await page.getByRole('button',{name:'Show answer key',exact:true}).click();
  await page.emulateMedia({media:'print'});
  assert.equal(await sheet.locator('.printable-answer-key').evaluate(el=>getComputedStyle(el).breakBefore),'page');
  await page.emulateMedia({media:'screen'});
  if(['half-hour-clock-reasoning','rectangle-fraction-models','the-missing-library-book-reading-questions'].includes(entry.slug)){
   await page.setViewportSize({width:1440,height:1000});
   await page.getByRole('button',{name:'Decline',exact:true}).click().catch(()=>{});
   await sheet.screenshot({path:`.nocharge-review/instructional/${entry.slug}.png`});
   await writeFile(`.nocharge-review/instructional/${entry.slug}.pdf`,await page.pdf({preferCSSPageSize:true}));
  }
 }
 await page.goto('http://localhost:4194/printables/');
 const topics=page.getByRole('navigation',{name:'Printable topics',exact:true});
 assert.ok(await topics.isVisible());
 for(const slug of ['arithmetic-practice','reading-comprehension']) {
  assert.ok(await topics.locator(`a[href="/printables/topics/${slug}/"]`).isVisible(), `${slug}: direct subject navigation`);
 }
 for(const slug of ['printing-browser-sheets-on-letter-and-a4','paper-puzzles-without-a-screen']){
  await page.goto(`http://localhost:4194/guides/${slug}/`);
  assert.ok(await page.locator('a[href^="/printables/"]').count()>0);
 }
 assert.deepEqual(errors,[]);
 console.log(`Instructional browser checks passed: ${entries.length} revised sheets, Letter/A4 PDF output, vocabulary, print answer-page separation, mobile overflow, subject navigation and guide links.`);
 await context.close();
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
