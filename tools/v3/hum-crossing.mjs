// Hike from a public landing with ordinary keys or touch. No movement,
// camera, time, combat, quest or save writes. Stage only the starting spot.
// node tools/v3/hum-crossing.mjs http://localhost:54101/one/ <new folder> desktop [round|up|down]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';
import { scissor, work } from '../../src/districts/coil-steps/where.ts';

const [base,dir,layout='desktop',route='round'] = process.argv.slice(2);
const visit = {
  round: { at: [62.55,141.06,-108.8] },
  up: { at: [62.62,64.05,-98.49] },
  down: { at: [63,148.05,-134.486] },
}[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
const session='nine-dragon-v3-spar';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Hum walk is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, url:url.href, errors:[], warnings:[], trace:[] };
const nap = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,secs,reason,pause=60) {
  for(let end=Date.now()+secs*1000;Date.now()<end;) {
    const q=await fn(); if(q) return q;
    await nap(pause);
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
      if(m.params.type==='error'||/coil-steps|Preparing |not painted, the plain boxes stay/i.test(message)) report.errors.push(message);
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
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw};
    })()`);
    report.trace.push(p);return p;
  };
  const state=()=>read(`(() => {
    const {hero,fight,scene}=one.game, person=one.visit.earner.person;
    return {word:one.playing?.use?.()?.word, count:one.playing?.count, time:fight.time,
      body:document.body.innerText, heard:fight.heard, hp:hero.vital.hp, grounded:hero.grounded,
      coins:person.coins, xp:person.xp, level:person.level, scene:scene.children.length};
  })()`);
  const shot=async name=>{
    report[name]={...await state(), at:await sample()};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,85));
  };
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(110);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  async function arrive(address) {
    await page.open(address);
    await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),90,'No street after loading');
    await nap(1000);
  }
  await arrive(url.href);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause }=walking(controls,route==='round'?140.5:63.6);
  const { use,face:swipe,hint }=hands(controls);
  let mouse=width-60;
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
      if(Math.abs(turn)<.075) return;
      mouse+=Math.max(-238,Math.min(238,Math.round(turn/.0023)));
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:height*.5});
      await nap(125);
    }
    throw Error('Could not turn with the mouse');
  };
  const view=async (name,yaw)=>{
    await face(yaw); await nap(370); await shot(name);
  };
  const land=async (x,y,z,near=.34)=>{
    await step(x,z,p=>Math.hypot(p.x-x,p.z-z)<near && Math.abs(p.y-y)<.55);
    const p=await pause();
    if(!p.grounded || p.dead || Math.abs(p.y-y)>.45)
      throw Error('Missed landing at '+[x,y,z]);
  };
  async function wind() {
    await land(work.x,work.y,work.z);
    await hint('Wind a fan coil');
    await view('bench',-Math.PI/2);
    await use('Wind a fan coil');
    await until(async()=> (await state()).count?.includes('0/3'),4,'Missing start');
    await shot('watch');
    for(let pin=1;pin<=3;pin++) {
      await use('Pin now',8);
      if(pin<3) {
        await until(async()=> (await state()).count?.includes(pin+'/3'),3,'Pin '+pin+' missed');
        await shot('pin-'+pin);
      }
    }
    await until(async()=> (await state()).word==='Wind a fan coil',4,'Bench did not release');
    await shot('turning');
    if(!report.turning.body.includes('little fan lives')) throw Error('No acknowledgement from the winder');
    if(report.turning.heard!==report.bench.heard) throw Error('Listener count changed during winding');
    await use('Wind a fan coil');
    report.retry=await until(async()=>{
      const s=await state();
      if(s.count?.includes('Fan coil 0/3')) return s;
    },4,'Second winding did not start');
    await land(61.76,work.y,work.z);
    await shot('walk-away');
    if(report['walk-away'].count?.includes('Fan coil')) throw Error('No release on walking away');
    if(report['walk-away'].heard!==report.bench.heard) throw Error('Listener count changed on release');
  }
  const oldStair=async up=>{
    const road=scissor.flatMap(({before,after})=>[before,after]);
    if(!up) road.reverse();
    for(const [i,p] of road.entries()) {
      if(!i && up) continue;
      await step(p.x,p.z,q=>Math.hypot(q.x-p.x,q.z-p.z)<.37 && Math.abs(q.y-p.y)<.52);
      if(i===1 || i%12===11) {
        // Look back across both open flights at each change of bank.
        await pause(); await view('turn-'+i,i===1 ? Math.PI/2 : -Math.PI/2);
      }
    }
    await pause();
  };
  const [x,y,z]=visit.at;
  await view('arrival',route==='round'?0:route==='up'?-Math.PI/2:Math.PI);
  const p=report.arrival.at;
  if(Math.hypot(p.x-x,p.y-y,p.z-z)>1.6 || p.dead) throw Error('Wrong floor at arrival');
  if(route==='up') {
    await oldStair(true); await land(62.9,141,-101.38); await view('from-yard',0);
    await land(62.55,141,-108.8); await shot('foot');
  }
  if(route!=='down') {
    await step(62.55,-119.5); await pause(); await shot('halfway');
    if(route==='round') await wind();
    await face(0);
    await land(62.55,148,-131.15);
    await shot('top');
    await land(63,148,-138.35);
    await until(async()=> (await state()).word==='Spar with Man Kee',6,'No sparring offer at Small Hours');
    await shot('mat');
    await face(Math.PI);
    await land(63,148,-134.486);
    await shot('door');
  }
  if(route!=='up') {
    await land(62.55,144.52,-119.48);
    await shot('downhill');
    await land(62.55,141,-108.8);
  }
  if(route==='down') {
    await land(62.9,141,-101.38); await view('from-top',-Math.PI/2);
    await oldStair(false); await land(62.5,64,-98.49);
  }
  await shot('finish');
  if(report.trace.some(q=>q.dead||q.hp!==p.hp)) throw Error('Injury on the way');
  if(report.finish.coins!==report.arrival.coins || report.finish.xp!==report.arrival.xp)
    throw Error('Economy changed');
  if(report.errors.length) throw Error('Reported errors');
  console.log(route,layout,report.finish.at,report.finish.word);
} catch(error) {
  report.failure=error.message; process.exitCode=1;
  if(page) {
    report.visible=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,84).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  }
  console.log(route,report.failure,report.trace.at(-1),report.errors);
} finally {
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Session stayed open');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
