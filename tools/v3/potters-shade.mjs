// Walk the Riverside lane from outside. The staged comparison uses the separate
// gap-riverside kit. Only this starting address is supplied to the game.
// node tools/v3/potters-shade.mjs http://localhost:54101/one/ <new folder> desktop lane
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';
import { landedOn } from './potters-shade-landing.mjs';

const [base, dir, layout='desktop', route='lane'] = process.argv.slice(2);
const size={desktop:[1440,900],portrait:[402,874],landscape:[874,402]}[layout];
const start={
  lane:[-5.1,64.25,-141], bank:[-46.2,67.85,-159.1], under:[1,64.05,-153],
  pinch:[-1.5,64.25,-141], spiral:[14.5,99.18,-155], flow:[14.5,99.18,-155], night:[-5.1,64.25,-141],
}[route];
const url = new URL(base), session='nine-dragon-v3-spar';
if(!size || !start || !dir || !['localhost','127.0.0.1'].includes(url.hostname))
  throw Error('Give a local game address, a new output folder, layout and walk.');
const flight=route==='spiral'||route==='flow', late=route==='night'||flight;
url.search='?city=city&mute=1&stories=all'+(late?'':'&from=m7.lift&stand='+start.join(','));
const [width,height]=size, touch=layout!=='desktop';
const busy=async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if(await busy()) throw Error('Spar browser is in use.');
mkdirSync(dir);
const report={route,layout,width,height,url:url.href,errors:[],warnings:[],trace:[],shots:{}};
const nap=ms=>new Promise(done=>setTimeout(done,ms));
async function until(fn, seconds, reason) {
  const end=Date.now()+seconds*1000;
  while(Date.now()<end) { const s=await fn(); if(s) return s; await nap(60); }
  throw Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)){
      const text=m.params.args.map(a=>a.value??a.description).join(' ');
      if(m.params.type==='error'||/not painted|painter broke|potters-shade|tile-post|failed to load/i.test(text)) report.errors.push(text);
      else report.warnings.push({text,time:m.params.timestamp,at:report.trace.at(-1)});
    }
  });
  const sample=async()=>{
    const p=await read(`(() => {
      const o=one,g=o.game,h=g.hero,r=o.screen.renderer;
      const dress=window.__city?.dress, house=dress?.all?.get('tile-post');
      const balance=house?.own?.find(q=>q?.pieces?.has?.('mover 0'));
      const pose=i=>{
        const slot=balance?.pieces.get('mover '+i);
        if(!slot) return;
        const m=g.camera.matrix.clone();
        slot.set.mesh.getMatrixAt(slot.instance,m);
        return m.elements;
      };
      return {...h.pos, yaw:g.cam.yaw,pitch:g.cam.pitch,eye:g.camera.position.toArray(),
        arm:g.cam.arm,shown:g.cam.heroShown,cramped:g.cam.cramped,hub:{...g.cam.hub},stance:h.st,umbrella:h.umbrella,
        balance:pose(0)?.[1],plate:pose(1)?.[13],latch:pose(3)?.[13],
        loaded:dress?.stands('tile-post'),street:house?.group?.visible,phone:g.told.phone,
        hp:h.vital.hp,dead:h.dead,grounded:h.grounded,time:g.fight.time,
        calls:r.info?.render?.drawCalls,triangles:r.info?.render?.triangles};
    })()`);
    report.trace.push(p);return p;
  };
  const shot=async name=>{
    const p=await sample();
    report.shots[name]={...p,...await read(`(() => {
      const g=one.game, cam=g.camera, person=one.visit.earner.person;
      return {body:document.body.innerText, word:one.playing?.use?.()?.word,
        hour:one.visit.hour, coins:person.coins,xp:person.xp,level:person.level,heard:g.fight.heard,
        fov:cam.fov, zoom:cam.zoom, gpu:one.screen.renderer.backend?.isWebGPUBackend,
        clock:one.visit.city.clock.hour(),near:cam.near,
        projection:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements,
        cloth:g.scene.getObjectByName('stalls right beside him')?.geometry.drawRange.count,
        poles:g.scene.getObjectByName('tin and poles right beside him')?.geometry.drawRange.count};
    })()`)};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,87));
  };
  // No captures or input during this interval. Keep the raw frame times
  // distinct from the cost of saving and transferring an image.
  const still=async()=>{
    report.frames=await read(`new Promise(done=>{
      const r=one.screen.renderer.info, frames=[];
      const start=performance.now();
      let last;
      function tick(t){
        if(last!==undefined) frames.push({dt:t-last,calls:r.render.drawCalls,triangles:r.render.triangles});
        last=t;
        if(t-start<3100) requestAnimationFrame(tick);
        else done(frames);
      }
      requestAnimationFrame(tick);
    })`);
  };
  // Observe every animation callback from take-off until the camera has
  // settled after landing. No screenshots, rendering hooks or state writes.
  const observe=()=>read(`new Promise(done=>{
    const g=one.game, frames=[], start=performance.now();
    let last,air=false,on;
    function tick(t){
      const h=g.hero,c=g.cam,e=g.camera.position,r=one.screen.renderer.info.render;
      const veiled=!!one.veiled||document.body.classList.contains('loading');
      frames.push({time:g.fight.time,dt:last===undefined?null:t-last,
        ...h.pos,hp:h.vital.hp,stance:h.st,grounded:h.grounded,eye:e.toArray(),
        arm:c.arm,behind:c.behind,shown:c.heroShown,cramped:c.cramped,
        touch:g.fight.phys.holds(.215,e),intersects:g.fight.phys.holds(.002,e),
        veiled,visible:document.visibilityState,calls:r.drawCalls,triangles:r.triangles});
      if(h.st==='glide') air=true;
      if(air && h.grounded && on===undefined) on=t;
      last=t;
      if((on!==undefined && t-on>=1400)||t-start>=16000) done(frames);
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })`,22000);
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  if(late) {
    // Use the real end save with its own hour in an empty browser. Change
    // only the address the player returns to, before loading the game.
    const {kept}=JSON.parse(readFileSync(new URL('../saves/all-over.json',import.meta.url),'utf8'));
    const k='test-one.both-hands.hero.1';
    const hero=typeof kept[k]==='string'?JSON.parse(kept[k]):kept[k];
    const at=hero.parts.spot.at={x:start[0],y:start[1],z:start[2]};
    kept[k]=hero;
    kept['test-one.stood']={place:'city',at,facing:0,name:'Riverside'};
    report.fixture='all-over';
    await page.initScript(`if(location.origin===${JSON.stringify(url.origin)}&&!localStorage.length)
      for(const [key,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key,typeof v==='string'?v:JSON.stringify(v));`);
  }
  await page.open(url.href);
  let last=0;
  await until(async()=>{
    if(await read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands==='all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`)) return true;
    if(late && Date.now()-last>1900) {
      const p=await read(`(() => {
        const e=Array.from(document.querySelectorAll('button')).find(q=>q.getClientRects().length && !q.disabled && /^(Continue|Play)/.test(q.innerText));
        if(!e) return;
        const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
      })()`);
      if(!p) return;
      last=Date.now();
      if(touch) {await finger('touchStart',p);await nap(120);await finger('touchEnd');}
      else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
    }
  },85,'No street after loading');
  await nap(1250);
  const stick=touch&&await until(()=>read(`(() => {
    const b=document.querySelector('#touch .ring')?.getBoundingClientRect();
    return b?.width&&{x:b.x+b.width/2,y:b.y+b.height/2};
  })()`),5,'No touch ring');
  const controls={sample,key,finger,nap,touch,report,stick};
  const {face:swipe}=hands(controls), {steer,step,pause}=walking(controls,63.4);
  let mouse=width-60, mouseY=height*.5;
  const face=async yaw=>{
    if(touch) return swipe(yaw);
    if(!await read('!!document.pointerLockElement')){
      mouse=width-60;
      for(const type of ['mouseMoved','mousePressed','mouseReleased'])
        await send('Input.dispatchMouseEvent',{type,x:mouse,y:height*.5,button:type==='mouseMoved'?'none':'left',clickCount:1});
      await until(()=>read('!!document.pointerLockElement'),3,'Mouse look did not start');
    }
    for(let i=0;i<16;i++){
      const dx=(await sample()).yaw-yaw;
      const turn=Math.atan2(Math.sin(dx),Math.cos(dx));
      if(Math.abs(turn)<.04) return;
      mouse+=Math.max(-238,Math.min(238,Math.round(turn/.0023)));
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:mouseY});
      await nap(120);
    }
    throw Error('Could not turn the camera');
  };
  const tilt=async pitch=>{
    for(let i=0;i<9;i++){
      const delta=(await sample()).pitch-pitch;
      if(Math.abs(delta)<.035) break;
      if(touch){
        const p={x:width*.55,y:height*.47};
        await finger('touchStart',p);
        await finger('touchMove',{x:p.x,y:p.y+Math.max(-65,Math.min(65,106*delta))});
        await finger('touchEnd');
      }else{
        mouseY+=Math.max(-175,Math.min(175,Math.round(delta/.0023)));
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:mouseY,button:'none'});
      }
      await nap(190);
    }
    await nap(390);
  };
  const view=async(name,yaw)=>{
    await face(yaw);
    await nap(380);
    await shot(name);
  };
  const go=async (x,z,r=.29,ms=4800)=>step(x,z,p=>Math.hypot(x-p.x,z-p.z)<r,ms);
  await shot('arrival');
  const a=report.shots.arrival;
  if(a.dead || Math.hypot(a.x-start[0],a.y-start[1],a.z-start[2])>1.1) throw Error('Wrong starting floor');
  const half=Math.PI/2;
  if(flight){
    if(touch) throw Error('The spiral run uses the desktop umbrella key');
    const x=-2.98,z=-142.9;
    await view('spiral',Math.atan2(a.x-x,a.z-z));
    await tilt(-.78);
    await shot('lookdown');
    await until(async()=>(await sample()).umbrella,8,'No umbrella at the high crossing');
    const space=type=>send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
    const shift=type=>send('Input.dispatchKeyEvent',{type,code:'ShiftLeft',key:'Shift',windowsVirtualKeyCode:16});
    const first=await sample(), end=Date.now()+29000;
    const observing=route==='flow' && observe().then(frames=>{report.flight=frames;},e=>report.errors.push(e.message));
    let jumped=false,open=false;
    try{
      await steer((x-first.x)/22,(z-first.z)/22,first.yaw);
      await shift('keyDown');
      for(;;){
        const p=await sample();
        if(p.dead || p.y<63 || Date.now()>end) throw Error('Missed the landing');
        if(!jumped && (p.time-first.time>=1.25 || p.y<90)) {
          jumped=true;
          await space('keyDown');
        }
        if(!open && p.stance==='glide'){
          open=true;
          await space('keyUp');
          if(!observing) await shot('open');
        }
        if(open && !observing && p.y<76 && !report.shots.below) await shot('below');
        if(open && p.grounded) break;
        const d=Math.max(1,Math.hypot(x-p.x,z-p.z));
        await steer((x-p.x)/d,(z-p.z)/d,p.yaw);
        await nap(32);
      }
    }finally{
      await space('keyUp');
      await shift('keyUp');
      await pause();
      if(observing) await observing;
    }
    await shot('landed');
    report.support=await read(`(${landedOn})(one.game.fight.phys,one.game.hero)`);
    if(!report.support) throw Error('Landed outside the two stalls');
    if(observing && !report.flight?.some(p=>p.stance==='glide')) throw Error('Missing flight trace');
    await tilt(-.1);
    await view('back',Math.PI-.1);
  } else {
    if(route==='bank'){
      await view('water',-half);
      // Walk behind the telescope on its north side.
      await go(-46.2,-160.16,.23);
      await go(-37.2,-160.16,.35,7000);
      await go(-30.5,-159.5,.36);
      await go(-31,-157,.36);
      await go(-32.5,-155,.38);
      await pause();
      await view('east-bank',-2.01);
      await go(-18,-148,.38,11000);
      await go(-7,-142.5,.38,8500);
      await go(-5.1,-141,.35);
      await pause();
    }
    if(route==='under'){
      await face(.30);
      await tilt(.72);
      await shot('under');
      await tilt(-.10);
      await view('post',half);
      await go(-2.5,-152.23,.27);
      await go(-4.35,-151.99,.28);
      await go(-5.36,-151.77,.27);
      await go(-5.42,-150.72,.29);
      await go(-5.86,-144.52,.28);
      await go(-6.02,-142.42,.29);
      await go(-5.1,-141,.29);
      await pause();
    }
    if(route!=='pinch'){
      await view('approach',-half);
      await go(-3.47,-140.93,.24);
      await pause();
      await view('weigh',-.237);
      const w=report.shots.weigh;
      if(late){
        if(!(w.hour<7 && Math.abs(w.balance)<.001 && Math.abs(w.plate-64.2)<.001 &&
          Math.abs(w.latch-65.578)<.001)) throw Error('Wrong shutter or moving scale after the shift');
      }else if(!(w.hour>=7 && w.hour<19 && w.balance>.15 && w.plate<64.194 && w.latch>66.46))
        throw Error('No response at the scale');
      if(route==='bank' || route==='night'){
        await face(half);
        await go(-5.53,-141.05,.25);
        await pause();
        await face(.22);
        await go(-5.83,-144,.24);
        await pause();
        await view('answer',.24);
        await go(-6.14,-146.35,.27);
        await pause();
        await view('step',.28);
        // From here Tao's shoulder covers the first stair on a straight
        // approach. Turn across it on both shifts before coming back.
        await view('keeper',.78);
        await go(-5.83,-144,.24);
        await go(-5.53,-141.05,.25);
        await pause();
      }
      await face(-half);
      await go(-2.67,-140.92);
      await go(-1.5,-141,.21);
      await pause();
    }
    await view('north',0);
    if(route==='lane' || route==='pinch' || late) await still();
    await view('west',half);
    await view('south',Math.PI);
    await view('east',-half);
    await view('passage',-.69);
    await go(-1.22,-141.10,.31);
    await go(-.49,-142,.29);
    await go(.5,-143,.34);
    await go(2.6,-143);
    await pause();
    await view('reverse',half+.38);
    await view('stair',-.22);
    await face(half+.38);
    await go(.5,-143);
    await go(-.49,-142);
    await go(-1.22,-141.10,.30);
    await go(-1.63,-140.94,.28);
    await go(-2.67,-140.92);
    await go(-5.1,-141);
    await pause();
    await view('return',-half);
  }
  await shot('finish');
  const b=report.shots.finish;
  if(!b.grounded || report.trace.some(p=>p.hp!==a.hp || p.dead)) throw Error('Injury or missed landing');
  if(b.xp!==a.xp || b.coins!==a.coins) throw Error('Economy changed');
  if(report.errors.length) throw Error('Unexpected loading or paint errors');
  console.log(layout,route,Object.keys(report.shots).length,'frames',b.x,b.y,b.z,b.hp);
} catch(error) {
  report.failure=error.message;
  if(page) await page.shot(width,height,1,85).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  console.log(route,report.failure,report.trace.at(-1),report.errors);process.exitCode=1;
} finally {
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Browser did not close');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
