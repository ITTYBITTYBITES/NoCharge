import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
let engine;try{engine=await loader.ssrLoadModule('/src/modules/arcade/spatial-puzzle-engines.ts');}finally{await loader.close();}
const server=await preview({preview:{host:'0.0.0.0',port:4191,strictPort:true}});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
const context=await browser.newContext();
await context.route('**/*',r=>new URL(r.request().url()).hostname==='localhost'?r.continue():r.abort());
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await mkdir('.nocharge-review/spatial',{recursive:true});
try{
 for(const viewport of [{width:320,height:780},{width:844,height:390},{width:1440,height:900}]){
  await page.setViewportSize(viewport);
  for(const slug of ['warehouse-push','pipe-connect']){
   await page.goto(`http://localhost:4191/arcade/${slug}/`);
   await page.locator('[data-spatial-game]').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const toggle=page.locator('[data-game-fullscreen-toggle]');await toggle.click();
   await page.locator('[data-game-fullscreen="fallback"][data-game-stage]').waitFor();
   await page.keyboard.press('Escape');
   assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  }
 }
 await page.setViewportSize({width:900,height:900});
 await page.goto('http://localhost:4191/arcade/warehouse-push/');await page.locator('[data-spatial-game]').waitFor();
 const solutions=[['up'],['right','up','down','left','left','up'],['right','up','up','left','up','right','right','down'],['left','up','right','right','up','up'],['right','up','up','up','down','down','down','left','left','up','up','up']];
 for(let level=0;level<5;level++){
  await page.getByLabel('Level',{exact:true}).selectOption(String(level));
  const board=page.getByRole('group',{name:'Warehouse board. Arrow keys move the worker.'});await board.focus();
  for(const direction of solutions[level]) await page.keyboard.press(`Arrow${direction[0].toUpperCase()+direction.slice(1)}`);
  assert.match(await page.locator('.interactive-module').getByRole('status').innerText(),/Warehouse solved/);
  await page.getByRole('button',{name:'Undo move',exact:true}).click();
  assert.ok(!(await page.locator('.interactive-module').getByRole('status').innerText()).includes('solved'));
  await page.getByRole('button',{name:'Restart level',exact:true}).click();
  assert.match(await page.locator('.interactive-module').getByRole('status').innerText(),/Moves: 0/);
 }
 await page.goto('http://localhost:4191/arcade/pipe-connect/');await page.locator('[data-spatial-game]').waitFor();
 for(let level=0;level<5;level++){
  await page.getByLabel('Level',{exact:true}).selectOption(String(level));
  const initial=engine.pipeStart(level), target=engine.pipeSolution(level);
  // Rotate only the path; completion may occur before spare tiles are oriented.
  for(const index of engine.pipePaths[level]){
   let mask=initial[index];
   while(mask!==target[index]){
    if((await page.locator('.interactive-module').getByRole('status').innerText()).includes('solved'))break;
    await page.locator('.pipe-cell').nth(index).click();mask=engine.rotatePipe(mask);
   }
  }
  assert.match(await page.locator('.interactive-module').getByRole('status').innerText(),/Pipeline solved/);
  await page.getByRole('button',{name:'Undo rotation',exact:true}).click();
  assert.ok(!(await page.locator('.interactive-module').getByRole('status').innerText()).includes('solved'));
 }
 for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1440,height:900}]){
  await context.clearCookies();await page.setViewportSize(viewport);
  await page.goto('http://localhost:4191/experiences/barn-road-chronicles/');
  await page.locator('.brc-native-root #game-viewport').waitFor({ state: 'attached' });
  assert.equal(await page.locator('.brc-native-root').isVisible(), false, 'BRC is gated until Play');
  const stage=page.locator('.barn-road-game-stage .experience-stage');
  const toggle=stage.getByRole('button',{name:'Play',exact:true});await toggle.click();
  await page.waitForFunction(()=>document.querySelector('.barn-road-game-stage .experience-stage')?.getAttribute('data-immersive')==='on');
  const root=page.locator('.brc-native-root');
  const box=await root.boundingBox();
  const shell=page.locator('.experience-stage');
  const toolbar=await shell.locator('.experience-stage__toolbar').boundingBox();
  const banner=await shell.locator('[data-experience-banner-strip]').boundingBox();
  const surface=await shell.locator('.experience-stage__surface').boundingBox();
  assert.ok(Math.abs(box.width-surface.width)<=2&&Math.abs(box.height-surface.height)<=2,JSON.stringify({viewport,box,surface}));
  assert.ok(banner.y>=box.y+box.height-1, 'reserved banner rail never overlaps the game');
  assert.ok(box.height>150, 'game retains usable scrollable space after toolbar and banner');
  assert.ok(banner.y+banner.height<=viewport.height+1, 'banner stays visible, not below a fixed-height landscape game');
  assert.equal(await root.locator('#game-viewport').getAttribute('data-view'),'view-exterior');
  const name=root.locator('#player-name-modal');
  if(await name.getAttribute('aria-hidden')==='false')await root.locator('#btn-name-default').click();
  const hud = await root.locator('#hud-header').evaluate(header => {
   const a=header.querySelector('#location-chip').getBoundingClientRect();
   const b=header.querySelector('.header-right').getBoundingClientRect();
   return { overlap: a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top };
  });
  assert.ok(!hud.overlap, 'BRC location label must not cover Audio or Reset');
  const arrival=root.locator('#arrival-overlay');
  if(await arrival.getAttribute('aria-hidden')==='false') {
   await root.locator('#btn-step-out.ready').waitFor({state:'visible',timeout:20000});
   await root.locator('#btn-step-out.ready').click();
  }
  await root.locator('#arrival-overlay[aria-hidden="true"]').waitFor({state:'attached'});
  const hasPostcard = await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') || '{}').inventory?.some(item => item.id === 'postcard-1958'));
  if (!hasPostcard) {
   await root.locator('button[aria-label="Inspect Mailbox"]').click();
   await root.locator('#inspect-modal[aria-hidden="false"]').waitFor();
   await root.locator('#btn-collect').click();
   assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('brc_act1_state') || '{}').inventory.some(item => item.id === 'postcard-1958')));
  }
  await page.screenshot({path:`.nocharge-review/spatial/brc-expanded-${viewport.width}.png`,fullPage:false});
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.querySelector('.barn-road-game-stage .experience-stage')?.getAttribute('data-immersive')==='off');
  assert.equal(await stage.getByRole('button',{name:'Play',exact:true}).getAttribute('aria-pressed'),'false');
  assert.equal(await root.locator('#game-viewport').getAttribute('data-view'),'view-exterior');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 assert.deepEqual(errors,[]);
 console.log('Spatial browser checks passed: both game routes at 3 sizes, all 10 solved levels, undo/restart, fullscreen/Escape, and BRC expanded geometry/state at portrait/landscape/desktop.');
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
