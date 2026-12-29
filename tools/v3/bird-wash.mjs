// Lower Well, ordinary controls from a public landing. Use one named local
// session. Preserve the staged camera photographs in separate folders.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { walking } from './firstwalk-miss.mjs';

import {observe} from './camera/trace.mjs';

const [base,dir,route='wash',layout='desktop',mode='pictures']=process.argv.slice(2);
const visits={
  send:{at:[31.50,100.05,27.0], yaw:Math.PI/4},
  wash:{at:[31.50,100.05,27.0], yaw:Math.PI/4},
  pin:{at:[21.5,100.05,20.5], yaw:Math.PI/4},
  night:{at:[21.5,100.05,20.5], yaw:Math.PI/4, hour:23},
  turn:{at:[21.5,100.05,20.5], yaw:-1.29, hour:10},
  upper:{at:[25.5,112.31,24.5], yaw:Math.PI/4},
  below:{at:[27,64.89,23.5], yaw:Math.PI/4},
  school:{at:[-17,216.48,28.5], yaw:-Math.PI*3/8},
};
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
if(visit.hour!=null) url.searchParams.set('clock',visit.hour);
const session='nine-dragon-v3-minute';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Lower Well walkthrough is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, mode, url:url.href, errors:[], warnings:[], trace:[] };
const nap = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,secs,reason) {
  for(let end=Date.now()+secs*1000;Date.now()<end;) {
    const q=await fn(); if(q) return q;
    await nap(60);
  }
  throw new Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)) {
      const message=m.params.args.map(q=>q.value??q.description).join(' ');
      if(m.params.type==='error'||/street-life|Preparing |not painted, the plain boxes stay|goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
      else report.warnings.push(message);
    }
  });
  const centre=(css,text)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(text)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const sample=async()=>{
    const p=await read(`(() => {
      const h=one.game.hero;
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw,hook:h.hook?.id};
    })()`);
    report.trace.push(p);return p;
  };

  const state=()=>read(`(() => {
    const g=one.game,cam=g.cam,c=g.camera,dress=window.__city?.dress;
    const p=g.hero.pos, v=Math.PI/4,q=-8*Math.PI/180,mask=1|16|32|64;
    const back=g.phys.sweepBall(.22,p.x,p.y+1.52,p.z,Math.sin(v)*Math.cos(q),-Math.sin(q),Math.cos(v)*Math.cos(q),9,mask);
    const work = g.scene.children.flatMap(q=>q.children.filter(a=>a.name?.startsWith('Bird wash / ')).map(a=>({
      name:a.name, visible:a.visible, y:a.position.y, angle:a.rotation.z,
      triangles:a.children.filter(m=>m.isMesh&&m.visible).reduce((v,m)=>v+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0),
    })));
    const renderer=one.screen?.renderer;
    return {work,word:one.playing?.use?.()?.word, prompt:one.playing?.prompt?.text, hands:one.playing?.hands,
      target:[renderer?.domElement?.width,renderer?.domElement?.height], heap:performance.memory?.usedJSHeapSize,
      memory:renderer?.info?.memory, inputs:window.washInputs,
      fighting:g.fight.fighting, body:document.body.innerText, time:one.visit.city.clock.now,
      coins:one.visit.earner.person.coins, hour:one.visit.hour, phone:one.game.told?.phone,
      gpu:!!one.screen?.renderer?.backend?.isWebGPUBackend, court:dress?.stands('spout-court'),
      armSpace:back, above:g.phys.sweepBall(.22,p.x,p.y+1.52,p.z,0,1,0,16,mask),
      fov:c.fov,near:c.near,eye:{x:c.position.x,y:c.position.y,z:c.position.z},pitch:cam.pitch,arm:cam.arm,
      hub:{x:cam.hub.x,y:cam.hub.y,z:cam.hub.z},ms:window.cameraLog?.time(),
      hp:g.hero.vital.hp, scene:g.scene.children.length, draws:one.draws?.calls, triangles:one.draws?.triangles};
  })()`);
  const shot=async name=>{
    report[name]={...await state(), at:await sample()};
    if(mode!=='count')writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,85));
  };
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(url.href);
  await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),115,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  report.coarse=await read('matchMedia("(pointer: coarse)").matches');
  if(report.coarse!==touch)throw Error('Wrong pointer type');
  const controls={sample,key,finger,touch,stick,nap};

  const { step,pause,steer }=walking(controls,60);
  const face=look({read,send,width,height,touch,nap,finger,until});
  await read('('+observe.toString()+')()');
  await read('('+frames.toString()+')()');
  const go=async(x,z)=>{
    // On a cold Vite crossing a long frame can delay the key release.
    // Record the overshoot and steer back, keeping that frame in the trace.
    for(let i=0;i<3;i++){
      await step(x,z,undefined,9100);
      const q=await pause();
      if(q.dead||q.hp<report.arrival.hp)throw Error('Unsafe approach at '+x+', '+z);
      if(Math.hypot(q.x-x,q.z-z)<.62)return;
      (report.overshoots??=[]).push({x,z,stopped:q});
    }
    throw Error('Could not stop near '+x+', '+z);
  };
  const hold=async(word,ms)=>{
    const p=await until(()=>centre('.hint-box',word),4,'No prompt '+word);
    if(touch)await finger('touchStart',p);else await key('keyDown','E');
    try{await nap(ms);}finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
    await nap(120);
  };
  const view=async(name,yaw,pitch)=>{if(yaw!=null)await face(yaw,pitch);await nap(585);await shot(name);};
  await view('arrival',visit.yaw);
  const [x,y,z]=visit.at,p=report.arrival.at;
  if(p.dead||Math.hypot(p.x-x,p.y-y,p.z-z)>2.4)throw Error('Wrong floor at arrival');
  if(route==='send')await returnLine({face,view,go,shot,state,nap,hold,until,sample});
  if(route==='night'){
    // ?clock changes only the sky. Walk both ways around the loft and
    // through the old obstruction while the real 19:00 change approaches.
    await byPost(go);await view('on',.13,.07);
    if((await state()).prompt!=='Clear millet husks')throw Error('No shift before closing');
    await leavePost(go);
    await view('to-loft',2.82);
    await go(21,24);await face(2.25);
    await aroundLoft(go);await view('return',-1,.14);
    await aroundLoft(go,true);await go(21,24);
    await view('loft',1.48,-.22);
    await go(21.5,20.5);await go(28,26);
    await go(31.5,27);await view('sill',1,.17);
    await go(28,26);await go(21.5,20.5);
    await view('drains',-.84,-.59);
    await go(18.5,20.5);await view('rim',-1.49,.17);
    await go(21.5,20.5);
    const turns=[[.78,-.14],[-.12,.16],[-1.57,.54],[-2.47,.23],[2.91,-.14],[1.31,-.74]];
    for(let i=0;(await state()).hour<19;i++) {
      if(i>=48)throw Error('Clock held');
      await view('rim-'+i,...turns[i%turns.length]);
    }
  }
  if(route==='turn'||route==='night'){
    await view('joint',-1.27,-.34);
    await go(24.55,21.85);
    await view('web',-.38,-.12);
    await go(25.9,21.77);await go(25.8,20.55);
    await view('eye',.18,.1);
    await view('hook',.25,.58);
    await view('pawl',-.26,-.51);
    const brake=await state();
    if(route==='night'&&(brake.hour<19&&brake.hour>6||brake.prompt==='Clear millet husks'))throw Error('Late shift remained');
    await go(25.9,21.77);await go(24.55,21.85);
    await view('turn',-1.27,-.13);
    // A continuous turn during motion, with two fingers where available.
    const at=await sample();
    await steer(0,-1);
    try {
      if(touch) {
        const move=(type,offset)=>send('Input.dispatchTouchEvent',{type,touchPoints:[
          {id:1,x:stick.x,y:stick.y-54},{id:2,x:width*.54-offset,y:height*.45},
        ]});
        await move('touchStart',0);
        for(let i=1;i<=9;i++) {await move('touchMove',i*15);await nap(39);}
      }else await face(-.36,-.12);
    }finally{ await steer(0,0); }
    await shot('pass');
    const end=await pause();
    if(Math.abs(angle(end.yaw-at.yaw))<.4||Math.hypot(end.x-at.x,end.z-at.z)<.18)throw Error('No moving turn');
    await go(24.55,21.85);await go(22.5,20.5);
    await view('flight',-1.15,-.35);
    if(touch){
      const button=await centre('#touch .button.jump','');
      if(!button)throw Error('No jump');
      await finger('touchStart',button);await nap(94);await finger('touchEnd');
    }else{
      const jump=type=>send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
      await jump('keyDown');await nap(94);await jump('keyUp');
    }
    await until(async()=>!(await sample()).grounded,1,'No take-off');
    await nap(116);await shot('air');
    await until(async()=> (await sample()).grounded,4,'No landing');
    await view('land');
    await go(21.5,20.5);await view('back',Math.PI/4,-.14);
  }
  if(route==='wash'){
    await go(28,26);await view('drain');
    await go(21.5,20.5);
  }
  if(route==='pin'||route==='wash'){
    await view('pivot',Math.PI/4);
    await view('west',Math.PI/2);
    await view('across',2.25);
    await view('reverse',Math.PI+Math.PI/4);
    await view('east',-1.06);
    await view('north',0);
    await view('opposite',Math.PI/4);
    await go(18.5,20.5);await view('lip',Math.PI/2);
    await view('lower',-Math.PI/2);
    await go(21.5,20.5);await go(24,18.5);await view('flank',-1.06);
    await view('joint',Math.PI/2);
    await go(21.5,20.5);await face(-1.2);await byPost(go);
    await view('recess',.12);await view('along',-1.7);
    await leavePost(go);await face(2.82);
    await go(21,24);await face(2.25);
    await aroundLoft(go);await view('return',-1.00);
  }
  if(route==='below'){
    await view('soffit',.63,1.3);
    await view('east-pipe',.06,1.11);
    await view('water',Math.PI*.75,.54);
  }
  if(route==='school'){
    await view('lower-level',-1.37,-1.22);
    await view('school',-.87,-.12);
    await view('return',.45,-.49);
  }
  if(route==='upper'){
    await view('drums',-.19,-.76);
    await go(27.9,21.5);
    await view('axle',1.04,.15);
    await view('plumb',1.12,-1.21);
    await view('up',2.4,.11);
  }
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route,layout,report.arrival.gpu,report.trace.at(-1));
} catch(error) {
  report.failure=error.message; process.exitCode=1;
  if(page) {
    report.visible=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,84).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  }
  console.log(route,report.failure,report.trace.at(-1),report.errors);
} finally {

  if(page) {
    const camera=await page.eval('window.cameraLog?.stop?.()',10000).catch(()=>null);
    if(camera)writeFileSync(join(dir,'lens.json'),JSON.stringify(camera)+'\n');
    const samples=await page.eval('window.washFrames?.()',10000).catch(()=>null);
    if(samples)writeFileSync(join(dir,'frames.json'),JSON.stringify(samples)+'\n');
  }
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Session stayed open');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}

function frames(){
  const inputs=window.washInputs={mouse:0,keys:0,touches:0};
  const rows=[];
  let recording=true,last=0;
  const key=()=>inputs.keys++, touch=()=>inputs.touches++, mouse=()=>inputs.mouse++;
  window.addEventListener('keydown',key,true);
  window.addEventListener('touchstart',touch,true);
  window.addEventListener('mousemove',mouse,true);
  const capture=now=>{
    if(!recording)return;
    if(last)rows.push([Math.round(now),now-last,one.draws?.calls,one.draws?.triangles]);
    last=now;
    requestAnimationFrame(capture);
  };
  requestAnimationFrame(capture);
  window.washFrames=()=>{
    recording=false;
    window.removeEventListener('keydown',key,true);
    window.removeEventListener('touchstart',touch,true);
    window.removeEventListener('mousemove',mouse,true);
    return rows;
  };
}

// Pass the western canopy on the outside of its produce crate.
async function aroundLoft(go,back=false){
  const steps=[[19,26],[16.5,27],[15.75,25.5],[12,25.5],[11.5,26.5]];
  if(back){steps.pop();steps.reverse();}
  for(const step of steps)await go(...step);
}
// Keep the keeper's working aisle free.
async function byPost(go) {
  await go(24.55,21.85);await go(25.9,21.77);await go(25.8,20.55);
}
async function leavePost(go) {
  await go(25.9,21.77);await go(24.55,21.85);await go(21.5,20.5);
}

// Operate the bottom brake, let go of both hands, follow its passenger,
// then go up the ordinary public stair. No clock changes or camera writes.
export async function returnLine(c) {
  const { face,view,go,shot,state,nap,hold,until,sample }=c;
  await go(28,26);
  await view('drain');
  await go(21.5,20.5);
  await view('pivot',Math.PI/4);
  await view('seam',-1.31,-.37);
  await byPost(go);
  await view('recess',.12,-.06);
  const at=await state(), ready='Clear millet husks';
  if(at.prompt!==ready) throw Error('No reachable brake at the base of the line');
  await hold(ready,190);
  if((await state()).prompt!==ready)throw Error('Brief hold spent the load');
  await hold(ready,860);
  await shot('loose');
  await view('rise',-.33,.51);
  await view('daylight',-.5,1.17);
  await until(async()=> (await state()).time-at.time>6,10,'Carrier stalled');
  await shot('sent');
  const paid=await state();
  if(paid.prompt===ready||paid.coins!==at.coins||paid.hp!==at.hp||paid.hands!=='all')throw Error('Brake changed the purse or held on to the player');
  const atHeight=(s,name)=>s.work.find(q=>q.name==='Bird wash / '+name)?.y;
  if(Math.abs(atHeight(paid,'empty')-110.44)>.02||Math.abs(atHeight(paid,'ballast')-102.24)>.02||
     !paid.work.length || atHeight(at,'empty')!==102.24)throw Error('The two loads did not change places');
  await face(1.4,-.09);
  await leavePost(go);await face(-.67);
  await go(23,18.5);await go(24.5,15.5);await go(25.5,14.5);
  await view('north',-0.56);
  await go(28.5,10);await go(30.5,9.5);await go(31,5.5);await go(32.5,3.5);
  await face(-2.88);await go(33.5,7);
  await face(2.91);await go(32,13.5);
  await view('first',2.69);
  await go(29.5,19.5);await go(27.9,21.5);
  await view('rest',.94,-.53);
  const p=await sample();
  if (!(p.grounded&&Math.abs(p.y-110)<.27))throw Error('Wrong stair landing');
  await view('down',1.11,-1.12);
  await face(2.38,-.12);await go(25.5,24.5);
  await view('middle',.06,-.57);
  await face(2.4,-.16);await go(22.5,28);await go(20.5,29);
  await go(16.5,32);await go(15.5,32.5);await go(14.5,35);
  await view('top',-.85,-.7);
  if ((await sample()).y<119.8) throw Error('Did not clear the stair');
  await face(-.57,-.32);
  await go(15.5,32.5);await go(16.5,32);await go(20.5,29);await go(22.5,28);
  await face(-.82);await go(25.5,24.5);await go(27.9,21.5);
  await view('return',1.16,-.71);
  await face(-.47,-.35);await go(29.5,19.5);await go(32,13.5);await go(33.5,7);
  await go(32.5,3.5);await face(2.51,-.1);await go(31,5.5);await go(30.5,9.5);await go(28.5,10);
  await view('under');
  await go(25.5,14.5);await go(24.5,15.5);await go(23,18.5);await go(21.5,20.5);
  await view('back',-1.24);
  await byPost(go);
  await view('home',.12,-.06);
  const home=await state();
  if(home.prompt===ready||home.coins!==at.coins||home.hp!==at.hp||home.hands!=='all'||atHeight(home,'empty')!==atHeight(paid,'empty'))throw Error('A second handle or a bad return');
}

function angle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function look({read,send,width,height,touch,nap,finger,until}) {
  let x=width-60,y=height*.5;
  const mouse=type=>send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',clickCount:1});
  return async (yaw,pitch)=>{
    if(!touch&&!(await read('!!document.pointerLockElement'))){
      for(const type of ['mouseMoved','mousePressed','mouseReleased'])await mouse(type);
      await until(()=>read('!!document.pointerLockElement'),4,'No mouse capture');
    }
    for(let i=0;i<20;i++){
      const p=await read('({yaw:one.game.cam.yaw,pitch:one.game.cam.pitch})');
      const dx=angle(p.yaw-yaw),dy=pitch==null?0:p.pitch-pitch,d=Math.hypot(dx,dy);
      if(d<.057)return;
      if(touch){
        const pixels=d/.0052;
        const k=Math.min(width*.19,height*.23,pixels/1.85>32?pixels/1.85:(Math.sqrt(.75**2+.14*pixels)-.75)/.07)/d;
        const centre={x:width*.58,y:height*.445};
        await finger('touchStart',centre);
        await finger('touchMove',{x:centre.x+dx*k,y:centre.y+dy*k});
        await finger('touchEnd');
      }else{
        const k=Math.min(205/d,1/.0023);
        x+=Math.round(k*dx);y+=Math.round(k*dy);await mouse('mouseMoved');
      }
      await nap(140);
    }
    throw Error('Failed to reach angle '+yaw+' / '+pitch);
  };
}
