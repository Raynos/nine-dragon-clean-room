// A local save goes in before boot. After Play, only real key, mouse or touch input, reads and a reload.
// Market and freight wait for their real 36 s signals. Cart and tap start from warning saves.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';

const [address, out, route = 'freight', ...flags] = process.argv.slice(2);
const phone = flags.includes('--phone'), lantern = flags.includes('--lantern');
const [width,height] = phone ? [874,402] : [1280,720];
if ((phone || lantern) && route!=='market') throw Error('Use the market route for the emergency lamp');
const session = 'nine-dragon-v3-save';
const site = {
  market: { id:'blackout', area:'west-market', name:'West Market', at:{x:-215.92,y:250.15,z:138.09}, action:'Read the raised isolators' },
  freight: { id:'blackout', area:'porters-row', name:'Porters’ Row', at:{x:-220.6,y:250.13,z:181.7}, action:'Take the porters’ pennant' },
  cart: { id:'on-the-cart', area:'west-market', name:'West Market', at:{x:-215.83,y:250.15,z:131.48}, action:'Take the handles', seconds:260 },
  tap: { id:'one-tap', area:'the-well', name:'The Well', at:{x:-31.824,y:211.05,z:19.486}, action:'Turn on the tap', seconds:240 },
}[route];
if (!site || !out || !address) throw Error('Use a localhost /one/ URL, a new output directory and freight, market, cart or tap');
const { hostname, origin, protocol } = new URL(address);
if (protocol !== 'http:' || !['localhost','127.0.0.1'].includes(hostname)) throw Error('Local city only');
if (JSON.parse(await ab(session,'session','info','--json')).data?.active) throw Error('Save session busy');
const { kept } = JSON.parse(readFileSync(new URL('../saves/after-mission-6.json',import.meta.url),'utf8'));
const key = 'event/'+site.id, mine = 'test-one.both-hands.mine.1';
kept['test-one.stood'] = { place:'city', at:site.at, facing:0, name:site.name };
kept['test-one.both-hands.city.1'].parts.time.t = 180;
if (route!=='freight') {
  // The page landing and the last calm city footstep are separate records.
  const { city } = JSON.parse(readFileSync(new URL('../../pages/city/now.json',import.meta.url),'utf8'));
  kept['test-one.both-hands.hero.1'].parts.spot = { on:'city', at:site.at, facing:0, ride:null, shape:city };
}
if (site.seconds) {
  const cart = route === 'cart';
  const warning = { step:'warning', occurrence:1, progress:0, who:'', windup:0, paid:[], at:180, updated:180,
    due:kept['test-one.both-hands.hero.1'].parts.person.played+site.seconds, where:cart?'landing/0':'tap',
    load:cart?'12':'can', threats:cart?['cleaver','cleaver']:[] };
  kept[mine].parts['street-life'] = { v:1, entries:{ [key]:warning } };
}
mkdirSync(out,{ recursive:true });
const log = { address,route,width,height,phone,frames:[],errors:[] };
const sleep = ms => new Promise(done => setTimeout(done,ms));
const limit = Date.now()+215000;
async function wait(test,why,ms=6000) {
  const end = Math.min(limit,Date.now()+ms);
  do {
    if (await test()) return;
    await sleep(130);
  } while (Date.now()<end);
  throw Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  page.on(m => {
    if (m.method === 'Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') log.errors.push(m.params.args.map(a => a.description ?? a.value).join(' '));
  });
  const { send,eval:read } = page;
  const grip = () => read(`(() => {
    const g=one.game, all=[...g.extras].filter(e=>e.lamp?.visible && e.lamp.name==='street/blackout/held-lamp');
    const held=all[0];
    if (!held) return null;
    const {who,lamp} = held, {body,pos} = who;
    const hand=body.sockets.gripR.getWorldPosition(lamp.position.clone());
    const bail=lamp.localToWorld(lamp.position.clone().set(0,.52,0));
    const centre=lamp.localToWorld(lamp.position.clone().set(0,.23,0));
    const p=g.hero.pos;
    return {count:all.length,phone:g.told.phone,near:body.group.visible,centre,
      point:centre.clone().project(g.camera),yaw:Math.atan2(p.x-centre.x,p.z-centre.z),
      height:lamp.position.y-pos.y,miss:bail.distanceTo(hand),
      tilt:Math.hypot(lamp.rotation.x,lamp.rotation.z)};
  })()`);
  const measure = async () => {
    const sample = await grip();
    if (!sample || sample.phone!==phone || sample.count!==1 || !sample.near || sample.height<.08 ||
        !(sample.miss<.001) || sample.tilt!==0) throw Error('Emergency grip '+JSON.stringify(sample));
    return sample;
  };
  const state = () => read(`({
    ready: !!window.one?.game?.hero && !one.veiled && !document.body.classList.contains('loading'),
    hint:[...document.querySelectorAll('.hint-box:not([hidden])')].filter(b=>b.getClientRects().length).map(b=>b.innerText).join(' '),
    pos:window.one?.game?.hero.pos, yaw:window.one?.game?.cam.yaw,
    fighting:window.one?.game?.fight?.fighting, down:window.one?.game?.fight?.fighter.down,
    district:window.one?.mmo?.area?.id, played:window.one?.visit?.earner.person.played,
    story:window.one?.visit?.quests.step('m7')?.id,
    event:window.one?.visit?.file.mine.live.get('street-life')?.entries['${key}'],
    stored:JSON.parse(localStorage.getItem('${mine}') ?? '{}')?.parts?.['street-life']?.entries?.['${key}'],
    pennant:window.one?.game?.scene?.getObjectByName('street/blackout/pennant')?.position
  })`);
  const shot = async name => {
    const s = await state();
    log.frames.push({ name,...s });
    console.log(name,s.hint,s.district,s.story,s.event?.step,s.event?.progress,s.event?.due);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,88));
    return s;
  };
  const finger = (type,p) => send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const press = async (keys,ms) => {
    if (phone) {
      // A keystroke changes the active input scheme and moves the hand prompt.
      // Use the thumb stick for approach as well as touch to start and hold.
      const dir = ['W','WD','D','SD','S','SA','A','WA'].indexOf(keys);
      const where = dir>=0 ? '#touch .ring' : keys==='C' ? '#touch .button.attack' : '.hint-box:not([hidden])';
      const p = await read(`(() => {
        const h=[...document.querySelectorAll('${where}')].find(b=>b.getClientRects().length);
        const r=h?.getBoundingClientRect();
        return r && {id:1,x:r.x+r.width/2,y:r.y+r.height/2};
      })()`);
      if (!p) throw Error('No touch action');
      const start = (await state()).played;
      await finger('touchStart',p);
      try {
        if (dir>=0) await finger('touchMove',{x:p.x+54*Math.sin(dir*Math.PI/4),y:p.y-54*Math.cos(dir*Math.PI/4)});
        if (keys==='E') await wait(async () => (await state()).played-start>=ms/1000,'A held touch did not advance the clock');
        else await sleep(ms);
      } finally {
        await finger('touchEnd');
      }
      await sleep(155);
      return;
    }
    for (const type of ['keyDown','keyUp']) {
      for (const k of keys) await send('Input.dispatchKeyEvent',{ type,key:k.toLowerCase(),code:'Key'+k,windowsVirtualKeyCode:k.charCodeAt(0) });
      await sleep(type==='keyDown'?ms:155);
    }
  };
  await send('Emulation.setDeviceMetricsOverride',{ width,height,deviceScaleFactor:1,mobile:phone });
  if (phone) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    if (window===top && location.origin===${JSON.stringify(origin)} && !sessionStorage.getItem('shift-start')) {
      if (localStorage.getItem('${mine}')!==null) throw Error('Use a fresh profile');
      sessionStorage.setItem('shift-start','yes');
      for (const [k,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
    }`});
  const ready = async () => {
    let last = 0;
    await wait(async () => {
      if ((await state()).ready) return true;
      if (Date.now()-last<2000) return false;
      const at = await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length && /Play|Continue/.test(b.innerText)).map(b=>{
        const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
      })[0]`);
      if (at) {
        last = Date.now();
        if (phone) { await finger('touchStart',at); await sleep(105); await finger('touchEnd'); }
        else for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{ type,...at,button:'left',clickCount:1 });
      }
    },'Could not open '+site.name,105000);
    await sleep(2100);
  };
  await page.open(address);
  await ready();
  const first = await shot('arrival');
  if (!site.seconds && first.event) throw Error('Unexpected warning at boot');
  const approach = (at,action=site.action) => wait(async () => {
    const {pos,yaw,hint,district,fighting,down} = await state();
    if (down) throw Error('Down before reaching the '+site.name+' handoff');
    if (hint.includes(action)) return true;
    if (fighting) { await press('C',95); return false; }
    const dx=at.x-pos.x, dz=pos.z-at.z, dist=Math.hypot(dx,dz);
    if (dist>36) throw Error('Redirected to '+district);
    if (dist<.85) { await sleep(420); return false; }
    const n=Math.round((Math.atan2(dx,dz)+yaw)*4/Math.PI);
    await press(['W','WD','D','SD','S','SA','A','WA'][(n%8+8)%8],Math.min(345,Math.max(95,dist*105)));
  },'No visible action for '+action,action!==site.action?18000:site.seconds?55000:79000);
  await approach(site.at);
  if (!site.seconds) await sleep(3300);
  const offered = await shot('offer');
  if (offered.district!==site.area || offered.event?.step!=='warning') throw Error('Wrong district or warning');
  if (lantern) log.offerGrip = await measure();
  await press('E',290);
  if (route==='market') {
    // Read the visible instruction. A different save seed can change the correct branch.
    const feeds = { 'one ridge':{x:-216.78,z:139.55}, 'two studs':{x:-214.54,z:138.35}, 'a raised ring':{x:-216.17,z:136.41} };
    const tells = () => read('document.body.innerText.match(/Feel for (one ridge|two studs|a raised ring)/)?.[1]');
    await wait(tells,'No visible isolator cue');
    const cue = await tells();
    await approach(feeds[cue],'Isolate '+cue);
    await shot('pattern');
    await press('E',780);
  }
  const active = s => s?.occurrence===1 && !s.result && !s.paid.length &&
    (route==='cart' ? s.step==='push' : route==='tap' ? s.step==='fill' && s.progress>0 :
      s.progress===1 && (route==='market' ? s.who!=='freight' && s.load==='0' : s.who==='freight'));
  await wait(async () => active((await state()).event),'No progress after E',10500);
  if (route==='cart') {
    await wait(async () => {
      const {event,pos,yaw,hint} = await state();
      if (event?.progress>=1) return true;
      if (!hint.includes('Let go')) throw Error('The cart slipped before the first landing');
      // Walk along the first bend, maintaining the centre of the street.
      const n=Math.round((Math.atan2(-214.12-pos.x,pos.z-123.7)+yaw)*4/Math.PI);
      await press(['W','WD','D','SD','S','SA','A','WA'][(n%8+8)%8],380);
    },'No first landing',12000);
  }
  await wait(async () => {
    const {stored} = await state();
    return active(stored) && stored.progress>=1;
  },'No checkpoint persisted',18000);
  const launch = await shot('launched');
  await send('Page.reload');
  await sleep(850);
  await ready();
  const second = await shot('continued');
  if (!active(second.event) || second.event.progress<launch.stored.progress) throw Error('Lost the handoff');
  if (!site.seconds && !(Math.abs(second.event.due-offered.event.due)<1)) throw Error('Lost blackout deadline');
  if (route==='freight' && !(offered.pennant?.y>250 && second.pennant?.y<217)) throw Error('Lost freight pennant');
  if (route==='tap' && launch.stored.load==='yard' && (!second.fighting || second.event.load!=='yard')) throw Error('Lost the toll yard');
  if (route==='cart') {
    // A loaded cart waits at the landing. Tao has to take it back in his hands.
    if (second.event.load!==launch.stored.load || second.event.threats?.length) throw Error('Changed cargo or repeated opening fight');
    await approach({x:-214.75,z:126.58});
    await press('E',115);
    await wait(async () => (await state()).hint.includes('Let go'),'Cannot take the saved cart');
    await shot('rejoined');
  }
  if (second.story!==first.story || second.story!=='lift') throw Error('Story changed');
  if (lantern) {
    await measure();
    // Frame both travel directions. The old single-position view lost the
    // lantern at the next hatch, although it was still in the worker’s hand.
    const {pos} = await state();
    const middle = Math.atan2(pos.x + 218.6, pos.z - 137.22);
    await turning(page,width,height,phone)(middle + (flags.includes('--profile') ? .51 : 0));
    await sleep(370);
    const points = log.grips = [];
    for (let i=0;i<12;i++) { points.push(await measure()); await sleep(60); }
    await shot('carrier');
    for (const {point:{x,y,z}} of points)
      if (Math.abs(x)>1 || Math.abs(y)>1 || z<0 || z>1) throw Error('The lantern was outside the camera');
  }
  if (log.errors.length) throw Error('Runtime error on route');
} catch(e) {
  log.failure = e.message;
  log.stopped = await page?.eval(`({ pos:window.one?.game?.hero.pos,district:window.one?.mmo.area?.id,
    event:window.one?.visit?.file.mine.live.get('street-life')?.entries['${key}'] })`,4000).catch(()=>null);
  log.visible = await page?.eval('document.body.innerText',4000).catch(()=>'');
  const frame = await page?.shot(width,height,1,88).catch(()=>null);
  if (frame) writeFileSync(join(out,'stopped.jpg'),frame);
  console.error(log.failure,log.visible?.slice(-500),log.errors.slice(0,2));
  process.exitCode=1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(out,'diagnostic.json'),JSON.stringify(log,null,2));
}
