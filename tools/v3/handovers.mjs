// Each run seeds one old free-roam save, then plays through normal controls twice around a page reload.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { walking } from './firstwalk-miss.mjs';

const [address, out, route = 'meter', ...flags] = process.argv.slice(2), session = 'nine-dragon-v3-save';
const day = flags.includes('--day'), layout = flags.find(f => f==='--small' || f==='--portrait');
const portrait = layout === '--portrait' || layout === '--small', [width,height] = layout === '--small' ? [320,650] : portrait ? [393,852] : [1280,720];
const pi = Math.PI, a = pi*37.5/180;
const soup = route === 'soup', quiet = route === 'quiet', bridge = flags.includes('--cross');
if (bridge && route!=='meter') throw Error('Use --cross with the Hum Street meter');
if (day && soup) throw Error('Soup starts at six in the evening. Leave off --day.');
const site = {
  dragon:['night-market','dragon-gate/head','eaves','small heads',8.8,226.05,108.65,pi],
  meter:['hum-street','the-well/window','shared','supper bell',74.3,215.05,-139.8,-pi/2],
  dyer:['night-market','hum-street/fan','bench','teaching strip',16.4,226.05,102.35,0],
  till:['kitchen-line','night-market/sleeve','seconds','seconds apron',-174.2,250.16,8.65,pi/2],
  ward:['white-wards','four-towers/minute','pad','trolley brake',Math.cos(a)*18.53+Math.sin(a)*1.07,333.965,Math.sin(a)*18.53-Math.cos(a)*1.07-140,pi/2-a],
  seam:['sail-yard','engine-row/gaps','edge','loose seam',-9.5,64.08,-177,pi+8*pi/180],
  kite:['kite-makers','engine-row/gaps','pair','little parcel',187.6,395.18,-201.5,pi],
}[soup ? 'ward' : quiet ? 'dyer' : route];
if (!site || !out || !address) throw Error('Pass the local /one/ URL, a new output directory and dragon, meter, dyer, quiet, till, ward, soup, seam or kite.');
if (soup) { site[2]='table'; site[3]='late soup'; }
if (quiet) { site[2]='private'; site[3]='quiet way'; }
const seller = route === 'dragon'; // The Gate's existing fruit seller provides the only hand here.
const { hostname, origin, protocol } = new URL(address);
if (protocol !== 'http:' || !['localhost','127.0.0.1'].includes(hostname)) throw Error('Local city only');
if (JSON.parse(await ab(session,'session','info','--json')).data?.active) throw Error('Save session busy');
const [district,tale,choice,hand,x,y,z,turn] = site, at = {x,y,z}, facing = turn + pi;
const { kept } = JSON.parse(readFileSync(new URL('../saves/after-mission-6.json',import.meta.url),'utf8'));
const { city } = JSON.parse(readFileSync(new URL('../../pages/city/now.json',import.meta.url),'utf8'));
const source = 'tale/'+tale, key = 'witness/'+source+'/'+(soup ? 'ward' : quiet ? 'dyer' : route), mine = 'test-one.both-hands.mine.1';
kept['test-one.stood'] = { place:'city', at, facing, name:district };
kept['test-one.both-hands.city.1'].parts.time.t = day ? 2100 : 180;
kept['test-one.both-hands.hero.1'].parts.spot = { on:'city', at, facing, ride:null, shape:city };
kept[mine].parts['street-life'] = {v:1, entries:{ [source]:{ step:'finish', result:'won', choice, occurrence:1, paid:[], at:120, updated:120 } }};
mkdirSync(out,{ recursive:true });
const log = { route, city, day, width, height, frames:[], errors:[] }, sleep = ms => new Promise(done => setTimeout(done,ms));
async function wait(test,why,ms=6000) {
  const end = Date.now()+ms;
  do { if (await test()) return; await sleep(190); } while (Date.now()<end);
  throw Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  page.on(m => {
    if (m.method === 'Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') log.errors.push(m.params.args.map(a => a.description ?? a.value).join(' '));
  });
  const { send, eval:read } = page;
  await send('Emulation.setDeviceMetricsOverride',{ width,height,deviceScaleFactor:1,mobile:portrait });
  if (portrait) await send('Emulation.setTouchEmulationEnabled',{ enabled:true, maxTouchPoints:2 });
  const tap = point => send('Input.dispatchTouchEvent',{type:point?'touchStart':'touchEnd',touchPoints:point?[{id:1,...point}]:[]});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    if (window===top && location.origin===${JSON.stringify(origin)} && !sessionStorage.getItem('street-start')) {
      if (localStorage.getItem('${mine}')!==null) throw Error('Use a fresh profile');
      sessionStorage.setItem('street-start','yes');
      for (const [k,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
    }`});
  const state = () => read(`(() => {
    const g = window.one?.game, v = window.one?.visit, m = g?.scene?.getObjectByName('return/${choice}');
    const entries = JSON.parse(localStorage.getItem('${mine}') ?? '{}')?.parts?.['street-life']?.entries;
    const slot = JSON.parse(localStorage.getItem('test-one.both-hands.hero.1') ?? '{}')?.parts;
    return {
      ready:!!g?.hero && !one.veiled && !document.body.classList.contains('loading'),
      hint:[...document.querySelectorAll('.hint-box:not([hidden])')].filter(b=>b.getClientRects().length).map(b=>b.innerText).join(' '),
      pos:g?.hero.pos, yaw:g?.cam.yaw, fighting:g?.fight?.fighting, district:window.one?.mmo?.area?.id, ground:window.one?.town?.inner?.id,
      tale:entries?.['${source}'], saved:entries?.['${key}'], story:v?.quests.step('m7')?.id,
      guide:entries?.['guide/hum-street/quiet'], turn:window.one?.mmo?.pins?.find(p=>p.id==='guide/hum-street/quiet'),
      coins:slot?.person?.coins, meal:slot?.meal, shop:window.one?.mmo?.shop?.id, hour:v?.hour,
      counter:m?.position, moving:m?.children.at(-1)?.matrixWorld.elements, played:v?.earner.person.played,
      hand:g?.hand?.isHeld('interact'), held:window.one?.playing?.prompt?.far,
      line:document.querySelector('.mmo-log .reply')?.innerText,
      arrow:(() => {
        const i=document.querySelector('.mmo-pointer.goal:not([hidden]) i');
        if (!i) return null;
        const s=getComputedStyle(i), p=getComputedStyle(i,'::before');
        return { box:i.getBoundingClientRect().toJSON(), direction:s.transform, visible:[s.opacity,s.display,s.visibility], shape:[p.content,p.background,p.clipPath,p.opacity,p.visibility] };
      })(),
      gap:(() => {
        const h=document.querySelector('.hint-box:not([hidden])')?.getBoundingClientRect();
        const labels=[...document.querySelectorAll('.mmo-pointer.goal:not([hidden]), .mmo-pointer.goal:not([hidden]) span')];
        if (!h || !labels.length) return null;
        return Math.min(...labels.map(l=>{const b=l.getBoundingClientRect();return Math.max(b.left-h.right,h.left-b.right,b.top-h.bottom,h.top-b.bottom);}));
      })()
    };
  })()`);
  const frame = async name => {
    const s = await state();
    log.frames.push({name,...s});
    console.log(name,s.hint,s.district,s.story,s.saved?.choice,s.counter);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,88));
    return s;
  };
  const reply = async name => {
    await sleep(240); // wait for the existing HUD entrance fade
    const fit = await read(`(() => {
      const p=document.querySelector('.mmo-log .reply'), b=p?.getBoundingClientRect();
      if (!p?.innerText || !b || b.left<0 || b.right>innerWidth || b.bottom>innerHeight || p.scrollHeight>p.clientHeight+1 || p.scrollWidth>p.clientWidth+1) return false;
      const other=[...document.querySelectorAll('.mmo-track, .hint-box:not([hidden]), .mmo-toast.on')].filter(x=>x.getClientRects().length);
      return !other.some(x=>{const q=x.getBoundingClientRect(); return q.left<b.right && q.right>b.left && q.top<b.bottom && q.bottom>b.top;});
    })()`);
    const view = await frame(name);
    if (!fit) throw Error('Street reply is missing, clipped or covered by the tracker');
    if (portrait && view.gap !== null && view.gap<5.9) throw Error('Goal overlaps a hand');
    const arrow = view.arrow?.box;
    if (portrait && arrow && (arrow.left<0 || arrow.right>width || arrow.top<0 || arrow.bottom>height)) throw Error('Direction arrow outside the picture');
    return view;
  };
  const press = async (keys,ms) => {
    const start = keys === 'E' ? (await state()).played : 0;
    for (const type of ['keyDown','keyUp']) {
      if (portrait && keys==='E') {
        const at = await read(`(() => {
          const b=[...document.querySelectorAll('.hint-box:not([hidden])')].find(b=>b.getClientRects().length);
          const r=b?.getBoundingClientRect(); return r && {x:r.x+r.width/2,y:r.y+r.height/2};
        })()`);
        if (!at && type === 'keyDown') throw Error('No hand on the glass');
        await tap(type==='keyDown'?at:null);
      } else {
        if (portrait) throw Error('The saved point must leave the hand in reach');
        for (const key of keys) await send('Input.dispatchKeyEvent',{ type,key:key.toLowerCase(),code:'Key'+key,windowsVirtualKeyCode:key.charCodeAt(0) });
      }
      if (keys === 'E' && type === 'keyDown') {
        await wait(async () => {
          const s = await state();
          return s.played-start >= ms/1000 || (soup && s.shop==='late-soup');
        },'Holding E while no active play advanced');
      } else await sleep(type === 'keyDown'?ms:120);
    }
  };
  const enter = async () => {
    let last = 0;
    await wait(async () => {
      if ((await state()).ready) return true;
      if (Date.now()-last<2000) return false;
      const button = await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length && /Play|Continue/.test(b.innerText)).map(b=>{
        const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
      })[0]`);
      if (button) {
        last = Date.now();
        if (portrait) { await tap(button); await sleep(110); await tap(); }
        else for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{ type,...button,button:'left',clickCount:1 });
      }
    },'Could not open '+district,95000);
    await sleep(1400);
    await wait(async () => {
      const s = await state();
      if (s.hint.includes(hand) && s.counter && s.district===district) return true;
      if (s.fighting) { await press('C',130); return false; }
      const dx=x-s.pos.x, dz=s.pos.z-z, dist=Math.hypot(dx,dz);
      if (dist>20) throw Error('Redirected to '+s.district);
      if (dist>.56) {
        const n=Math.round((Math.atan2(dx,dz)+s.yaw)*4/pi);
        await press(['W','WD','D','SD','S','SA','A','WA'][(n%8+8)%8],Math.min(310,Math.max(85,dist*99)));
      }
    },'No reachable '+hand,18000);
    // At 320 px the task and hold boxes share the camera's swipe strip. Check the
    // default arrival view and touch the real hand without steering into the task.
    if (layout !== '--small') await turning(page,width,height,portrait)(turn + (route === 'dyer' ? -.76 : .34));
    await sleep(450);
  };
  async function order(label, buy) {
    await wait(async () => (await state()).shop==='late-soup','The late hatch never opened');
    const price = await read("one.mmo.shop.stock.find(x=>x.id==='wonton-soup')?.price");
    const selector = buy ? '.shop .acts button.main' : '.shop .mmo-x';
    const button = await read(`(() => {
      const b=[...document.querySelectorAll('${selector}')].find(el=>el.getClientRects().length);
      if (!b) return;
      const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,text:b.innerText};
    })()`);
    if (!price || (buy ? !button?.text.includes('Buy for '+price) : !button?.text.includes('Close'))) throw Error('The soup counter has no working '+label+' action');
    await frame(label);
    const {x,y} = button;
    if (portrait) { await tap({x,y}); await sleep(110); await tap(); }
    else for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
    await wait(async () => !(await state()).shop,'The counter stayed up after '+label);
    if (buy) {
      await wait(async () => (await state()).meal?.dish==='wonton-soup','No saved meal after purchase');
      await wait(async () => (await state()).hint.includes(hand),'Did not return to the counter after eating',24000);
    }
    return price;
  }
  async function controls(counter) {
    const sample = () => read(`(() => {
      const {hero,cam}=one.game;
      if (${!!counter} && one.game.scene.getObjectByName('return/shared')?.uuid!==${JSON.stringify(counter ?? null)})
        throw Error('The counter vanished or was rebuilt while crossing the district line');
      return { ...hero.pos, yaw:cam.yaw, dead:hero.dead, grounded:hero.grounded };
    })()`);
    const key = (type,k) => send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
    const finger = (type,p) => send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
    const stick = portrait && await read(`(() => {
      const r=document.querySelector('#touch .ring')?.getBoundingClientRect();
      return r?.width ? {x:r.x+r.width/2,y:r.y+r.height/2} : null;
    })()`);
    if (portrait && !stick) throw Error('Could not find the movement stick');
    const {step,pause} = walking({sample,key,finger,touch:portrait,stick,nap:sleep},210);
    return {step,pause,face:turning(page,width,height,portrait)};
  }
  async function fromBridge(proof) {
    const current = await read("one.game.scene.getObjectByName('return/shared')?.uuid");
    if (!current) throw Error('The meter has no frame');
    const {step,pause,face} = await controls(current), path = log.bridge = [];
    async function to(x,z) {
      await step(x,z,p=>Math.hypot(x-p.x,z-p.z)<.39);
      const p=await pause();
      path.push(p);
      console.log('bridge',p.x.toFixed(2),p.y.toFixed(2),p.z.toFixed(2));
      if (!p.grounded || Math.abs(p.y-215)>.25) throw Error('Lost the upper deck');
      return p;
    }
    try {
      await face(0);
      await to(73.38,-139.8);
      await to(73.38,-150.8);
      await face(pi/2);
      const outside = await to(68.05,-150.8);
      await face(Math.atan2(outside.x-x,outside.z-z)); await sleep(360);
      const crossing = await frame('bridge');
      // The public map keeps Hum Street for its wing. Check the actual
      // ground which loaded beside it and took over at the crossing.
      if (crossing.ground!=='winding-rooms' || crossing.district!==district || crossing.hint.includes(hand))
        throw Error('No crossing into Winding Rooms, a false map name or a remote prompt');
      await face(-pi/2);
      await to(73.38,-150.8);
      await face(pi);
      await to(73.38,-139.8);
      await to(x,z);
      await face(turn);
      await wait(async () => (await state()).hint.includes(hand),'No hand on return from the spool walk');
      await press('E',840);
      const returned = await frame('street');
      if (returned.ground!==district || returned.district!==district || returned.saved?.updated!==proof.updated || returned.saved?.paid?.length ||
          returned.story!=='lift') throw Error('The hand, receipt or campaign changed on the spool walk');
    } finally { await pause(); }
  }
  // Only the apprentices' current mark gives the next destination. No copied route or teleport.
  async function followPair() {
    const {step,pause,face} = await controls();
    const path = log.travel = [];
    let from;
    try {
      for (let i=0; i<32; i++) {
        await wait(async () => {
          const s=await state();
          return s.guide?.result || (s.turn && s.turn.name!==from);
        },'The apprentices stopped at '+from,4600);
        const s = await state();
        if (s.story!=='lift' || s.guide?.occurrence!==1) throw Error('The route took the hero away from his story or started twice');
        if (s.guide?.result) {
          const last = await frame('sill');
          if (last.guide.result!=='won' || last.turn || path.length<18 || last.pos.y>212 || last.pos.x>-28)
            throw Error('The turn markers failed to reach the dyers’ lift');
          return;
        }
        const {name,at} = s.turn;
        if (path.some(x=>x.name===name)) throw Error('Pointed back to '+name);
        if (name==='Round the counter' || name==='Between the diners') await face(-pi/2);
        if (name==='Past the dyer') await face(0);
        if (name==='Turn south') await face(pi);
        if (name==='Along the east wall') await face(0);
        if (name==='Left of the post') await face(pi/2);
        // The keyboard helper releases both axes within .85 × .25 × √2 m.
        const reach = name==='Round the counter' || name==='Past the dyer' ? .31 : .58;
        await step(at.x,at.z,p=>Math.hypot(at.x-p.x,at.z-p.z)<reach);
        const got = await pause();
        path.push({name,at,got}); from = name;
        console.log(name,got.x.toFixed(1),got.y.toFixed(1),got.z.toFixed(1));
        if (Math.abs(at.y-got.y)>1.15) throw Error('Lost the landing at '+name);
        if (name==='Halfway down') {
          await wait(async () => (await state()).turn?.name==='Below the beams','No turn at the midpoint');
          const label = log.letters = await read(`(() => {
            const words=[...document.querySelectorAll('.mmo-sign.friend:not([hidden]):not(.hid) span')].find(s=>s.innerText==='Below the beams');
            const arrows=[...document.querySelectorAll('.mmo-pointer.goal:not([hidden]),.mmo-pointer.goal:not([hidden]) i,.mmo-pointer.goal:not([hidden]) span')];
            if (!words || !arrows.length) return;
            const box=words.getBoundingClientRect().toJSON();
            const gap=Math.min(...arrows.map(a=>{
              const b=a.getBoundingClientRect();
              return Math.max(b.left-box.right,box.left-b.right,b.top-box.bottom,box.top-b.bottom);
            }));
            return {box,gap,shift:words.style.translate};
          })()`);
          await frame('stairs');
          if (!label || label.box.width<10 || label.gap<5.5) throw Error('Stair name under the tracked arrow');
        }
        if (name==='Past the gold vat') await frame('vats');
      }
      throw Error('The route did not end');
    } finally { await pause(); }
  }
  await page.open(address); await enter();
  const before = await frame('before');
  if (before.saved || before.tale?.choice!==choice || !before.hint.includes(hand)) throw Error('Unexpected first offering');
  await press('E',seller ? 170 : 840);
  const used = await frame('used');
  if (!seller) {
    if (!soup && String(used.moving)===String(before.moving)) throw Error('Hand did not move the equipment');
    await wait(async () => (await state()).saved?.choice===choice,'No receipt',12000);
  }
  const saved = (await state()).saved;
  let answer, price;
  if (soup) price = await order('buy',true);
  else {
    await wait(async () => (await state()).line,'The answer was lost under the arrival banner');
    answer = await reply('reply');
  }
  await send('Page.reload'); await sleep(925); await enter();
  const back = await frame('back');
  if ((!seller && (back.saved?.result!=='won' || back.saved?.choice!==choice)) || back.story!==before.story || back.story!=='lift')
    throw Error('Returned to a different handoff or story');
  await press('E',seller ? 170 : 850);
  const again = await frame('again');
  if ((seller ? !!again.saved : (!soup && String(again.moving)===String(back.moving)) || again.saved?.updated!==saved.updated || again.saved.paid.length) || again.tale.choice!==choice)
    throw Error('Repeated input did not work or changed the receipt');
  if (soup) {
    await order('close',false);
    const left = await frame('left');
    if (before.coins-price!==back.coins || back.coins!==left.coins || back.meal?.dish!=='wonton-soup' || back.meal.until!==left.meal?.until)
      throw Error('The night hatch changed a meal or took a second payment');
  } else {
    await wait(async () => { const line=(await state()).line; return line && (seller ? line.includes('paper orange') : line!==answer.line); },'No answer to the repeated press');
    await reply('more');
    if (quiet) await followPair();
    if (bridge) await fromBridge(saved);
  }
  if (log.errors.length) throw Error('Runtime errors');
} catch (e) {
  log.failure = e.message;
  log.visible = await page?.eval('document.body.innerText',4000).catch(()=>'');
  const frame = await page?.shot(width,height,1,88).catch(()=>null);
  if (frame) writeFileSync(join(out,'stopped.jpg'),frame);
  console.error(log.failure,log.visible?.slice(-560),log.errors.slice(0,2)); process.exitCode=1;
} finally {
  page?.close(); await closeSession(session);
  writeFileSync(join(out,'diagnostic.json'),JSON.stringify(log,null,2));
}
