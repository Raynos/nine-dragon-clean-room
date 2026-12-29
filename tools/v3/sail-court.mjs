// Keep the real play camera, HUD and clock. Stage the starting street.
// The noon route also starts the late save at the next midday.
// Arguments are a local /one/ address, new output directory, layout and route.
// For example: http://localhost:54103/one/ /tmp/first-pass portrait court
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [site, out, layout='desktop', route='court'] = process.argv.slice(2);
const sizes = { desktop:[1440,900], portrait:[402,874], landscape:[874,402] };
const starts = { court:[197,395.19,-235.5], outer:[197,395.05,-246],
  midnight:[197,395.05,-246], noon:[197,395.05,-246], flight:[186.5,395.08,-245.36],
  south:[175.8,395.17,-101] };
const url = new URL(site);
if (!['127.0.0.1','localhost'].includes(url.hostname) || !sizes[layout] || !starts[route])
  throw Error('Use a local street, known layout and court, outer, midnight, noon, south or flight route');
const [width,height] = sizes[layout], touch=layout!=='desktop', start=starts[route];
const fixture=route==='midnight'||route==='noon';
if (touch && route==='flight') throw Error('The flight uses the desktop umbrella key');
url.search = '?city=city&mute=1&stories=all' + (fixture?'':'&from=m7.lift&stand=' + start.join(','));
const session='nine-dragon-v3-breath';
const busy=async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw Error('Browser already in use');
mkdirSync(out);
const report={route,layout,width,height,url:url.href,trace:[],errors:[],warnings:[]};
const nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(task,secs,reason) {
  const end=Date.now()+secs*1000;
  while(Date.now()<end) {
    const ok=await task();
    if (ok) return ok;
    await nap(65);
  }
  throw Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)) {
      const message=m.params.args.map(a=>a.value??a.description).join(' ');
      if(m.params.type==='error'||/street-life|Preparing |goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
      else report.warnings.push(message);
    }
  });
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  if(fixture) {
    // The late save has finished the story and the clock reads 00:41.
    const {kept}=JSON.parse(readFileSync(new URL('../saves/all-over.json',import.meta.url),'utf8'));
    const k='test-one.both-hands.hero.1';
    const hero=typeof kept[k]==='string'?JSON.parse(kept[k]):kept[k];
    const at=hero.parts.spot.at={x:start[0],y:start[1],z:start[2]};
    kept[k]=hero;
    kept['test-one.stood']={place:'city',at,facing:0,name:'Kite Roofs'};
    report.fixture='all-over';
    if(route==='noon') kept['test-one.both-hands.city.1'].parts.time.t=report.timeSeed=2160;
    await page.initScript(`if(location.origin===${JSON.stringify(url.origin)}&&!localStorage.length)
      for(const [key,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key,typeof v==='string'?v:JSON.stringify(v));`);
  }
  await page.open(url.href);
  const centre=(css,word)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(word)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(120);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  let last=0;
  await until(async()=>{
    if(await read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`)) return true;
    if(fixture && Date.now()-last>1900) {
      const row=await centre('button','Continue') || await centre('button','Play');
      if(row) { last=Date.now(); await press(row); }
    }
  },100,'No live street');
  await nap(1200);
  const sample=async()=>{
    const p=await read(`(() => {
      const {hero:h,cam,camera:c}=one.game, r=one.screen.renderer, t=one.visit.city.clock.now;
      return {...h.pos,hp:h.vital.hp,dead:h.dead,grounded:h.grounded,st:h.st,umbrella:h.umbrella,
        yaw:cam.yaw,pitch:cam.pitch,eye:c.position.toArray(),
        time:t,viewYaw:c.rotation.y,viewPitch:c.rotation.x,fov:c.fov,calls:r.info?.render?.drawCalls,triangles:r.info?.render?.triangles};
    })()`);
    report.trace.push(p);return p;
  };
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No thumb stick');
  const controls={sample,read,key,finger,press,centre,touch,stick,report,nap,until};
  const {step,pause,steer}=walking(controls,388), {use,face:swipe}=hands(controls);
  let pointerX=width-50, pointerY=height/2;
  const face=touch?swipe:turning({eval:read,send(method,event) {
    if(method==='Input.dispatchMouseEvent') { pointerX=event.x; pointerY=event.y; }
    return send(method,event);
  }},width,height,false);
  const glance=async(delta)=>{
    pointerY+=Math.max(-180,Math.min(180,Math.round(delta/.0023)));
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:pointerX,y:pointerY,button:'none'});
  };
  const shot=async name=>{
    const at=await sample();
    const state=await read(`(() => {
      const g=one.game, r=one.screen.renderer, q=g.scene.getObjectByName('Swallow over the chalk');
      // Catalogue ranges at capture only. Frustum and shadow passes can
      // still differ, so use the renderer for actual whole-frame totals.
      const lots=[];
      g.scene.traverseVisible(n=>{
        const h=n.geometry, f=h?.userData.forms, b=h?.boundingBox;
        if(!f||!b||b.max.y<392||b.min.y>401||b.min.z>-174||b.min.x<154||b.max.x>223) return;
        lots.push({name:n.name,full:f.full/3,light:f.light/3,range:h.drawRange.count/3,cast:n.castShadow,
          min:b.min.toArray(),max:b.max.toArray()});
      });
      return { word:one.playing?.use?.()?.word, text:document.body.innerText, hour:one.visit.hour,
        found:one.visit.won.finds.includes('kite-makers.ground'), coins:one.visit.earner.person.coins,
        shade:q&&{visible:q.visible,count:q.geometry.drawRange.count,alpha:q.material.opacity},
        phone:g.told?.phone,gpu:!!r.backend?.isWebGPUBackend,lots };
    })()`);
    report[name]={...state,at};
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,89));
  };
  const frames=async()=>{
    // No captures or input during this sample. Browser frame callbacks
    // describe this machine only, including any scheduling stalls.
    report.frames=await read(`new Promise(done=>{
      const info=one.screen.renderer.info, ticks=[];
      const start=performance.now();
      let last;
      function receive(t) {
        if(last!==undefined) ticks.push({dt:t-last,calls:info.render.drawCalls,triangles:info.render.triangles});
        last=t;
        if(t-start<3100) requestAnimationFrame(receive); else done(ticks);
      }
      requestAnimationFrame(receive);
    })`);
  };
  const walk=async (x,z,yaw,name)=>{
    await step(x,z,undefined,8000);
    const p=await pause();
    if(p.dead || !p.grounded || p.hp<report.arrival.at.hp || Math.abs(p.y-395)>.42)
      throw Error('Unsafe footing en route to '+x+','+z);
    if(yaw!=null) await face(yaw);
    if(name) {await nap(300);await shot(name);}
  };
  await face(route==='court'?0:route==='flight'?-Math.PI/2:route==='south'?Math.PI:2.356);
  await shot('arrival');
  const p=report.arrival.at;
  if(Math.hypot(p.x-start[0],p.y-start[1],p.z-start[2])>1.2 || report.arrival.found)
    throw Error('Wrong starting floor or old find');
  if(route==='midnight' && (report.arrival.hour>2 || report.arrival.shade?.visible)) throw Error('Wrong overnight state');
  if(route==='noon' && Math.abs(report.arrival.hour-12.5)>.4) throw Error('Wrong midday state');
  if(route==='south') {
    // Same four starts as kite-roofs-edges. Here the player has the HUD,
    // open city and live routes. The fixed-tick suite tests exact jump times.
    for(const x of [175.8,177.3,178.8,180.3]) {
      if(x!==175.8) await walk(x,-101,Math.PI);
      await walk(x,-90.4,Math.PI,'lift-'+x);
      await walk(x,-101,0,'street-'+x);
    }
  } else if(route==='flight') {
    if(!p.umbrella) throw Error('No umbrella on this save');
    const space=type=>send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
    let gliding=false, turned=false, skim=false;
    const by=Date.now()+19000;
    try {
      await steer(-1,0,p.yaw); await space('keyDown');
      for(;;) {
        const at=await sample();
        if(Date.now()>by||at.dead) throw Error('Missed the landing');
        if(turned&&at.grounded) break;
        // A released stick flies where he looks, straight into the cliff.
        // Steer against that drift, then back over the last switchback.
        if(at.x<177) skim=true;
        if(gliding && at.y<390) turned=true;
        if(skim || turned) {
          const x=(turned?182.05:176.55)-at.x, z=(turned?-243.71:-244.91)-at.z;
          const d=Math.max(.39,Math.hypot(x,z));
          await steer(x/d,z/d,at.yaw);
        }
        if(at.st==='glide'&&!gliding) {
          gliding=true; await space('keyUp'); await shot('open');
        }
        if(skim && !report.dive) {await glance(at.pitch-.19); await shot('dive');}
        if(skim && !report.scarf && at.y<393) {await glance(at.pitch-.39); await shot('scarf');}
        if(turned && !report.under) {await glance(at.pitch-.6); await shot('under');}
        if(turned && !report.rise && at.x>179) {await glance(at.pitch-.91); await shot('rise');}
        await nap(24);
      }
    } finally {
      await space('keyUp');
      await steer(0,0);
    }
    await nap(280); await shot('landed');
    if(report.landed.at.y>=395 || !report.landed.at.grounded || !report.under) throw Error('No landing below the court');
  } else {
  if(route==='court') {
    await walk(201.15,-237.2,-1.11,'approach');
    await walk(204.85,-237.3,0,'opening');
    await walk(204.83,-243.68);
    await walk(201.16,-245.14,1.5,'reverse');
    await walk(197,-246,2.356,'field');
  }
  await frames();
  await walk(194.2,-245.1,2.58,'measure');
  await walk(192.43,-244.59,Math.PI,'spectator');
  await nap(2600); await shot('work');
  await walk(189.74,-245.51,1.49,'edge');
  await walk(186.52,-245.36,1.67,'launch');
  await face(-1.49); await shot('turn');
  await walk(196.64,-246.19,-1.59,'return');
  await walk(201.18,-245.06);
  await walk(204.87,-243.47,Math.PI,'seam');
  await walk(204.85,-238.92); await walk(202.4,-238.98,-.17,'lee');
  if(route==='court') {
    await use('Open');
    await until(()=>read("one.visit.won.finds.includes('kite-makers.ground')"),4,'The old find was not reached');
    await shot('opened');
  }
  await walk(198.57,-237.62,.44,'back');
  await walk(192.94,-237.56,.04,'other-side');
  if(report['other-side'].found!==(route==='court')) throw Error('The find changed on the wrong route');
  }
  if(report.errors.length) throw Error('Browser error');
  const points=report.trace;
  report.stats={distance:points.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-points[i].x,p.z-points[i].z),0),
    calls:Math.max(...points.map(p=>p.calls)),triangles:Math.max(...points.map(p=>p.triangles)),
    minHp:Math.min(...points.map(p=>p.hp)), touched:touch, found:(report['other-side']??report.landed??report.arrival).found};
  console.log(route,layout,report.stats);
} catch(error) {
  process.exitCode=1;report.failure=error.message;
  if(page) {
    report.body=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,85).then(bytes=>writeFileSync(join(out,'failure.jpg'),bytes)).catch(()=>{});
  }
  console.log(report.failure,report.trace.at(-1),report.errors);
} finally {
  page?.close();
  await closeSession(session);
  await until(async()=>!(await busy()),6,'Browser stayed open');
  writeFileSync(join(out,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
