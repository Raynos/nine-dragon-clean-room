// Live service test. Stage only the initial public map stop in a fresh local profile.
// All walking, handling, holds and choices after that are keyboard or emulated touch.
// node tools/v3/supply-play.mjs http://127.0.0.1:54102/one/ <new output> breakfast landscape
// Append "delivery" to a bedding run to wait for a real timetable change.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [base,dir,route='breakfast',layout='landscape',watch] = process.argv.slice(2);
const spots = {
  breakfast:'station-road/travel', bedding:'rope-street/stop', light:'white-wards/travel',
  materials:'sparrow-town/stop', wind:'engine-row/stop',
};
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !spots[route] || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
if(watch && (route!=='bedding' || watch!=='delivery')) throw new Error('Use delivery only at the Rope Street turn.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1';
const session='nine-dragon-v3-firstwalk';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Firstwalk is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, spot:spots[route], errors:[], trace:[] };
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
      if(/supply|counter/i.test(message)) report.errors.push(message);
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
    const l=one.visit.file.mine.live.get("street-life")?.entries;
    return {word:one.playing?.use?.()?.word, body:document.body.innerText, now:one.visit.city.clock.now,
      coins:one.visit.earner.person.coins, beat:l?.['job/supply/${route}'], due:l?.['supply/delivered/${route}']};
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
  await page.initScript(`if(location.origin===${JSON.stringify(url.origin)} && !sessionStorage.getItem('supply-start')) {
    sessionStorage.setItem('supply-start','1'); localStorage.setItem('test-one.spot',${JSON.stringify(spots[route])});
  }`);
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(url.href);
  await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),85,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause }=walking(controls,60), { hint,use,row,face }=hands(controls);
  const go=async (x,z)=>{await step(x,z);await pause();};
  const hold=async(text,ms=840,mid)=>{
    const q=await hint(text);
    if(touch) await finger('touchStart',q); else await key('keyDown','E');
    if (mid) { await nap(ms * .4); await shot(mid); await nap(ms * .6); }
    else await nap(ms);
    if(touch) await finger('touchEnd'); else await key('keyUp','E');
    await nap(300);
  };
  await shot('arrival');
  if(route==='breakfast') {
    await face(1.21);
    await go(182.68,12.4); await shot('load');
    await use('Punched meal slip'); await shot('ticket'); await row('Take the punched slip');
    await use('Mind the bowls'); await row('Pass them through the windows');
    await face(-.95);
    await go(185.45,11.54); await face(0); await shot('sash');
    for(const [i,text] of ['Pass the first bowl','Pass the second bowl','Pass the marked bowl'].entries()) {
      await hold(text,620); await shot('bowl-'+i);
    }
  } else if(route==='bedding') {
    await face(0); await go(-202.65,193.5); await shot('corner');
    await go(-201.4,188.15); await shot('beam');
    await use('A bed on the turn'); await row('Take the blue end');
    await use('Choose a way down'); await row('Hold the turning shelf');
    await hold('Keep the shelf level',1800,'turn');
  } else if(route==='light') {
    await face(-Math.PI);
    await go(17, -133); await go(12.9,-126.87); await shot('hall');
    await use('A stalled trolley'); await row('Take the docket');
    await use('Move the queue'); await row('Make a hand relay');
    await go(15.75,-130.8); await hold('Take the first place');
    await go(12.93,-126.54); await hold('Hand it up the line');
  } else if(route==='materials') {
    await face(-Math.PI);
    await go(191.6,199); await shot('shop');
    await go(192,205.96); await shot('iron');
    await use('A cracked casting'); await row('Check the mark underneath');
    await hold('Sound the bracket');
    await go(192,199.48); await hold('Collect a replacement');
    await go(192,205.96); await hold('Test the new bracket');
    await use('Address the case'); await row('The public worktable');
  } else {
    await face(-Math.PI);
    await go(-226,-138); await shot('cloth');
    await go(-226,-129.55); await shot('parcel');
    await use('Storm parcel'); await row('Take the clipped pattern');
    await use('Ground the line'); await row('Wait for a grounded runner');
    await face(0); await go(-225.6,-134.1); await shot('running');
    await hint('Hand it to the runner',13); await shot('runner'); await hold('Hand it to the runner');
  }
  await shot('receipt');
  const q=report.receipt;
  if(report.errors.length || q.beat?.paid?.length!==1 || q.beat?.choice!==q.due?.choice || !(q.due?.due > q.beat?.at))
    throw new Error('Missing payment, premature or mismatched delivery, or browser exception');
  console.log(route,q.beat.choice,'paid',q.beat.paid,'ETA',Math.round(q.due.due-q.beat.updated));
  if(watch) {
    const started=Date.now();
    for(let i=0;Date.now()-started<220000;i++) {
      const s=await state();
      if(s.now>q.due.due+1) break;
      if(i%8===0) {
        await ab(session,'get','cdp-url');
        await shot('waiting-'+i);
      }
      await nap(4000);
    }
    await use('The blue binding');
    await shot('delivered');
    const d=report.delivered;
    if(report.errors.length || d.now<q.due.due || d.beat.paid.length!==1 || d.coins!==q.coins ||
      d.body.includes('Can you give us the turn?') || !d.body.includes('Ying heard from Coffin Row') ||
      !d.body.includes('Another order comes with the next shift.') || d.body.includes('out for delivery'))
      throw new Error('The load did not arrive cleanly at the next hand-off.');
    console.log('Receipt after',Math.round((Date.now()-started)/1000),'s, at city time',d.now);
  }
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
