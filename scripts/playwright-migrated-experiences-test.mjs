import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium } from 'playwright';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
const server=await preview({preview:{host:'0.0.0.0',port:4196,strictPort:true},logLevel:'error'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const origin='http://localhost:4196';
const errors=[];
try{
 await mkdir('.nocharge-review/experience-ports',{recursive:true});
 for(const width of [320,390,1440])for(const theme of ['light','dark']){
  const c=await browser.newContext({hasTouch:width<1440,deviceScaleFactor:width<1440?2:1,viewport:{width,height:width===1440?900:844}});await stubAdsterraNetwork(c);
  await c.addInitScript(({theme})=>{localStorage.setItem('nocharge-theme',theme);localStorage.setItem('nocharge:consent',JSON.stringify({status:'declined',updatedAt:Date.now()}));},{theme});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  for(const slug of ['shattered-foil','yearglass-sanctuary']){
   await p.goto(`${origin}/experiences/${slug}/?theme=${theme}`);
   await p.locator('.experience-stage').getByRole('button', {name:'Play',exact:true}).click();
   await p.locator('.interactive-module').waitFor();
   const decline=p.getByRole('button',{name:'Decline',exact:true});if(await decline.count())await decline.click();
   // Shattered Foil hides its rail once the stage is immersive; other experiences keep theirs.
   const bannerHidden = slug === 'shattered-foil';
   assert.equal(await p.locator('[data-ad-slot="experience-detail-after-interaction"]').count(), bannerHidden ? 0 : 1);
   assert.equal(await p.locator('[data-ad-slot]').count(), bannerHidden ? 0 : 1, bannerHidden ? 'the hidden-banner policy unmounts the only approved Experience slot' : 'exactly one approved Experience slot');
   assert.equal(await p.locator('[data-arcade-inline-banner-strip], .arcade-inline-banner-strip').count(),0);
   if(slug==='shattered-foil'){
    const root=p.locator('.shattered-foil-root');
    await root.locator('button[data-sf-click]').filter({hasText:'Play Solitaire'}).click();
    assert.equal(await root.locator('.game-card').count(),28);
    assert.ok(await root.locator('.game-card:not(.face-down)').first().evaluate(el => {
      const color = getComputedStyle(el).backgroundColor;
      return color !== 'transparent' && !color.endsWith(', 0)');
    }), 'face-up cards have opaque backing, not ghosted cards below');
    const count=await root.locator('#stockCountBadge').innerText();await root.locator('#stockSlot').click();
    assert.notEqual(await root.locator('#stockCountBadge').innerText(),count);
    await root.locator('#btnUndo').click();
    assert.equal(await root.locator('#stockCountBadge').innerText(),count);
    const card=root.locator('.game-card.is-draggable').first();
    const box=await card.boundingBox();
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
    await p.mouse.move(box.x+box.width/2+15,box.y+box.height/2+20,{steps:3});
    const ghost=await root.locator('.drag-ghost').boundingBox();
    assert.ok(ghost && Math.abs(ghost.x-(box.x+15))<5 && Math.abs(ghost.y-(box.y+20))<5,'drag ghost uses frame-local coordinates');
    await p.mouse.up();
    await root.getByText('‹ Menu',{exact:true}).click();
    await root.locator('button[data-sf-click]').filter({hasText:'The Glass Atelier'}).click();
    await root.locator('[data-sf-deck]').nth(1).click();
    assert.ok(await root.locator('#atelierDeckTitle').innerText());
    await root.locator('#themesModal .close-btn').click();
    await root.locator('button[data-sf-click]').filter({hasText:'Game Modes & History'}).click();
    // Mode entry points retain the source's five layouts.
    for(const action of ['19','21','23','25','27']){
     const button=root.locator(`[data-sf-click="${action}"]`);
     if(!await button.isVisible())await root.locator('button[data-sf-click]').filter({hasText:'Game Modes & History'}).click();
     await button.click();assert.ok(await root.locator('.game-card').count()>0);
     await root.getByText('‹ Menu',{exact:true}).click();
    }
   }else{
    await p.getByRole('button',{name:'Enter your sanctuary',exact:true}).click();
    const host=p.locator('.yearglass-host');assert.ok(await host.locator('canvas').count()>0);
    await host.getByRole('button',{name:/Water Plant/}).click();await host.getByText(/100% Soil/).waitFor();
    await host.getByRole('button',{name:/View: Focus/}).click();await host.getByRole('button',{name:/View: Room/}).waitFor();
    await host.getByRole('button',{name:/Journal/}).click();
    const input=host.getByRole('textbox',{name:'Journal note',exact:true});await input.fill('A local browser test observation.');
    await host.getByRole('button',{name:'Record',exact:true}).click();
    await host.locator('#yg-journal-list').getByText('A local browser test observation.',{exact:true}).waitFor();
    await host.getByRole('textbox',{name:'Journal note',exact:true}).fill('<img src=x onerror=alert(1)>');
    await host.getByRole('button',{name:'Record',exact:true}).click();
    await host.locator('#yg-journal-list').getByText('<img src=x onerror=alert(1)>',{exact:true}).waitFor();
    assert.equal(await host.locator('#yg-journal-list img').count(),0);
    await host.locator('.yg-modal-close').click();
    await host.getByRole('button',{name:/Settings/}).click();
    await host.getByRole('button',{name:'Mute',exact:true}).click();await host.getByRole('button',{name:'Unmute',exact:true}).waitFor();
    await host.locator('.yg-modal-close').click();
    await p.reload();await p.locator('.experience-stage').getByRole('button',{name:'Play',exact:true}).click();await p.getByRole('button',{name:'Enter your sanctuary',exact:true}).click();
    await host.getByRole('button',{name:/Settings/}).click();await host.getByRole('button',{name:'Unmute',exact:true}).waitFor();await host.locator('.yg-modal-close').click();
    await host.getByRole('button',{name:/Journal/}).click();
    await host.locator('#yg-journal-list').getByText('<img src=x onerror=alert(1)>',{exact:true}).waitFor();
    assert.equal(await host.locator('#yg-journal-list img').count(),0);
    await host.locator('.yg-modal-close').click();
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${slug} ${width}: page overflow`);
   await p.locator('.interactive-module').screenshot({path:`.nocharge-review/experience-ports/${slug}-${width}-${theme}.png`});
   const keys=await p.evaluate(()=>Object.keys(localStorage));
   assert.ok(!keys.includes('nocharge-arcade-v1')&&!keys.includes('nocharge:arcade-slice-v1'));
   // SPA departure must remove the entire scene and its modals, not append to body.
   await p.locator('.experience-stage').getByRole('button',{name:'Back',exact:true}).click();
   await p.locator('a[href="/"]').first().click();await p.locator('#home-title').waitFor();
   assert.equal(await p.locator('.shattered-foil-root, .yearglass-host, #yg-bottom-drawer, .yg-modal-overlay').count(),0);
  }
  await c.close();
 }
 const fallback=await browser.newContext({viewport:{width:390,height:844}});await stubAdsterraNetwork(fallback);
 await fallback.addInitScript(()=>{
   Object.defineProperty(window,'indexedDB',{value:undefined});
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).includes('webgl')?null:get.call(this,type,...args);};
 });
 const fp=await fallback.newPage();fp.on('pageerror',e=>errors.push(e.message));
 await fp.goto(`${origin}/experiences/yearglass-sanctuary/`);
 await fp.locator('.experience-stage').getByRole('button',{name:'Play',exact:true}).click();
 await fp.getByRole('button',{name:'Enter your sanctuary',exact:true}).click();
 await fp.locator('.yearglass-host').getByRole('button',{name:/Water Plant/}).click();
 await fp.locator('.yearglass-host').getByText(/100% Soil/).waitFor();
 assert.ok(await fp.locator('.yearglass-host canvas').count()>0);
 await fallback.close();
 assert.deepEqual(errors,[]);
 console.log('Migrated Experience browser checks passed: five card modes, undo/stock/atelier, sanctuary care/focus/settings/persistence, 320/390/1440 light/dark, one Experience banner without arcade storage bleed, no overflow/errors and SPA teardown.');
}finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
