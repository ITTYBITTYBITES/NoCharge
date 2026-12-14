import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { visibleTextContrast } from './visible-text-contrast.mjs';
import { stubAdsterraNetwork } from './adsterra-route-stub.mjs';
let server;
const origin=process.env.EXPERIENCE_CONTRAST_ORIGIN || 'http://localhost:4197';
if(!process.env.EXPERIENCE_CONTRAST_ORIGIN)server=await preview({preview:{host:'0.0.0.0',port:4197,strictPort:true},logLevel:'error'});
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
const failures=[];
const home=await readFile('dist/index.html','utf8');
const events=JSON.parse(home.match(/<script id="nocharge-holiday-calendar" type="application\/json">([^<]+)<\/script>/)[1]);
try {
 for(const mode of ['light','dark'])for(const width of [390,1440]){
  const c=await b.newContext({viewport:{width,height:1000}});await stubAdsterraNetwork(c);
  await c.addInitScript(mode=>{localStorage.setItem('nocharge-theme',mode);localStorage.setItem('nocharge:consent',JSON.stringify({status:'declined',updatedAt:Date.now()}));},mode);
  const p=await c.newPage();
  for(const slug of ['shattered-foil','yearglass-sanctuary']){
   await p.goto(`${origin}/experiences/${slug}/?previewEvent=halloween`);await p.locator('.experience-stage').getByRole('button', { name: 'Play', exact: true }).click();await p.locator('.interactive-module').waitFor();
   const inspect=async(state)=>{const result=await p.evaluate(visibleTextContrast);if(result.length)failures.push({slug,mode,width,state,result});};
   if(slug==='shattered-foil'){
    for(const atmosphere of ['daylight','dark','sapphire','amethyst','obsidian']){
     await p.locator('.shattered-foil-root').evaluate((el,theme)=>el.setAttribute('data-theme',theme),atmosphere);
     await p.evaluate(()=>document.getAnimations().filter(animation=>animation instanceof CSSTransition).forEach(animation=>animation.finish()));
     await inspect('menu/'+atmosphere);
    }
   }else{
    await p.getByRole('button',{name:'Enter your sanctuary',exact:true}).waitFor();await inspect('intro');
    await p.getByRole('button',{name:'Enter your sanctuary',exact:true}).click();await inspect('room');
   }
  }
  for(const event of events)for(const slug of ['shattered-foil','yearglass-sanctuary']){
    await p.goto(`${origin}/experiences/${slug}/?previewEvent=${event.id}`);
    await p.locator('.experience-stage').getByRole('button', { name: 'Play', exact: true }).click();await p.locator('.interactive-module').waitFor();
    await p.waitForFunction(({event,mode})=>document.documentElement.dataset.event===event&&document.documentElement.dataset.theme===mode,{event:event.id,mode});
    const result=await p.evaluate(visibleTextContrast);
    if(result.length)failures.push({slug,mode,width,state:'season/'+event.id,result});
  }
  await c.close();
 }
 if(failures.length)console.log(JSON.stringify(failures.map(f=>({...f,result:f.result.map(({text,ratio,className,tag,foreground})=>({text,ratio,className,tag,foreground}))})),null,2));
 assert.deepEqual(failures,[]);
 console.log('Experience contrast regression passed: unchanged full-site 4.5:1 probe, both routes, light/dark, two widths all five Shattered Foil atmospheres and all 16 seasonal palettes.');
}finally{await b.close();if(server)await new Promise(r=>server.httpServer.close(r));}
