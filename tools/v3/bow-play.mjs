// Continue a real public run on the unmodified Play URL. Install the entire
// historical save exactly once, before boot. All play after boot is by device.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { inventory, rail } from './bow-rail.mjs';

const [address, dir, layout = 'desktop', mode = 'smith', after = 'm3', profile] = process.argv.slice(2);
const sizes = new Map([['desktop', [1440, 900]], ['portrait', [402, 874]], ['landscape', [874, 402]]]);
if (!dir || !sizes.has(layout) || !address || new URL(address).search || new URL(address).hash) throw Error('Give the normal Play URL, a new directory, and desktop, portrait or landscape');
const [width, height] = sizes.get(layout), touch = layout !== 'desktop', session = 'nine-dragon-v3-bow';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('Bow session is already open');
mkdirSync(dir);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
if (!/^m(1|2|3|18|19|20)$/.test(after)) throw Error('Expected the name of a real Continue');
const campaign = mode === 'original';
const fixture = campaign ? '../../tests/v3/coach/m2.json' : '../chain/kept/' + after + '.json';
const { kept, is, row } = JSON.parse(readFileSync(profile || new URL(fixture, import.meta.url)));
if (!kept || row !== 'Continue') throw Error('Needs the original Continue profile');
if (!!profile !== ['king','car','loss','inventory'].includes(mode)) throw Error('Use the complete saved result of a smith run for follow-up routes');
const level = is?.level ?? JSON.parse(kept['test-one.both-hands.hero.1']).parts.person.level;
const trace = { layout, width, height, touch, mode, after, errors: [], warnings: [] };
let page, snapshot;
try {
  page = await connect(await browserUrlAsync(session));
  const { eval: read, send } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') trace.errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === "Runtime.consoleAPICalled" && ["error","warning"].includes(m.params.type)) trace.warnings.push(m.params.args.map(a=>a.value??a.description).join(" ")); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const until = async (query, seconds = 10) => {
    const end = Date.now() + seconds * 1000;
    do { const v = await read(query, 30000); if (v) return v; await wait(100); } while (Date.now() < end);
    throw Error('Timed out waiting for ' + query.slice(0, 140));
  };
  const capture = async (name, delay = 300) => {
    await wait(delay); // Allow the menu's entrance and Bag's opacity transition to settle.
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 90));
  };
  const click = async (selector, label = '') => {
    await wait(200);
    const { x, y } = await until(`(() => {
      const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find(b => !b.disabled && b.getClientRects().length && b.innerText.startsWith(${JSON.stringify(label)}));
      if (!e) return;
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2 };
    })()`);
    if (touch) {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = async code => {
    const key = code.replace(/^(Key|Digit)/, '');
    for (const type of ['keyDown', 'keyUp']) {
      await send('Input.dispatchKeyEvent', { type, code, key: key.toLowerCase(), windowsVirtualKeyCode: key.charCodeAt(0) });
      await wait(140);
    }
  };

  const load = await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (window === top && location.origin === ${JSON.stringify(new URL(address).origin)}) for (const [k, v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));`,
  });
  await page.open(address);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: load.identifier });
  await until('!!document.querySelector("#phone button, .menu[data-page=title]")', 60);
  if (await read('!!document.querySelector("#phone button")')) await click('#phone button', 'Play');
  await until('!!document.querySelector(".menu[data-page=title]")', 40);

  trace.title = await read('document.querySelector(".menu[data-page=title]").innerText');
  if (!trace.title.includes('level ' + level)) throw Error('Unexpected level on Continue');
  await click('.menu-row', 'Play');
  await until('!!window.one?.game?.hero && !one.veiled && document.body.classList.contains("mmo-on")', 120);
  if (campaign) await until("one.visit.file.mine.live.get('beat').at.m2 === 'king' && one.playing.hands === 'all' && one.game.hero.pos.y > 281", 70);
  else await wait(1800);
  trace.device = await read('({phone:one.game.told.phone, webgpu:!!one.screen.renderer.backend.isWebGPUBackend, agent:navigator.userAgent, bundle:document.querySelector("script[type=module][src]")?.src})');
  const state = () => read(`(() => {
    const {game:g, mmo, haul, input} = one, {fighter:f}=g.fight, a = f.arc;
    return {pos:g.hero.pos, h:g.hero.st, yaw:g.cam.yaw, pitch:g.cam.pitch, fov:g.camera.fov, level:haul.level, coins:mmo.coins, frame:g.fight.time, harness:haul.harness,
     hp:f.hp, enemies:g.fight.foes.filter(q=>q.awake).map(q=>({id:q.id, hp:q.hp, kind:q.kind.id, at:q.pos})),
     drawn:f.drawn, charge:f.charge, sight:f.sights, ammo:f.ammo, held:a?.banked, restricted:a?.restriction, fitted:f.worn.fit,
     hand:input.device, ranged:input.rangedMode, lock:input.pointerLocked, coarse:matchMedia('(pointer: coarse)').matches, shop:mmo.shop?.name, controls:document.body.innerText.slice(-750) };
  })()`);
  snapshot = state;
  trace.start = await state();
  if (trace.start.level !== level || trace.start.coarse !== touch || trace.device.phone !== touch || !trace.device.webgpu) throw Error('Wrong hero, device or renderer');
  await capture('street');
  if (campaign) {
    if (trace.start.harness || trace.start.fitted || trace.start.drawn !== 'melee') throw Error('M2 unexpectedly offers the Arc');
    if (touch) await click('#touch .button.attack'); else { await key('KeyF'); await key('Digit5'); await key('KeyC'); }
    await wait(800);
    trace.end = await state();
    trace.original = await read("({at:one.visit.file.mine.live.get('beat').at, train:!!one.game.scene.getObjectByName('the 6:10 on its way'), buttons:[...document.querySelectorAll('#touch .button')].filter(b=>b.getClientRects().length).map(b=>b.getAttribute('aria-label'))})");
    await capture('blade');
    if (trace.end.drawn !== 'melee' || trace.end.ranged || trace.end.pos.x >= trace.start.pos.x || !trace.original.train || trace.original.buttons.includes('Draw Arc')) throw Error('Expected the moving original M2 with the blade');
  } else if (mode === 'survey') {
    trace.near = await read(`one.mmo.marks.filter(m=>m.at&&Math.hypot(m.at.x-one.game.hero.pos.x,m.at.y-one.game.hero.pos.y,m.at.z-one.game.hero.pos.z)<15).map(({id,name,at})=>({id,name,at}))`);
    trace.terrace = await read(`Array.from({length:17},(_,i) => Array.from({length:10},(_,q)=>{
      const s=10+i, x=160.05+.6795*s-.7337*q, z=35.56+.7337*s+.6795*q, hit=one.game.fight.phys.cast(x,194.4,z,0,-1,0,3);
      return hit?Number((194.4-hit.t).toFixed(2)):null;
    }))`);
  } else if (['smith', 'king', 'car', 'loss', 'inventory'].includes(mode)) {
    const check = (condition, message) => { if (!condition) throw Error(message); };
    const mouse = { x: width * .5, y: height * .5 };
    const move = (x, y) => { Object.assign(mouse, { x, y }); return send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); };
    const button = (type, name = 'left') => send('Input.dispatchMouseEvent', { type, ...mouse, button: name, clickCount: 1 });
    const point = selector => until(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e?.getClientRects().length) return null;
      const r=e.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; })()`);
    const finger = (type, pos) => send('Input.dispatchTouchEvent', { type, touchPoints: pos ? [{ id: 1, ...pos }] : [] });
    const held = new Set();
    const down = async (code, is) => {
      if (held.has(code) === is) return;
      const key = code.slice(-1);
      await send('Input.dispatchKeyEvent', { type: is ? 'keyDown' : 'keyUp', code, key: key.toLowerCase(), windowsVirtualKeyCode: key.charCodeAt(0) });
      if (is) held.add(code); else held.delete(code);
    };
    const lock = async () => {
      if (touch) return;
      if (!await read('!!document.pointerLockElement')) {
        await move(width * .5, height * .5);
        await button('mousePressed'); await button('mouseReleased');
        await until('!!document.pointerLockElement');
      }
    };
    const draw = async () => {
      if (touch) await click('#touch .button.draw'); else await key('KeyF');
      await until('one.game.fight.fighter.arc.drawn && one.game.fight.fighter.fp > .9 && one.input.rangedMode');
    };
    const sights = async () => {
      if (touch) await click('#touch .button.aim');
      else { await button('mousePressed', 'right'); await button('mouseReleased', 'right'); }
    };
    const trigger = async on => {
      if (touch) await finger(on ? 'touchStart' : 'touchEnd', on ? await point('#touch .button.fire') : null);
      else await button(on ? 'mousePressed' : 'mouseReleased');
    };
    const use = async () => touch ? click('.hint-box.pressed-here') : key('KeyE');
    const arrive = async mark => {
      const stick = touch && await point('#touch .ring');
      let fingerOn = false;
      const walk = async (x = 0, z = 0, yaw = 0) => {
        const d = Math.hypot(x, z) || 1;
        const u = (x * Math.cos(yaw) - z * Math.sin(yaw)) / d, v = (-x * Math.sin(yaw) - z * Math.cos(yaw)) / d;
        if (touch) {
          if (!x && !z) { if (fingerOn) await finger('touchEnd'); fingerOn = false; return; }
          if (!fingerOn) { await finger('touchStart', stick); fingerOn = true; }
          await finger('touchMove', { x: stick.x + u * 48, y: stick.y - v * 48 });
        } else {
          for (const [code, is] of [['KeyW', v > .38], ['KeyS', v < -.38], ['KeyA', u < -.38], ['KeyD', u > .38]]) await down(code, is);
        }
      };
      trace.walk = [];
      for (let n = 0; n < 90; n++) {
        const { pos, yaw } = await state();
        if (n % 5 === 0) trace.walk.push({pos, yaw});
        const x = mark.x - pos.x, z = mark.z - pos.z;
        if (Math.hypot(x, z) < .84 || Math.hypot(x, z) < 1.7 && await read("!![...document.querySelectorAll('.hint-box')].find(e=>!e.hidden && /Meet the smith/i.test(e.textContent))")) break;
        await walk(x, z, yaw); await wait(70);
      }
      await walk(); await wait(270);
    };
    const turn = async (who = 'plate') => {
      trace.aim = [];
      for (let i = 0; i < 14; i++) {
        const r = await read(`(()=>{ const g=one.game, f=g.fight.fighter, p=f.eye;
          const foe=g.fight.foes.filter(q=>q.awake && q.alive).sort((a,b)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z)-Math.hypot(b.pos.x-p.x,b.pos.z-p.z))[0];
          const t=${who==='plate'?'f.arc.range.rings[1]':'{...foe.pos,y:foe.pos.y+foe.kind.height*.7}'}, d=Math.hypot(t.x-p.x,t.z-p.z);
          const yaw = g.cam.yaw - Math.atan2(p.x-t.x,p.z-t.z);
          return {x:Math.atan2(Math.sin(yaw),Math.cos(yaw)), y:g.cam.pitch-Math.atan2(t.y-p.y,d), lock:one.input.pointerLocked, sens:one.input.mouseSens, turn:one.input.touchSens};
        })()`);
        trace.aim.push(r);
        const len = Math.hypot(r.x, r.y);
        if (len < (who === 'plate' ? .024 : .063)) return;
        if (!touch) {
          const k = Math.min(170 / len, 1 / r.sens);
          await move(mouse.x + Math.round(r.x * k), mouse.y + Math.round(r.y * k));
        } else {
          const p = { x: width * .56, y: height * .36 };
          const k = Math.min(width * .18, Math.max(len / r.turn / 1.85, (Math.sqrt(.75 ** 2 + .14 * len / r.turn) - .75) / .07)) / len;
          await finger('touchStart', p);
          await finger('touchMove', { x: p.x + r.x * k, y: p.y + r.y * k });
          await finger('touchEnd');
        }
        await wait(who === 'plate' ? 200 : 80);
      }
      throw Error('Could not aim at the ' + who);
    };
    const pane = '.mmo-pane.shop.on', choice = pane + ' .mmo-row', acts = pane + ' .acts button';
    const before = trace.start;
    if (!profile) check(!before.harness?.lesson && !before.fitted && before.drawn === 'melee', 'Expected an untrained hero');
    trace.mark = await until(`one.mmo.marks.find(m=>m.id.endsWith('wire-smith'))?.at`, 20);
    await arrive(trace.mark);
    trace.at = await state(); await capture('smith');
    await until(`[...document.querySelectorAll('.hint-box')].some(e=>!e.hidden && /Meet the smith/i.test(e.textContent))`);
    await use();
    await until(`!!document.querySelector('${pane}')`);
    if (profile) {
      const route = mode === 'inventory' ? inventory : rail;
      await route({ mode, trace, touch, read, check, until, state, capture, wait, use, click, choice, acts, key, pane, lock, draw, turn, trigger });
    } else {
      await click(choice, 'Arc crossbow');
      trace.card = await read(`document.querySelector('${pane}').innerText`);
      await capture('offer');
      check(/finisher/.test(trace.card) && /Try the Arc first/.test(trace.card), 'Missing comparison before practice');
      await click(choice, 'Try the Arc'); await click(acts, 'Try the Arc');
      await until('one.game.filmed', 8);
      await wait(500); await capture('hands');
      const dummy = () => read(`(() => {
        const g = one.game, target = g.scene.getObjectByName('The smith’s practice dummy');
        if (!target) return null;
        return {time:g.fight.time, place:target.position, visible:target.visible, camera:g.camera.position,
          parts:target.children.map(q=>({shown:q.visible, material:q.material.visible, glow:q.material.emissiveIntensity,
            angle:q.rotation.x, position:q.matrixWorld.elements.slice(12,15), ready:q.geometry.boundingSphere?.radius}))};
      })()`);
      await wait(940); await capture('demonstrate', 60);
      trace.plates = await dummy();
      await wait(680); await capture('transfer', 0);
      trace.transfer = await dummy();
      await until('one.game.fight.fighter.arc.range?.shown && !one.game.filmed && !one.game.fight.fighter.arc.restriction', 30);
      trace.borrowed = await state();
      check(!trace.borrowed.harness.lesson, 'The demonstration alone gave credit');
      await capture('loan');
      await lock(); await draw();
      await capture('sight');
      await turn();
      await trigger(true);
      await until('one.game.fight.fighter.charge === 1');
      trace.charged = await state();
      await capture('charged');
      await trigger(false);
      await until('one.game.fight.fighter.arc.range?.joined && one.haul.harness.lesson', 6);
      trace.joined = await state();
      await capture('joined', 0);
      check(!trace.joined.harness.owned.length && trace.joined.harness.rounds === 4 && trace.joined.ammo === 3, 'Loan spent own bolts or bypassed fitting');
      await use(); await until(`!!document.querySelector('${pane}')`);
      await click(choice, 'Arc crossbow'); await capture('fitting');
      await click(acts, 'Buy for 72');
      await until('one.haul.harness.active === "arc"');
      await capture('bought');
      await click(pane + ' .mmo-x');
      await until('!one.input.blocked && !one.mmo.shop && !one.game.fight.fighter.arc.restriction');
      trace.bought = await state();
      check(trace.bought.coins + 72 === before.coins && trace.bought.fitted === 'arc' && trace.bought.ammo === 4, 'Sale or real magazine failed');
      const earned = await until(`(() => {
        const kept=Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('test-one.')));
        const hero=JSON.parse(kept['test-one.both-hands.hero.1']);
        if(hero.parts.bow?.active === 'arc') return kept;
      })()`);
      writeFileSync(join(dir, 'earned.json'), JSON.stringify({ row: 'Continue', source: 'Paid fitting on the Red Door terrace', kept: earned }, null, 2));
      await lock(); await draw();
      await sights(); await until('one.game.fight.fighter.sights === 1');
      trace.sights = await state();
      await capture('equipped');
      await trigger(true); await wait(45); await trigger(false);
      await until('one.haul.harness.rounds === 3');
      await sights(); await until('one.game.fight.fighter.sights === 0');
      if (touch) {
        await finger('touchStart', await point('#touch .button.aim')); await until('one.game.fight.fighter.reloading > 0'); await finger('touchEnd');
      } else await key('KeyR');
      await until('one.haul.harness.rounds === 4');
      trace.reload = await state();
      await trigger(true); await until('one.game.fight.fighter.charge === 1');
      if (touch) {
        await send('Emulation.setDeviceMetricsOverride', { width: height, height: width, deviceScaleFactor: 2, mobile: true });
        await finger('touchEnd');
      } else { await key('KeyF'); await trigger(false); }
      await until('!one.input.rangedMode && one.game.fight.fighter.drawn === "melee" && !one.game.cam.aims');
      await wait(350); trace.end = await state();
      check(trace.end.ammo === 4 && trace.end.sight === 0 && trace.end.charge === 0, 'A cancelled shot consumed ammunition or kept the sight');
      if (!touch) await capture('stowed');
      if (layout === 'portrait') {
        // Return to the upright screen and use this same paid fitting while
        // the smith is still at hand. Keep the street result separately.
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
        await until('innerWidth === ' + width + ' && !one.input.blocked');
        await wait(350);
        await use(); await until(`!!document.querySelector('${pane}')`);
        trace.rehearsal = {};
        await rail({ mode: 'king', trace: trace.rehearsal, touch, read, check, until, state, capture, wait, use, click, choice, acts, key, pane, lock, draw, turn, trigger });
      }
    }
  } else throw Error('No such route');
  if (trace.errors.length) throw Error('Page errors');
} catch (e) {
  trace.failure = e.message;
  if (page && snapshot) trace.stopped = await snapshot().catch(() => null);
  if (page) await page.shot(width, height, 1, 90).then(b=>writeFileSync(join(dir, "stopped.jpg"), b)).catch(()=>{});
  if (page) trace.visible = await page.eval('document.body.innerText', 4000).catch(() => '');
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify(trace, null, 2) + '\n');
  console.log({ dir, start: trace.start?.pos, outcome: trace.failure || trace.end || mode, errors: trace.errors, warnings: trace.warnings.length });
}
