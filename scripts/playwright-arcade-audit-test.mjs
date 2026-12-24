import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});
let games;try{games=(await loader.ssrLoadModule('/src/content/registry.ts')).getPublishedBySection('arcade');}finally{await loader.close();}
const server=await preview({preview:{host:'0.0.0.0',port:4196,strictPort:true}});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
let visits=0;const errors=[];
try{
 for(const viewport of [{width:320,height:780},{width:844,height:390},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,locale:'en-US',hasTouch:viewport.width===320});
  await stubAdsterraNetwork(context);
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  for(const game of games){
   await page.goto(`http://localhost:4196/arcade/${game.slug}/`);
   const stage=page.locator('[data-game-stage]');await stage.locator('.interactive-module').waitFor();
   await stage.locator('button').first().waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${game.slug}/${viewport.width}: overflow`);
   const unnamed=await stage.locator('button').evaluateAll(bs=>bs.filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')&&!b.getAttribute('aria-labelledby')).length);assert.equal(unnamed,0,`${game.slug}: unlabeled buttons`);
   await page.locator('.arcade-inline-banner-strip .ad-slot').waitFor({state:'attached'});
   if(viewport.width>320)await page.locator('.arcade-inline-banner-strip .ad-slot[data-ad-unit]').waitFor();
   const toggle=stage.locator('[data-game-fullscreen-toggle]');await toggle.click();
   await page.waitForFunction(()=>document.documentElement.dataset.gameFullscreen==='fallback');
   await page.waitForFunction(()=>{const stage=document.querySelector('[data-game-stage]'),strip=document.querySelector('.arcade-inline-banner-strip'),slot=strip?.querySelector('.ad-slot');if(!stage)return false;const a=stage.getBoundingClientRect();/* A game may declare fullscreenBanner:'hidden' and unmount the strip entirely. */if(!strip||!slot)return Math.abs(a.height-innerHeight)<2;const b=strip.getBoundingClientRect();return slot.hasAttribute('data-ad-unit')&&slot.getAttribute('data-ad-status')==='active'?b.height>0&&a.bottom<=b.top+1:b.height===0&&Math.abs(a.height-innerHeight)<2;}).catch(async error=>{console.error(game.slug,viewport,await page.evaluate(()=>({stage:document.querySelector('[data-game-stage]').getBoundingClientRect().toJSON(),strip:document.querySelector('.arcade-inline-banner-strip').getBoundingClientRect().toJSON(),slot:document.querySelector('.arcade-inline-banner-strip .ad-slot').outerHTML,rootStyle:getComputedStyle(document.documentElement).getPropertyValue('--arcade-expanded-strip-h')})));throw error;});
   const banner=page.locator('.arcade-inline-banner-strip');
   // An opted-out game (fullscreenBanner:'hidden') leaves no wrapper to measure,
   // so only ask for a box when the strip is actually mounted.
   const stripMounted=await banner.count();
   const a=await stage.boundingBox(),b=stripMounted?await banner.boundingBox():null;
   if(b&&b.height>0)assert.ok(a&&a.y+a.height<=b.y+1,`${game.slug}: banner outside playable stage`);
   else {
    // Either the strip is inactive (reserved, empty) or the game unmounted it in
    // fullscreen; the play surface must own the whole viewport in both cases.
    assert.equal(await banner.locator('.ad-slot[data-ad-unit]').count(),0);
    assert.ok(a&&Math.abs(a.height-viewport.height)<2,`${game.slug}: inactive strip returns height to game`);
    if(!stripMounted)assert.equal(game.fullscreenBanner,'hidden',`${game.slug}: only a game that opts out drops its fullscreen banner`);
    else assert.notEqual(game.fullscreenBanner,'hidden',`${game.slug}: an opted-out game mounts no fullscreen strip`);
   }
   await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-pressed'),'false');
   assert.notEqual(await page.evaluate(()=>document.documentElement.dataset.gameFullscreen),'fallback');
   visits++;
  }
  // Visible UI regression for the pre-first-click flag bug, using touch-capable controls.
  await page.goto('http://localhost:4196/arcade/minesweeper/');await page.getByRole('button',{name:'Start game',exact:true}).click();
  await page.getByRole('button',{name:'Switch to flag',exact:true}).click();await page.locator('.phase4c-mine-cell').nth(0).click();
  await page.getByRole('button',{name:'Switch to reveal',exact:true}).click();await page.locator('.phase4c-mine-cell').nth(40).click();
  assert.ok(await page.locator('.phase4c-mine-cell').nth(0).getAttribute('aria-label').then(s=>s.includes('flagged')));
  assert.equal(await page.locator('.phase4c-mine-cell.is-flagged').count(),1);assert.match(await page.locator('.phase4c-scoreline').innerText(),/Flags: 1 \/ 10/);
  await page.getByRole('button',{name:'Reset to seeded start',exact:true}).click();assert.equal(await page.locator('.phase4c-mine-cell.is-flagged').count(),0);
  // Active input must not restart the countdown interval on every model change.
  await page.goto('http://localhost:4196/arcade/word-tile-rush/');await page.getByRole('button',{name:'Start game',exact:true}).waitFor();
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));await page.getByRole('button',{name:'Start game',exact:true}).click();
  const tile=page.locator('.phase4c-rush-cell:not(:disabled)').first();await tile.click();
  for(let i=0;i<12;i++){
   await page.clock.runFor(200);
   if(i%2===0)await page.getByRole('button',{name:'Clear path',exact:true}).click();else await tile.click();
  }
  assert.match(await page.locator('.phase4c-scoreline').innerText(),/Time: 8[78]s/,'Countdown continues during rapid active input');
  await page.clock.resume();await context.close();
 }
 assert.deepEqual(errors,[]);
 console.log(`Arcade audit browser: ${games.length} games / ${visits} portrait-landscape-desktop visits, full-screen/banner/exit checks, labeled controls, Minesweeper flag/reset and active-input countdown regression passed.`);
}finally{await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));}
