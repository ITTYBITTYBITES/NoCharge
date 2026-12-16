import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer,preview} from 'vite';
import {stubAdsterraNetwork} from './adsterra-route-stub.mjs';
import {visibleTextContrast} from './visible-text-contrast.mjs';
import {mkdir} from 'node:fs/promises';
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true},logLevel:'error'});let e;try{e=await loader.ssrLoadModule('/src/modules/arcade/batch-one-engines.ts');}finally{await loader.close();}
const server=await preview({preview:{host:'0.0.0.0',port:4197,strictPort:true}});
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
const errors=[];let visits=0;
await mkdir('.nocharge-review/arcade-batch-one',{recursive:true});
try{
 for(const viewport of [{width:320,height:780},{width:390,height:844},{width:844,height:390},{width:1440,height:900}])for(const mode of ['light','dark']){
  const context=await browser.newContext({viewport,hasTouch:viewport.width<500,reducedMotion:'reduce'});await stubAdsterraNetwork(context);
  await context.addInitScript(m=>localStorage.setItem('nocharge-theme',m),mode);
  const page=await context.newPage();page.on('pageerror',err=>errors.push(err.message));
  for(const slug of ['mancala','slitherlink']){
   await page.goto(`http://localhost:4197/arcade/${slug}/`);const game=page.locator('[data-batch-game]');await game.waitFor();
   const ready=game.getByRole('button',{name:slug==='mancala'?'Restart game':'Restart puzzle',exact:true});await ready.focus();
   // Allow route hydration before the first board interaction; verify the interaction itself below.
   await page.locator('[data-controls-ready="true"]').waitFor();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${slug}/${viewport.width}: page overflow`);
   assert.deepEqual(await page.evaluate(visibleTextContrast),[],`${slug}/${mode}: contrast`);
   if(slug==='mancala'){
    await page.getByRole('button', {name:'Settings', exact:true}).click();
    await page.getByLabel('Pause between turns for handoff').uncheck();
    await page.getByRole('button', {name:'Settings', exact:true}).click();
    let s=e.mancalaStart();const play=async i=>{await game.getByRole('button',{name:new RegExp(`^Player ${i<6?1:2} pit ${i<6?i+1:i-6},`)}).click();s=e.mancalaMove(s,i);assert.match(await game.getByRole('status').innerText(),new RegExp(s.complete?'wins|Draw':`Player ${s.turn} to move`));};
    await play(2);assert.equal(s.turn,1);await play(0);assert.equal(s.turn,2);
    for(let t=0;t<500&&!s.complete;t++){const i=s.pits.findIndex((n,i)=>n&&(s.turn===1?i<6:i>6&&i<13));await play(i);}
    assert.equal(s.complete,true);assert.equal(await game.locator('.mancala-pit:not(:disabled)').count(),0);
    await ready.click();assert.match(await game.getByRole('status').innerText(),/Player 1 to move · 0 moves/);
    // Native keyboard activation and a touch tap both advance without turn-ready buttons.
    if(viewport.width<500){const sizes=await game.locator('.mancala-pit').evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})));assert.ok(sizes.every(b=>b.w>=44&&b.h>=44),'Phone pits are at least 44px in both dimensions');}
    const first=game.getByRole('button',{name:'Player 1 pit 1, 4 stones',exact:true});await first.focus();await page.keyboard.press('Enter');assert.match(await game.getByRole('status').innerText(),/Player 2 to move/);
    if(viewport.width<500){await game.getByRole('button',{name:'Player 2 pit 1, 4 stones',exact:true}).tap();assert.match(await game.getByRole('status').innerText(),/2 moves/);}
   }else{
    const edge=game.locator('.loop-edge').first();await edge.click();assert.match(await edge.getAttribute('aria-label'),/line/);await edge.click();assert.match(await edge.getAttribute('aria-label'),/cross/);await edge.click();assert.match(await edge.getAttribute('aria-label'),/blank/);
    for(let level=0;level<e.loopPuzzles.length;level++){
     await game.getByLabel('Puzzle',{exact:true}).selectOption(String(level));let solution;
     for(let mask=1;mask<2**17;mask++){const marks=Array.from({length:17},(_,i)=>(mask>>i)&1);if(e.loopSolved(marks,e.loopPuzzles[level].clues)){solution=marks;break;}}
     for(let i=0;i<17;i++)if(solution[i])await game.locator('.loop-edge').nth(i).click();
     assert.match(await game.getByRole('status').innerText(),/Loop complete/);assert.equal(await game.locator('.loop-edge:not(:disabled)').count(),0);
     await ready.click();assert.match(await game.getByRole('status').innerText(),/0 lines drawn/);
    }
    await game.locator('.loop-edge').first().focus();await page.keyboard.press('Space');assert.match(await game.getByRole('status').innerText(),/1 lines drawn/);
   }
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForFunction(()=>document.querySelector('[data-batch-game]')?.getAttribute('data-game-state')==='paused');
   await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForFunction(()=>document.querySelector('[data-batch-game]')?.getAttribute('data-game-state')!=='paused');
   const toggle=page.locator('[data-game-fullscreen-toggle]');await toggle.click();await page.waitForFunction(()=>document.documentElement.dataset.gameFullscreen==='fallback');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:`.nocharge-review/arcade-batch-one/${slug}-${viewport.width}-${mode}.png`});
   await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-pressed'),'false');visits++;
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);console.log(`Batch one browser: ${visits} portrait/landscape/desktop and light/dark visits; complete Mancala turns/results, all Slitherlink solutions, keyboard/touch, restart, contrast, fullscreen and zero page errors passed.`);
}finally{await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));}
