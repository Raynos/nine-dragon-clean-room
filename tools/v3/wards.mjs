// A public story start or a complete, unchanged after-M14 save.
// Report misplaced prompts, changes of floor and every failure with the last
// receipt intact. No changes to the character, camera, app clock or save.
// node tools/v3/wards.mjs http://127.0.0.1:54104/one/ new-folder portrait return
// Append after-mission-14 to run from that save instead of a staged visit.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [base, dir, layout = 'desktop', route = 'return', from = 'm7.lift'] = process.argv.slice(2);
const sizes = { desktop: [1440, 900], portrait: [402, 874], landscape: [874, 402] };

const patient = [3.56, 336.84, -120.85];
const starts = {
  controls: patient, return: patient, seats: patient,
  wash: [10.78, 328.21, -156.2], bell: [20.51, 307.13, -149.41],
  eye: [-27.5, 366.11, -128.54], lamp: [16.52, 333.01, -134.7],
};
const chair = 'tale/white-wards/chair', sheet = 'job/white-wards/seam', round = 'job/white-wards/round';
const bell = 'secret/white-wards/bell', eye = 'secret/white-wards/eye';
const job = ({ bell, eye, wash: sheet })[route] ?? chair;
const session = 'nine-dragon-v3-underpass', url = new URL(base);
if (!Object.hasOwn(sizes, layout) || !Object.hasOwn(starts, route) || !dir
    || !['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/one/' || url.hash || url.search)
  throw Error('Give a local /one/ build address, a fresh output directory, layout and route.');
const [width, height] = sizes[layout], touch = layout !== 'desktop';
const saved = from === 'after-mission-14' && JSON.parse(readFileSync(new URL('../saves/after-mission-14.json',import.meta.url),'utf8'));
if (saved && (job !== chair || route === 'lamp')) throw Error('The old save reaches the bench first.');
const start = saved ? saved.is.at : starts[route];
url.search = '?city=city&mute=1&stories=all' + (saved ? '' : '&from=' + encodeURIComponent(from) + '&stand=' + start.join(','));
const busy = async () => JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active;
if (await busy()) throw Error('The private underpass browser is in use.');
mkdirSync(dir);
const report = { route, layout, width, height, start, url: url.href, errors: [], warnings: [], downloads: [], trace: [], shots: {} };
const nap = ms => new Promise(done => setTimeout(done, ms));
async function until(fn, seconds, why) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) { const p = await fn(); if (p) return p; await nap(55); }
  throw Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  const requests = new Map();
  page.on(m => {
    const p = m.params;
    if (m.method === 'Network.requestWillBeSent') requests.set(p.requestId, p.request.url);
    if (m.method === 'Network.loadingFailed') report.downloads.push({ url: requests.get(p.requestId), error: p.errorText, cancelled: p.canceled });
    if (m.method === 'Network.responseReceived' && (p.response.status >= 400 || /edges-files|city(\.v1)?\.gz/.test(p.response.url)))
      report.downloads.push({ url: p.response.url, status: p.response.status, cache: p.response.fromDiskCache });
    if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
      const text = m.params.args.map(a => a.value ?? a.description).join(' ');
      if (m.params.type === 'error' || /not painted|painter broke|white-wards|Preparing |goes on without|failed to load/i.test(text)) report.errors.push(text);
      else report.warnings.push(text);
    }
  });
  await send('Network.enable');
  const sample = async () => {
    const p = await read(`(() => {
      const g=one.game, h=g.hero, r=one.screen.renderer;
      return { ...h.pos, yaw:g.cam.yaw, pitch:g.cam.pitch, eye:g.camera.position.toArray(),
        hp:h.vital.hp, fight:g.fight.fighting, st:h.st,
        passage:g.fight.dens?.passes?.has('white-wards.bridge'), guards:g.fight.foes.filter(q=>q.den==='white-wards.bridge').map(q=>[q.pos.x,q.pos.z,q.awake]), dead:h.dead, grounded:h.grounded, time:g.fight.time, ms:performance.now(),
        calls:r.info?.render?.drawCalls, triangles:r.info?.render?.triangles };
    })()`);
    report.trace.push(p);
    return p;
  };
  const shot = async name => {
    const p = await sample();
    report.shots[name] = { ...p, ...await read(`(() => {
      const g=one.game, cam=g.camera, person=one.visit.earner.person, r=one.screen.renderer;

      const set=g.scene.getObjectByName('Empty duplicate')?.parent, items=[];
      let triangles=0;
      for (const item of set?.children ?? []) if (item.visible) {
        items.push([item.name, ...item.position.toArray(), item.rotation.y]);
        item.traverseVisible(q=>{ if (q.isMesh) triangles+=(q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3; });
      }
      return { body:document.body.innerText, word:one.playing?.use?.()?.word ?? one.playing?.prompt?.text, hour:one.visit.hour,
        coins:person.coins, xp:person.xp, level:person.level, fov:cam.fov, zoom:cam.zoom, items, trianglesHere:triangles,
        entries:one.visit.file.mine.live.get('street-life')?.entries, followed:one.mmo.followed, finds:one.visit.won.finds,
        phone:g.told.phone, gpu:r.backend?.isWebGPUBackend, memory:r.info?.memory, heap:performance.memory?.usedJSHeapSize,
        projection:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements, inputs:window.wardInput };
    })()`) };
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 89));
    report.shots[name].captured = await read('performance.now()');
  };
  const key = (type, k) => send('Input.dispatchKeyEvent', { type, ...(k === ' ' ?
    { code: 'Space', key: ' ', windowsVirtualKeyCode: 32 } :
    { code: 'Key' + k, key: k.toLowerCase(), windowsVirtualKeyCode: k.charCodeAt(0) }) });
  const finger = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const centre = (css, words = '') => read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(words)}));
    if(!e) return null;
    const r=e.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  })()`);
  const press = async p => {
    if (touch) { await finger('touchStart', p); await nap(115); await finger('touchEnd'); }
    else for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button:'left', clickCount:1 });
  };
  if (saved) {
    report.fixture=from;
    await page.initScript(`if (location.origin===${JSON.stringify(url.origin)} && !localStorage.length)
      for (const [k,v] of Object.entries(${JSON.stringify(saved.kept)}))
        localStorage.setItem(k, typeof v==='string'?v:JSON.stringify(v));`);
  }
  await page.open(url.href);
  report.coarse = await read('matchMedia("(pointer: coarse)").matches');
  if (report.coarse !== touch) throw Error('Unexpected pointer type');
  let last=0;
  await until(async () => {
    if (await read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`)) return true;
    if (saved && Date.now()-last>1800) {
      const p=await centre('button',saved.row) ?? await centre('button','Play');
      if(p){last=Date.now();await press(p);}
    }
  }, 75, 'No street after loading');
  await read(`(() => {
    window.wardInput = { touches:0, keys:0, mouse:0 };
    // A tab-local observer. No engine hooks. Include screenshot stalls in
    // the raw trace and retain each capture interval so they can be isolated.
    window.wardFrames = [];
    const record = t => {
      const g=one.game, h=g.hero, r=one.screen.renderer.info, p=h.pos;
      wardFrames.push([t,p.x,p.y,p.z,g.cam.yaw,r.render.drawCalls,r.render.triangles,r.memory?.geometries,
        r.memory?.textures,performance.memory?.usedJSHeapSize]);
      if (wardFrames.length < 18000) window.wardRequest = requestAnimationFrame(record);
    };
    window.wardRequest = requestAnimationFrame(record);
    addEventListener('pointerdown', e => { if(e.isTrusted && e.pointerType === 'touch') wardInput.touches++; }, true);
    addEventListener('keydown', e => { if(e.isTrusted) wardInput.keys++; }, true);
    addEventListener('mousemove', e => { if(e.isTrusted) wardInput.mouse++; }, true);
  })()`);
  await nap(850);
  const button = css => until(() => read(`(() => {
    const b=document.querySelector(${JSON.stringify(css)})?.getBoundingClientRect();
    return b?.width && { x:b.x+b.width/2, y:b.y+b.height/2 };
  })()`), 5, 'Missing control ' + css);
  const stick = touch && await button('#touch .ring:not(.far)');

  const click = async (css, words) => {
    await press(await until(() => centre(css, words), 3, 'No button ' + css + ' ' + words));
    await nap(300);
  };
  const controls = { sample, key, finger, nap, touch, report, stick, centre, press, until };
  const { face: swipe, hint, use, row } = hands(controls), { step, pause, steer } = walking(controls, 210);
  let mouse = width - 60, vertical = height * .5;
  const move = type => send('Input.dispatchMouseEvent', { type, x: mouse, y: vertical, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  async function face(yaw, pitch = -.12) {
    if (touch) await swipe(yaw);
    else if (!await read('!!document.pointerLockElement')) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await move(type);
      await until(() => read('!!document.pointerLockElement'), 3, 'Mouse look did not start');
    }
    for (let i = 0; i < 18; i++) {
      const p = await sample(), dx = p.yaw - yaw, turn = Math.atan2(Math.sin(dx), Math.cos(dx)), tilt = p.pitch - pitch;
      if (Math.abs(turn) < .10 && Math.abs(tilt) < .09) return;
      if (touch) {
        const x = width * .55, y = height * .42;
        await finger('touchStart', { x, y });
        await finger('touchMove', { x: x + Math.max(-55, Math.min(55, turn * 105)), y: y + Math.max(-52, Math.min(52, tilt * 105)) });
        await finger('touchEnd');
      } else {
        mouse += Math.max(-235, Math.min(235, Math.round(turn / .0023)));
        vertical += Math.max(-115, Math.min(115, Math.round(tilt / .0023)));
        await move('mouseMoved');
      }
      await nap(120);
    }
    report.warnings.push('Control stopped short of requested view ' + [yaw, pitch]);
  }
  const look = async (name, x, z, pitch) => {
    const p = await sample();
    await face(Math.atan2(p.x - x, p.z - z), pitch);
    await nap(370);
    await shot(name);
  };

  const entry = id => read(`one.visit.file.mine.live.get('street-life')?.entries?.[${JSON.stringify(id)}]`);
  const phase = (value, id = job) => until(async () => {
    const t = await entry(id);
    return (value === 'done' ? t?.result === 'won' : t?.step === value) && t;
  }, 2, 'Expected ' + id + ' at ' + value);
  const hold = async (word, ms, name) => {
    const p = await hint(word, 3);
    if (touch) await finger('touchStart', p); else await key('keyDown', 'E');
    try {
      const until = Date.now() + ms;
      if (name) { await nap(257); await shot(name); }
      await nap(Math.max(0, until - Date.now()));
    } finally {
      if (touch) await finger('touchEnd'); else await key('keyUp', 'E');
    }
    await nap(320);
  };
  const go = (x,z,d=.36) => step(x,z,p=>Math.hypot(x-p.x,z-p.z)<(touch ? Math.max(.41,d) : d),4500);
  const walk = async (x,z,d) => { await go(x,z,d); return pause(); };
  const ascent = (b,x=-1.18,z=2.35) => {
    const a=(b+.5)*Math.PI/12;
    return [(20.9-z)*Math.cos(a)-x*Math.sin(a), (20.9-z)*Math.sin(a)+x*Math.cos(a)-140];
  };
  const ring = async (from, to, z=2.35) => {
    const dir = to > from ? 1 : -1;
    for (let b=from; b!==to; b+=dir) {
      const [x,w]=ascent(b,-1.18,z);
      const p=await go(x,w,.62);
      if (Math.abs(p.y - 331.04 - (b+1)*23/24)>1.1) throw Error('Wrong turn at ' + b);
    }
    await walk(...ascent(to,-1.18,z));
  };
  await shot('arrival');
  const a = report.shots.arrival;
  if (a.dead || a.phone !== touch || Math.hypot(a.x - start[0], a.y - start[1], a.z - start[2]) > 1.2)
    throw Error('Wrong arrival or controls');
  if (saved) {
    if (a.level!==saved.is.level || a.xp!==saved.is.xp || a.coins!==saved.is.coins) throw Error('Wrong old save');
    await walk(patient[0],patient[2]);
    await shot('bench');
  }
  if (a.entries?.[job]) throw Error('This arrival already has a receipt');
  const follow = async () => {
    if (touch) await click('.mmo-track:not([hidden]), .mmo-journal');
    else { await key('keyDown','J'); await nap(78); await key('keyUp','J'); }
    await click('.quests .mmo-row','The Number on the Chair');
    await shot('journal');
    await click('.quests .acts button','Follow');
    await click('.quests .mmo-x');
    await until(()=>read(`one.mmo.followed===${JSON.stringify(chair)}`),3,'No tracked chair');
  };
  const travel = async (name,y) => {
    if (touch) await click('.mmo-disc');
    else { await key('keyDown','M'); await nap(90); await key('keyUp','M'); }
    await until(()=>centre('.mmo-city button',name),3,'Missing destination ' + name);
    await shot('route-'+name.replaceAll(' ','-'));
    await click('.mmo-city button',name);
    await until(()=>read(`Math.abs(one.game.hero.pos.y-${y})<.7 && one.game.hero.grounded && !one.veiled`),17,'Journey to '+name);
    await nap(540);
  };
  if (job===chair && route!=='lamp') {
    await use('One number',3);
    await shot('ask');
    await row('Leave it');
    if (await entry(chair)) throw Error('Decline started the chair');
    await use('One number',3);
    await row('Take the duplicate');
    await phase('lift');
    await look('patient',3.67,-120.11,-.25);
    await walk(2.79,-122.69);
    await face(1.67,-.23);
    await use('Lift the empty',3);
    await nap(385);
    await shot('lift');
    await hold('pause',810,'resting');
    await hint('Lift the empty',3);
    await phase('lift');
    await shot('cancelled');
    await use('Lift the empty');
    await nap(400);
    await go(.98,-122.04,.53);
    await pause();
    await shot('carried');
    await walk(-1.91,-121.44,touch ? .45 : .33);
    await hold('Set down',896,'landing');
    await phase('look');
    await shot('landed');
    await use('Look back',3);
    await look('back',3.56,-120.85,-.31);
    await phase('wind');
    await go(-2.16,-121.61,.58);
    await walk(-6.35,-123.43);
    await use('Wind on',3);
    const windWord = await until(async () => {
      for (const word of ['Wind ·', 'Hold to wind']) if (await centre('.hint-box',word)) return word;
    },3,'No winding hold');
    await nap(315);
    await shot('leaving');
    await steer(-1,0,(await sample()).yaw);
    await nap(129);
    await pause();
    await phase('wind');
    await hint('Wind on',3);
    await shot('released');
    await use('Wind on');
    await nap(255);
    await hold(windWord,3160,'winding');
    await phase('meter');
    await shot('service');
    if (report.shots.service.coins!==a.coins) throw Error('Paid before fitting');
    if (route!=='controls') {
      await follow();
      await ring(7,-1);
      await shot('to-Hum');
      await travel('Hum Street',215);
      await go(73.27,-164.46,.62);
      await go(73.41,-151,.63);
      await go(73.44,-140,.55);
      await walk(74.97,-137.4);
      await look('meter',75.83,-137.58,-.14);
      await look('counter',75.95,-136.62,-.31);
      await use('Trade the service',3);
      await shot('choice');
      const seats=route==='seats';
      await row(seats ? 'Take three pairs' : 'Take the long spool');
      await phase(seats?'one':'tie');
      await shot('packed');
      await go(73.38,-139.8,.6);
      await go(73.38,-151,.6);
      await go(73.27,-164.46,.6);
      await walk(71.12,-165.7);
      await travel('White Wards',331);
      await ring(-1,7);
      if (seats) {
        for (const [x,z,name,step] of [[-10.41,-125.46,'bone','two'],[-14.03,-127.93,'tooth','three'],[-16.68,-131.98,'foot','done']]) {
          await walk(x,z);
          await hold(step==='done'?'Set the third':'Open a pair',1080,name);
          await phase(step);
        }
      } else {
        await walk(-6.35,-123.43);
        await hold('Fit the return',1130,'fit');
      }
      const done=await phase('done');
      if (done.choice!==route || done.pending || done.paid.join()!=='first') throw Error('Not exactly one paid fitting');
      await nap(550);
      await shot('complete');
      // The fitting is finished. The watch still makes its round and
      // the service crossing is over. Wait until both walk back outside.
      if (seats) await ring(10,7);
      await until(async () => {
        const p=await sample();
        if(p.fight || p.passage) throw Error('Unsafe exit or service not returned');
        await nap(150);
        return p.guards.every(([,z]) => z > -114.2);
      }, 32, 'No gap in the watch');
      await shot('clear');
      await ring(7,5);
      await look('ready',-7.6,-124.9,.15);
      await walk(3.56,-120.85);
      await use('Wait by sixty-two',3);
      await shot('visit');
      if (report.shots.visit.coins<=a.coins || report.shots.visit.coins!==report.shots.complete.coins)
        throw Error('Unexpected payment on return');
      if (seats) {
        await ring(5,3);
        await walk(10.82,-126.46);
        await use('Help with a waiting chair');
        await row('Carry one door');
        await phase('carry', round);
        await use('Lift the folding chair');
        await walk(7.11,-123.99);
        await hold('Set down',860);
        await phase('resume',round);
        await shot('break');
        await use('Carry on');
        await walk(3.43,-121.81);
        await hold('Set down',860);
        const slip=await phase('done',round);
        if (slip.paid.join()!=='job') throw Error('Incorrect wage for the round');
      }
    }
  } else if (route==='lamp') {
    await look('switch',16,-134,-.23);
    await use('Keep the lights');
    await hint('Let the tubes',3);
    await shot('steady');
    await nap(1100);
    await shot('inhale');
    await use('Let the tubes');
    await hint('Keep the lights',3);
    await ring(1,5);
    await look('under',-10,-125,.21);
  }
  if (route==='eye') {
    const targets=[[-.6,1.5],[-2,3],[-2.82,4.6]];
    await use('Read a wall',3);
    await row('Follow the thumbprints');
    await phase('high');
    const jump = async (ms=touch ? 115 : 64) => {
      if (touch) await finger('touchStart',await button('#touch .button.jump'));
      else await key('keyDown',' ');
      await nap(ms);
      if (touch) await finger('touchEnd');
      else await key('keyUp',' ');
    };
    await look('approach',-26.4,-128.45,.22);
    for (const [i,[x,h]] of targets.entries()) {
      const [u,v]=ascent(34,x,-7.4);
      const start=await sample();
      await face(Math.atan2(start.x-u,start.z-v),-.28);
      // The last rise is 1.60 m. Hold the first spring a little longer
      // to avoid clearing the lip of the higher roof beyond the box.
      await jump(i===2 ? 257 : undefined);
      await nap(i===2 ? 35 : 113);
      await go(u,v,.35); await pause();
      await until(async ()=>(await sample()).grounded,2,'Could not land');
      if (i===2 && Math.abs((await sample()).y-369.06)<.3) {
        await shot('short');
        await jump(); await nap(135); await jump(); await nap(290);
        await walk(u,v,.35);
        await until(async ()=>(await sample()).grounded,2,'Could not land on the second spring');
      }
      if (i===2 && (await sample()).y>371.6) {
        await shot('roof');
        const [x,z] = ascent(34,-2.35,-7.48);
        await step(x,z,p=> p.y<372.26 || Math.hypot(x-p.x,z-p.z)<.31,2400);
        await pause();
        await until(async ()=>(await sample()).grounded,2,'Could not drop from the roof');
      }
      await shot('box-'+(i+1));
      if (Math.abs((await sample()).y-366.06-h)>.3) throw Error('Missed box '+(i+1));
    }
    await look('through',...ascent(34,-2.42,-4.75),-.22);
    await use('Look through',3);
    await look('hollow',17.23,-148.4,-.83);
    await look('shaft',0,-140,-1.13);
    // Earlier builds asked for a turn towards the seated woman instead.
    if (!(await entry(eye))?.result) await look('queue',3.56,-120.85,-.75);
    const check=await phase('done');
    if (check.paid.length || check.choice!=='looked') throw Error('Unexpected receipt for the eye');
  }
  if (route==='bell' || route==='wash') {
    if (route==='wash') {
      await use('One sheet still');
      await row('Take a rubbing');
      await phase('match');
      await ring(-4,-26);
      await walk(...ascent(-26,-.84,-1.65));
    }
    await look('cloth',...ascent(-26,-.71,-2.22),-.43);
    if (route==='bell') {
      await use('Turn over the wet towel',3);
      await row('Trace the second');
      await phase('bell');
    } else {
      // A counter can open a second menu as the first gives the pointer
      // back. Use the focused keyboard row on desktop in both menus.
      const choose = async word => {
        if (touch) return row(word);
        await until(() => centre('button.menu-row', word), 3, 'Missing plate ' + word);
        const tap = async k => {
          await key('keyDown',k); await nap(85); await key('keyUp',k); await nap(135);
        };
        for (let n=0; n<4; n++) {
          if (await centre('button.menu-row.on', word)) {
            await tap('E');
            await nap(345);
            return;
          }
          await tap('S');
        }
        throw Error('Could not focus ' + word);
      };
      const counter = async word => {
        for(let n=0; n<2; n++) {
          await use(word,3);
          await nap(460);
          if(await centre('button.menu-row',word)) return choose(word);
          if(await centre('button.menu-row')) break;
        }
        throw Error('No visible counter for ' + word);
      };
      await counter('Match the folded');
      await shot('plates');
      await choose('Two short, one');
      await phase('match');
      await nap(810);
      await counter('Match the folded');
      await choose('One long, two');
      await phase('press');
      await nap(580);
      await counter('Press a new tag');
      await hint('Right',3);
      if (touch) { await finger('touchStart',stick); await finger('touchMove',{x:stick.x+62,y:stick.y}); }
      else await key('keyDown','D');
      try { await hint('Print',3); }
      finally { if (touch) await finger('touchEnd'); else await key('keyUp','D'); }
      await shot('flat');
      await use('Print',3);
      await phase('bring');
    }
    await walk(...ascent(-26,-.89,1.73));
    if (route==='wash') {
      await ring(-26,-2);
      if ((await sample()).fight) {
        await ring(-2,1);
        await nap(1500);
        await ring(1,-2);
      }
      await walk(17.23,-148.4);
      await hold('Fold it',951);
      const tx=await phase('done');
      if (tx.paid.join()!=='job' || tx.choice!=='warm') throw Error('Incorrect sheet pay');
    } else {
      await ring(-26,-9);
      await go(...ascent(-9,-.6,-1.34));
      // There is only 1.44 m between the two pump housings. Step clear
      // of the left plinth and square up to the track before entering.
      const lineUp = async () => {
        const [x,z] = ascent(-9,.09,-2.43);
        await step(x,z,p=>Math.hypot(x-p.x,z-p.z)<.27,2400);
        await pause();
      };
      await lineUp();
      await walk(...ascent(-9,0,-3.14),.45);
      await look('siding',...ascent(-9,-1.49,-3.3),-.31);
      await use('Read the tracks',3);
      await phase('bell');
      await look('parcel',...ascent(-9,0,-5.2),-.64);
      await lineUp();
      await walk(...ascent(-9,.03,-4.82),.6);
      await use('Open',3);
      await until(()=>read("one.visit.won.finds.includes('white-wards.behind-pumps')"),5,'Original parcel stayed closed');
      await shot('collected');
      await walk(...ascent(-9,0,-3.09),.52);
      await use('Lift the spare',3);
      const rx=await phase('done');
      if (rx.paid.length || rx.choice!=='bell') throw Error('Unexpected award for the bell');
      await look('bell',...ascent(-9,-1.49,-3.3),-.22);
      if(report.shots.bell.coins!==report.shots.collected.coins) throw Error('Bell paid for an existing parcel');
    }
  }
  await shot('finish');
  const b=report.shots.finish;
  if (!b.grounded || b.dead) throw Error('Unsafe finish');
  if (!(touch ? b.inputs.touches && !b.inputs.keys : b.inputs.keys)) throw Error('Missing trusted input');
  if (report.errors.length) throw Error('Page exception');
  console.log(layout, route, Object.keys(report.shots).length, 'frames', b.x, b.y, b.z, b.inputs, b.entries?.[job]);
} catch (error) {
  report.failure = error.message;
  if (page) {
    report.fault = await page.eval(`(() => ({ text:document.body.innerText, pos:one?.game?.hero?.pos, fight:one?.game?.fight?.fighting,
      receipt:one?.visit.file.mine.live.get('street-life')?.entries }))()`).catch(() => null);
    await page.shot(width, height, 1, 86).then(data => writeFileSync(join(dir, 'failure.jpg'), data)).catch(() => {});
  }
  console.log(route, report.failure, report.trace.at(-1), report.errors, report.fault?.text?.slice(0,340));
  process.exitCode = 1;
} finally {
  if (page) {
    report.frameFields = ['ms','x','y','z','yaw','calls','triangles','geometries','textures','heap'];
    report.frames = await page.eval('(() => { cancelAnimationFrame(window.wardRequest); return window.wardFrames||[] })()').catch(() => []);
  }
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify(report, null, 2) + '\n');
  await until(async () => !(await busy()), 6, 'Browser did not close');
}
