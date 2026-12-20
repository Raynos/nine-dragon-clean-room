#!/usr/bin/env node
// Reproducible environment inspection in the actual game, not a traversal
// or frame-rate run. Keep crowds and the spring arm; hold the story clock
// and hazards so the same eye can turn six ways without starting a fight.
// PLAYWRIGHT_PATH=/path/to/playwright node v2/tools/turns.mjs --url=http://127.0.0.1:4173/ --out=/tmp/turns
import { createRequire } from 'node:module';
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { SLICE } from '../../docs/v2/stack-plan.slice.mjs';
import { grey } from './grey.mjs';

const streets=['square','station','market','steps','ward','vein'];
const headings=['front','right','back','left','up','down'];
const round=n=>Math.round(1000*n)/1000;

/** Stratify first so the smallest district and the underside of the city
 * get as much scrutiny as the start. The seed only chooses positions,
 * alternate connectors and the first compass bearing at each location. */
export function positions(seed) {
  let state=seed>>>0;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const shuffle=a=>{
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  };
  const sites=[];
  for(const district of streets){
    const floors=SLICE.floors.filter(s=>s.district===district);
    const main=floors.filter(s=>/^[A-Z]/.test(s.id)),links=shuffle(floors.filter(s=>!main.includes(s)));
    const areas=[...main,...links];
    if(areas.length<16)throw Error('Need more floors in '+district);
    for(const f of areas.slice(0,16)){
      const [west,east,north,south]=f.floor;
      const u=.08+.84*rand(),v=.08+.84*rand();
      const x=west+(east-west)*u,z=north+(south-north)*v,y=250+f.y[0]+(f.y[1]-f.y[0])*(f.axis==='x'?u:v);
      sites.push({district,id:f.id,name:f.name,at:{x:round(x),y:round(y),z:round(z)},heading:round(rand()*360)});
    }
  }
  for(let i=0;i<4;i++)sites.push({district:'rail',id:i===3?'aisle':'roof-'+(i+1),car:i%3,heading:round(rand()*360)});
  return sites;
}

async function run(){
  const options=Object.fromEntries(process.argv.slice(2).map(s=>s.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
  const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
  const seed=Number(options.seed??94236),tier=options.tier??'desktop',phone=tier==='phone';
  const viewport=phone?{width:402,height:874}:{width:1440,height:900};
  const start=Number(options.start??0),end=start+Number(options.count??100);
  if(!Number.isSafeInteger(seed)||!['desktop','phone'].includes(tier)||!Number.isInteger(start)||!Number.isInteger(end)||start<0||start>=100||end<=start)
    throw Error('Use an integer --seed, --tier=desktop|phone, --start=0..99 and a positive --count.');
  const target=new URL(options.url??'http://127.0.0.1:4173/');
  for(const [key,v] of Object.entries({city:1,stack:1,go:1,dev:0,mute:1,day:options.day??1,tier,quest:'forty-thousand'}))
    target.searchParams.set(key,v);
  if(options.gl==='1')target.searchParams.set('gl','1');
  const out=options.out??join(homedir(),'.cache','nine-dragon-look','turns-'+tier);
  mkdirSync(out,{recursive:true});
  const selected=positions(seed);
  writeFileSync(join(out,'plan.json'),JSON.stringify({url:target.toString(),seed,tier,viewport,
    fixture:'Stationary site inspection with the hero and crowds visible. Quests, hazards, train motion and HUD held.',selected},null,2));
  const log=join(out,'results-'+start+'.jsonl');
  writeFileSync(log,'');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-webgpu','--disable-background-timer-throttling']});
  try{
    const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:phone});
    const errors=[];
    const diagnostics=join(out,'diagnostics-'+start+'.jsonl');
    writeFileSync(diagnostics,'');
    function report(issue,detail){
      appendFileSync(diagnostics,JSON.stringify({issue,detail})+'\n');
      console.warn(issue,detail.slice(0,192));
    }
    page.on('pageerror',e=>{errors.push(e.message);report('page',e.message);});
    page.on('requestfailed',r=>report(r.failure()?.errorText||'request',r.url()));
    page.on('response',r=>{if(r.status()>=400)report('HTTP '+r.status(),r.url());});
    page.on('console',m=>{if(m.type()==='error')report('console',m.text());});
    await page.goto(target.toString(),{waitUntil:'domcontentloaded',timeout:60000});
    await page.waitForFunction(()=>window.__city?.play?.game?.time>.4,null,{timeout:120000});
    await page.addStyleTag({content:'#game, #touch, #tag { display: none !important }'});
    await page.evaluate(()=>{
      const w=window.__city;
      // Keep the stream's physics step while the story and train stand still.
      // A prefetched cell may already count as ready on the next teleport.
      // Without stepping, the spring arm cannot query its new walls or floor.
      w.play.tick=()=>{w.rides.still();w.place.phys.step();};
      w.play.game.turned=0;
    });
    let count=0, misses=0, blocked=0;
    for(let i=start;i<Math.min(selected.length,end);i++){
      const site=selected[i];
      const feet=await page.evaluate(s=>{
        const w=window.__city,g=w.play.game;
        let h;
        if(s.district==='rail'){
          const p=w.rides.get('monorail').cars[s.car].pose;
          h={x:p.x,y:p.y+(s.id==='aisle'?0:2.91),z:p.z};
        }else{
          h=g.nav.nearest(s.at,3.5);
          if(!h)throw Error('No footing for '+JSON.stringify(s));
        }
        w.hero.teleport({...h,y:h.y+.032},Math.PI-s.heading*Math.PI/180);
        return {...w.hero.pos};
      },site);
      await page.waitForFunction(()=>{
        const {stream,hero}=window.__city;
        const [ready,total]=stream.around(hero.pos);
        return ready===total&&!stream.holds(hero.pos,{x:0,y:0,z:0});
      },null,{timeout:22000});
      for(let k=0;k<headings.length;k++){
        const heading=headings[k],tag=String(i).padStart(3,'0')+'-'+site.district+'-'+heading;
        const yaw=-(site.heading+(k%4)*(k<4?90:0))*Math.PI/180;
        const pitch=(k===4?55:k===5?-58:-6)*Math.PI/180;
        const view=await page.evaluate(async({yaw,pitch,k})=>{
          const w=window.__city;
          w.cam.yaw=yaw;w.cam.pitch=pitch;
          // Spring recovery takes longer when exiting a solid wall.
          for(let f=0;f<(k===0?29:12);f++)await new Promise(requestAnimationFrame);
          const scene=w.play.seen;
          return {eye:{...scene.eye},look:{yaw:scene.look.yaw,pitch:scene.look.pitch},fov:scene.fov,
            arm:w.cam.arm,inside:w.place.phys.holds(.045,scene.eye),shown:scene.heroShown};
        },{yaw,pitch,k});
        const frame=await page.screenshot({path:join(out,tag+'.png'),type:'png',timeout:25000});
        const light=grey(frame);
        if(!light.ok)misses++;
        if(view.inside)blocked++;
        count++;
        appendFileSync(log,JSON.stringify({i,tag,site,feet,heading,view,light})+'\n');
        if(errors.length)throw Error(errors.join('\n'));
      }
      console.log(i,site.district,site.id,count,'views',misses,'outside daylight band',blocked,'embedded');
    }
    console.log('Finished',count,'views in',out);
  }finally{await browser.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
