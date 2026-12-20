// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-boot.mjs PREVIEW_URL
// Start the production build in disposable tabs. Simulate the CDN responses
// in the browser only. No files are removed from the server.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const base=new URL(process.argv[2]);
base.search='?city=1&go=1&intro=0&tier=phone&gl=1&mute=1';
base.hash='return';
for (const [type,count] of [['page',1],['page',2],['index',2],['bug',1],['index',1]]) {
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:844,height:390}});
    const documents=[], errors=[];
    let failed=0;
    const pause=type==='index' && count===1;
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    await page.addInitScript(()=>{
      const samples=window.coverSamples=[];
      document.addEventListener('readystatechange',function watch(){
        const t=document.querySelector('#title');
        if(!t)return;
        document.removeEventListener('readystatechange',watch);
        const sample=()=>samples.push([Number(t.querySelector('.bar').getAttribute('aria-valuenow')),t.querySelector('.work').textContent]);
        const observer=new MutationObserver(sample);
        observer.observe(t.querySelector('.bar'),{attributes:true,attributeFilter:['aria-valuenow']});
        document.addEventListener('nine-dragon:ready',()=>observer.disconnect(),{once:true});
      });
    });
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{ if (r.isNavigationRequest()) documents.push(r.url()); });
    const match=type==='index' ? /\/assets\/index-[^/]+\.js$/ : /\/assets\/page-[^/]+\.js$/;
    await page.route(match,async route=>{
      // Module preload and import can request the same file. Fail every
      // transfer for the selected document, including browser retries.
      if (documents.length>count) return route.continue();
      failed++;
      if(pause) await gate;
      return route.fulfill(type==='bug'
        ? {contentType:'application/javascript',body:'throw new Error("diagnostic stays visible")'}
        : {status:503,contentType:'text/plain',body:'unavailable'});
    });
    await page.goto(base.href,{waitUntil:pause?'commit':'domcontentloaded'});
    if(pause){
      // The timer belongs to the initial HTML, even if the entry script never arrives.
      await page.locator('#title .timer').waitFor();
      const elapsed=await page.locator('#title .timer').innerText();
      await page.waitForFunction(prev=>document.querySelector('#title .timer').textContent!==prev,elapsed);
      assert.equal(await page.locator('#title .percent').innerText(),'0%');
      release();
    }
    const playable=count===1 && type!=='bug';
    if(playable) {
      await page.waitForFunction(()=>window.__city?.play?.game?.time>.45,null,{timeout:60000});
      assert.deepEqual(errors,[]);
      const samples=await page.evaluate(()=>window.coverSamples);
      assert.ok(samples.every(([n],i)=>n<100 && (!i||n>=samples[i-1][0])));
      // West Market is streamed on approach. An opening at Covered Road
      // should never need to wait for the fish stalls.
      assert.ok(!samples.some(([,detail])=>detail.includes('West Market')));
      for (const task of ['nearby shops','Nearby blocks','Street view']){
        assert.ok(samples.some(([,detail])=>detail.includes(task)),task);
      }
      // On a fast device the crowd may be ready before the final camera turn.
      assert.ok(await page.evaluate(()=>window.__city.town.there && window.__city.town.view.rehearsal.done>0));
      assert.ok(await page.locator('#title .timer').isHidden());
      // A missed file once the player has control must never take them back to the title.
      assert.equal(await page.evaluate(()=>document.dispatchEvent(
        new Event('nine-dragon:missing-script',{cancelable:true}))),true);
    } else {
      await page.locator('#title.failed button').waitFor({timeout:12000});
      assert.equal(await page.locator('#title.failed button').innerText(),'Try again');
      if(type==='bug') assert.match(await page.locator('#title .say').innerText(),/diagnostic stays visible/);
    }
    await page.waitForTimeout(800);
    assert.ok(failed>=count);
    assert.equal(documents.length,type==='bug'?1:2);
    if(documents.length===2) assert.ok(new URL(documents[1]).searchParams.get('_ndBoot'));
    assert.equal(page.url(),base.href);
    console.log(type,count,playable?'played':'manual retry',documents.length,'document requests');
  } finally { await browser.close(); }
}
