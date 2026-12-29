// One focused city walk. Use a local test server, a fresh output directory and a spare profile.
// The existing staging parameter places Tao at the Hum Street radio. Everything after is input.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [base, out, mode] = process.argv.slice(2);
const portrait = mode === '--portrait', [width,height] = portrait ? [393,852] : [1280,720];
const session = portrait ? 'nine-dragon-v3-save' : 'nine-dragon-v3-readability';
if (!['localhost','127.0.0.1'].includes(new URL(base).hostname)) throw Error('Local city only');
if (JSON.parse(await ab(session,'session','info','--json')).data?.active) throw Error('Readability session busy');
mkdirSync(out,{ recursive:true });
const address = base+'?city=city&stories=all&from=m2.climb&stand=74.67,215.05,-153.89';
const log = { address, frames:[], errors:[], consoleErrors:[] };
const sleep = ms => new Promise(done => setTimeout(done,ms));
const started = Date.now();
async function wait(test, why, limit = 5000) {
  const end = Math.min(started+208000,Date.now()+limit);
  do {
    if (await test()) return;
    await sleep(110);
  } while (Date.now() < end);
  throw Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  page.on(m => {
    if (m.method === 'Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const message = m.params.args.map(a => a.description ?? a.value).join(' ');
      if (!log.consoleErrors.includes(message)) log.consoleErrors.push(message);
    }
  });
  const { send, eval: read } = page;
  const state = () => read(`({
    ready: !!window.one?.game?.hero && !one.veiled && !document.body.classList.contains('loading'),
    body: document.body.innerText,
    hint: [...document.querySelectorAll('.hint-box:not([hidden])')].filter(b=>b.getClientRects().length).map(b=>b.innerText).join(' '),
    on: document.querySelector('.menu .menu-row.on')?.innerText,
    pos: window.one?.game?.hero.pos, yaw: window.one?.game?.cam.yaw,
    wire: window.one?.visit?.file.mine.live.get('wire'), tracked: window.one?.visit?.quests.save.tracked,
    phone: window.one?.game?.scene?.children.find(x=>x.name==='radio')?.children.some(x=>x.name==='Street Wire · handset'),
    pieces: window.one?.game?.scene?.children.filter(x=>x.name.startsWith('Street Wire')).map(x=>x.name)
  })`);
  const shot = async name => {
    const s = await state();
    log.frames.push({ name,...s });
    console.log(name,s.hint,s.on,s.wire?.end);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,88));
    return s;
  };
  const key = (type,k) => send('Input.dispatchKeyEvent',{ type, key:k.length > 1 ? k : k.toLowerCase(),
    code:k.length > 1 ? k : 'Key'+k, windowsVirtualKeyCode:({ Tab:9,Enter:13,Escape:27 })[k] ?? k.charCodeAt(0) });
  const press = async (keys,ms=76) => {
    const chord = /^(Tab|Enter|Escape)$/.test(keys) ? [keys] : [...keys];
    for (const k of chord) await key('keyDown',k);
    await sleep(ms);
    for (const k of chord) await key('keyUp',k);
    await sleep(155);
  };
  const pick = async (label,tap=false) => {
    await wait(async () => (await state()).on,'No menu focus for '+label);
    for (let i=0; i<18; i++) {
      if ((await state()).on?.startsWith(label)) {
        if (!tap) { await press('Enter'); return; }
        // The menu has real buttons. Touch this one in the same viewport as the keyboard walk.
        await send('Emulation.setTouchEmulationEnabled',{ enabled:true, maxTouchPoints:2 });
        await sleep(360);
        const point = await read(`(() => {
          const b=document.querySelector('.menu .menu-row.on'), r=b.getBoundingClientRect();
          const x=r.x+r.width/2, y=r.y+r.height/2;
          return b.contains(document.elementFromPoint(x,y)) ? {x,y,id:1} : null;
        })()`);
        if (!point) throw Error('Unreachable touch row '+label);
        await send('Input.dispatchTouchEvent',{ type:'touchStart', touchPoints:[point] });
        await sleep(100); await send('Input.dispatchTouchEvent',{ type:'touchEnd', touchPoints:[] });
        await sleep(400); return;
      }
      await press('Tab',33);
    }
    throw Error('No row '+label);
  };
  await send('Emulation.setDeviceMetricsOverride',{ width,height,deviceScaleFactor:1,mobile:portrait });
  await page.open(address);
  let last = 0;
  await wait(async () => {
    if ((await state()).ready) return true;
    if (Date.now()-last < 2000) return false;
    const at = await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length && /Play|Continue/.test(b.innerText)).map(b=>{
      const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
    })[0]`);
    if (at) {
      last = Date.now();
      for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{ type,...at,button:'left',clickCount:1 });
    }
    return false;
  },'Could not open Hum Street',110000);
  await sleep(2200);
  const first = await shot('counter');
  if (first.wire?.on || first.wire?.end) throw Error('Expected a clean test hero');
  log.usedCounter = /Street Wire/.test(first.body);
  await press(log.usedCounter ? 'E' : 'Y');
  await wait(async () => /Join the local line/.test((await state()).body),'No notice');
  await shot('opt-in');
  await pick('Join the local line'); await pick('Spare Coil');
  await shot('replies'); await pick('Where are you?');
  const where = await shot('answer');
  if (where.wire.end || where.tracked !== first.tracked) throw Error('Question changed an objective');
  if (/Pin this turn/.test(where.body)) { await pick('Pin this turn'); await shot('pinned'); }
  await press('Escape'); await pick("I'll take this end."); await shot('asked');
  await pick('Back to the street'); await sleep(1300);
  const left = await shot('working');
  if (left.wire?.end?.id !== 'spare-coil' || left.wire.end.kind !== 'round') throw Error('Expected the radio round');
  const back = left.wire.end.place.endsWith('-return');
  const work = async (z,text,name) => {
    for (let i=0; i<20; i++) {
      const { pos,yaw,hint } = await state();
      if (hint?.includes(text)) break;
      const x = 74.37-pos.x, dz = pos.z-z;
      if (Math.hypot(x,dz)<.85) { await sleep(440); continue; }
      const n = Math.round((Math.atan2(x,dz)+yaw)*4/Math.PI);
      await press(['W','WD','D','SD','S','SA','A','WA'][(n%8+8)%8],Math.min(270,Math.max(80,Math.hypot(x,dz)*104)));
    }
    await wait(async () => (await state()).hint?.includes(text),'No '+text);
    await shot(name);
    if (portrait && name==='lamp') {
      // Measure the distance and its unit as drawn text, then the gap left for live partner instructions.
      for (const [w,h] of [[320,694],[393,852]]) {
        await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
        await sleep(320);
        const measured = await read(`(() => {
          const goal = document.querySelector('.mmo-by')?.firstChild, notice = document.querySelector('.mmo-log');
          const track = document.querySelector('.mmo-track');
          if (!goal || !notice || !track) return { missing:true };
          const text = goal.textContent, unit = /\\d+\\s*m$/.exec(text);
          if (!unit) return { missing:true,text };
          const r = document.createRange();
          r.setStart(goal,unit.index); r.setEnd(goal,text.length);
          const hint = [...document.querySelectorAll('.hint-box:not([hidden])')].find(b=>b.getClientRects().length);
          return { width:window.innerWidth,text, gap:track.getBoundingClientRect().left-notice.getBoundingClientRect().right,
            notice:notice.innerText,wire:hint?.innerText,unbroken:r.getClientRects().length===1 };
        })()`);
        (log.measure ??= []).push(measured);
        writeFileSync(join(out,'tracker-'+w+'.jpg'),await page.shot(w,h,1,88));
      }
    }
    await press('E'); await sleep(480);
  };
  await work(back ? -147.1 : -151.7,'Turn the spare contact','contact');
  await work(back ? -151.7 : -147.1,'Test the second lamp','lamp');
  const done = await shot('steady');
  if (done.wire.end || done.wire.met['spare-coil']?.result !== 'together' || done.tracked !== first.tracked) throw Error('Unexpected handoff');
  await press('Y'); await pick('Keep the line quiet',true);
  if (!(await shot('muted')).wire.quiet) throw Error('Touch did not mute the line');
  await pick('Leave the line'); await pick('Back to the street');
  const quit = await shot('left');
  if (quit.wire.on || !quit.wire.quiet || quit.pieces.length) throw Error('Line still open');
  if (!first.phone || !log.usedCounter) throw Error('Handset or its own prompt was missing');
  if (portrait && (log.measure?.length!==2 || log.measure.some(q=>!q.unbroken || q.gap<6 || !q.wire?.includes('second lamp')))) throw Error('Route text overlap');
  if (log.errors.length) throw Error('Runtime error on route');
} catch (e) {
  log.failure = String(e);
  log.visible = await page?.eval('document.body.innerText',4000).catch(()=>'');
  if (page) {
    const frame = await page.shot(width,height,1,88).catch(()=>null);
    if (frame) writeFileSync(join(out,'stopped.jpg'),frame);
  }
  console.error(log.failure,log.visible?.slice(-500),log.errors.slice(0,2));
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(out,'diagnostic.json'),JSON.stringify(log,null,2));
}
