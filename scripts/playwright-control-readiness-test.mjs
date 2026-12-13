import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
const server=await preview({preview:{host:'0.0.0.0',port:4197,strictPort:true}});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
let release;
try {
  const context=await browser.newContext({locale:'en-US',colorScheme:'dark'});
  await context.addInitScript(()=>{localStorage.setItem('nocharge-theme','dark');localStorage.setItem('nocharge-seasonal-mode','auto');});
  const held=new Promise(resolve=>{release=resolve;});
  await context.route('**/*.js',async route=>{await held;return new URL(route.request().url()).hostname==='localhost'?route.continue():route.abort();});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:4197/printables/count-and-compare-small-collections/',{waitUntil:'commit'});
  const key=page.locator('button[aria-controls="printable-answer-key"]');await key.waitFor();
  assert.equal(await key.isDisabled(),true,'SSR answer control cannot accept a lost pre-hydration click');
  assert.equal(await page.getByLabel('Paper size',{exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Print or save as PDF',exact:true}).isDisabled(),true);
  const theme=page.getByLabel('Color theme preference',{exact:true}),seasonal=page.getByLabel('Seasonal theme preference',{exact:true});
  assert.equal(await theme.isDisabled(),true);assert.equal(await seasonal.isDisabled(),true);
  release();
  // The normal Playwright actions must wait for the real UI readiness, not arbitrary sleeps.
  await key.click();await page.locator('#printable-answer-key').waitFor({state:'visible'});
  assert.equal(await key.getAttribute('aria-expanded'),'true');
  await theme.selectOption('system');assert.equal(await page.evaluate(()=>localStorage.getItem('nocharge-theme')),'system');
  await seasonal.selectOption('standard');assert.equal(await page.evaluate(()=>localStorage.getItem('nocharge-seasonal-mode')),'standard');
  // The printable hub must not silently drop its first topic selection either.
  const hubContext=await browser.newContext({viewport:{width:320,height:800}});
  let releaseHub;const hubHeld=new Promise(resolve=>{releaseHub=resolve;});
  await hubContext.route('**/*.js',async route=>{await hubHeld;return new URL(route.request().url()).hostname==='localhost'?route.continue():route.abort();});
  try {
    const hub=await hubContext.newPage();await hub.goto('http://localhost:4197/printables/',{waitUntil:'commit'});
    const topic=hub.locator('.printable-topic-groups a[href="/printables/topics/number-sense/"]');await topic.waitFor();
    assert.equal(await topic.getAttribute('href'),'/printables/topics/number-sense/','SSR topic links work without hydration');
    // Native navigation must work even while JavaScript remains held.
    await topic.click({noWaitAfter:true});
    await hub.waitForURL('**/printables/topics/number-sense/',{waitUntil:'commit'});
    await hub.locator('[data-printable-topic="number-sense"]').waitFor();
    releaseHub();
  } finally {releaseHub();await hubContext.close();}
  assert.deepEqual(errors,[]);
  const noJS=await browser.newContext({javaScriptEnabled:false});const staticPage=await noJS.newPage();
  await staticPage.goto('http://localhost:4197/printables/count-and-compare-small-collections/');
  assert.ok(await staticPage.locator('[data-printable-sheet]').isVisible());assert.equal(await staticPage.getByRole('button',{name:'Show answer key',exact:true}).isDisabled(),true);
  await noJS.close();await context.close();
  console.log('Control readiness: held JavaScript proves SSR print/theme controls stay disabled until handlers and saved preferences are ready; first enabled actions work; no-JS paper remains readable.');
}finally{release?.();await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));}
