// Serve a built site on 54110. Use an isolated agent-browser session.
// node tools/v3/camera/walk.mjs <new-output-folder> desktop route.json
// A route can be live from Play, or explicitly staged. No camera writes,
// time advance, button callbacks, rewards, mission edits or AI changes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../../media/cdp.mjs';
import { cover, seatOf } from './readback.mjs';
import { observe } from './trace.mjs';
import { turning } from './turn.mjs';

const [dir, layout, file] = process.argv.slice(2);
const sizes = { desktop: [1440, 900], portrait: [402, 874], landscape: [874, 402] };
const [width, height] = sizes[layout], touch = layout !== 'desktop';
const route = JSON.parse(readFileSync(file, 'utf8')), session = 'nine-dragon-v3-camera';
const started = Date.now(), staged = route.steps.some(s => s.stage || s.trial);
const report = { layout, width, height, touch, staged, route, events: [], trials: [], errors: [],
  build: process.env.CAMERA_BUILD, console: [] };
const address = 'http://127.0.0.1:54110/one/' + (staged ? '?city=city&mute=1' : '');
const delay = ms => new Promise(ok => setTimeout(ok, ms));
const json = value => JSON.stringify(value, (_, x) => typeof x === 'number' ? +x.toFixed(5) : x);
async function until(probe, message, secs = 10) {
  const end = Date.now() + secs * 1000;
  do {
    const result = await probe();
    if (result) return result;
    await delay(40);
  } while (Date.now() < end);
  throw new Error(message);
}
mkdirSync(dir);
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('Session already in use');
let page;
const timeout = setTimeout(async () => {
  page?.close();
  await closeSession(session);
  console.error('Camera route exceeded its session');
  process.exit(1);
}, 260000);
try {
  page = await connect(await browserUrlAsync(session));
  const turn = turning(page, width, height, touch);
  const { send, eval: read } = page;
  page.on(m => {
    if (m.method === 'Runtime.exceptionThrown') {
      const e = m.params.exceptionDetails;
      report.errors.push(e.exception?.description ?? e.text);
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      report.console.push(m.params.args.map(a => a.description ?? String(a.value)).join(' '));
  });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (route.save) {
    const { kept } = JSON.parse(readFileSync('tools/saves/' + route.save + '.json', 'utf8'));
    const store = Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
    await page.initScript(`if (location.protocol === 'http:' && !sessionStorage.getItem('camera-walk')) {
      sessionStorage.setItem('camera-walk', '1');
      for (const [k, v] of Object.entries(${JSON.stringify(store)})) localStorage.setItem(k, v);
    }`);
  }
  await page.open(address);
  const centre = (selector, text = '') => read(`(() => {
    const el = [...document.querySelectorAll(${json(selector)})].find(e => e.getClientRects().length && !e.disabled && e.innerText.includes(${json(text)}));
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, label: el.innerText };
  })()`);
  const finger = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ id: 1, x, y }] });
  const press = async ({ x, y }) => {
    if (touch) { await finger('touchStart', x, y); await finger('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = (type, letter) => send('Input.dispatchKeyEvent', { type, key: letter.toLowerCase(),
    code: letter === ' ' ? 'Space' : 'Key' + letter, windowsVirtualKeyCode: letter.charCodeAt(0) });
  const action = async (letter, selector, text = '') => {
    if (touch) await press(await until(() => centre(selector, text), 'No ' + selector + ' ' + text));
    else { await key('keyDown', letter); await delay(80); await key('keyUp', letter); }
  };
  if (!staged) {
    for (let i = 0; i < 2; i++) {
      const play = await until(() => centre('button', 'Play'), 'No Play', 30);
      await press(play);
      if (!/anyway/.test(play.label)) break;
      await until(() => read('!document.getElementById("phone")'), 'Phone note still open');
    }
  } else if (touch) {
    const play = await centre('button', 'Play anyway');
    if (play) await press(play);
  }
  await until(() => read('!!window.one?.game?.hero && !!window.__city && !one.veiled && !document.body.classList.contains("loading")'), 'No city', 100);
  // Play moves from the title's lens into the street before handing over control.
  await until(() => read('!one.game.filmed && !one.input.blocked'), 'Title never released the camera', 25);
  report.tier = await read(`({ coarse: matchMedia("(pointer: coarse)").matches, phone: one.game.told.phone,
    dpr: devicePixelRatio, renderer: __city.dress.city?.phone, gpu: one.screen.renderer.backend?.isWebGPUBackend })`);
  if (report.tier.coarse !== touch || report.tier.phone !== touch || report.tier.renderer !== touch) throw new Error('Wrong tier');
  await read('(' + observe.toString() + ')()');
  const state = () => read(`(() => {
    const g = one.game, h = g.hero, { x, y, z } = h.pos, hint = document.querySelector('.hint-box:not([hidden])');
    return { ms: cameraLog.time(), x, y, z, grounded: h.grounded, yaw: g.cam.yaw, film: g.filmed, fov: g.camera.fov,
      dead: h.dead, action: h.st, flies: h.flies, fighting: g.fight.fighting, hint: hint?.innerText };
  })()`);
  async function event(name, extra) {
    const data = { name, ...await state(), ...extra };
    report.events.push(data);
    console.log(name, data.ms, [data.x, data.y, data.z].map(n => +n.toFixed(2)), data.hint ?? '');
  }
  const shot = async name => {
    await event(name);
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, touch ? .5 : 1, 88));
  };
  async function deed({ deed, ms = 110, advance = false, during, count = 1, gap = 330 }) {
    const letter = { jump: ' ', grapple: 'Q', attack: 'C', parry: 'X' }[deed];
    if (!letter || (advance && count > 1)) throw new Error('Unknown action ' + deed);
    const hand = touch && await until(() => centre('#touch .button.' + deed), 'No ' + deed, 4);
    const stick = touch && advance && await until(() => centre('#touch .ring'), 'No stick');
    const points = [];
    const fingers = type => send('Input.dispatchTouchEvent', { type, touchPoints: points });
    await event(deed, { advance, count, msHeld: ms });
    try {
      if (advance) {
        if (touch) {
          points.push({ id: 1, x: stick.x, y: stick.y });
          await fingers('touchStart');
          points[0].y -= 53;
          await fingers('touchMove');
        } else await key('keyDown', 'W');
        await delay(160);
      }
      for (let i = 0; i < count; i++) {
        if (touch) {
          points.push({ id: 2, x: hand.x, y: hand.y });
          await fingers('touchStart');
        } else await key('keyDown', letter);
        await delay(ms / 2);
        if (during && i === Math.floor(count / 2)) await shot(during);
        await delay(ms / 2);
        if (touch) { points.length = 0; await fingers('touchEnd'); }
        else await key('keyUp', letter);
        if (i + 1 < count) await delay(gap);
      }
    } finally {
      if (touch) { if (points.length) await finger('touchEnd'); }
      else { await key('keyUp', letter); if (advance) await key('keyUp', 'W'); }
    }
  }
  async function walk([x, z], reach = .45, secs = 12) {
    const stick = touch && await until(() => centre('#touch .ring'), 'No stick');
    let keys = '';
    async function set(move) {
      for (const k of keys) if (!move.includes(k)) await key('keyUp', k);
      for (const k of move) if (!keys.includes(k)) await key('keyDown', k);
      keys = move;
    }
    await event('walk', { to: [x, z] });
    if (touch) await finger('touchStart', stick.x, stick.y);
    try {
      await until(async () => {
        const p = await state();
        if (p.dead || p.film) throw new Error('Interrupted on foot');
        const dx = x - p.x, dz = z - p.z, r = Math.hypot(dx, dz);
        if (r < reach) return true;
        const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
        const right = (c * dx - s * dz) / r, forward = (-s * dx - c * dz) / r;
        if (touch) {
          const radius = 54 * Math.min(1, Math.max(.42, r / 1.65));
          await finger('touchMove', stick.x + right * radius, stick.y - forward * radius);
        } else {
          const part = (k, a, b) => Math.abs(k) < .383 ? '' : k > 0 ? a : b;
          await set(part(forward, 'W', 'S') + part(right, 'D', 'A'));
        }
      }, 'Blocked on the way to ' + x + ', ' + z, secs);
    } finally {
      if (touch) await finger('touchEnd'); else await set('');
    }
  }
  async function look(name, expected) {
    await until(async () => (await state()).hint?.includes('Look out'), 'No Look out prompt', 4);
    await shot(name + '-in');
    const before = await read('one.visit.won.finds.slice()');
    const pins = await read("one.mmo.pins.filter(p => p.kind === 'view').map(p => ({ id:p.id, at:p.at, name:p.name, done:p.done }))");
    await action('E', '.hint-box', 'Look out');
    const film = async () => { const s = await state(); return s.film && s.fov === 55; };
    await until(film, 'Look out did not start', 3);
    const centreAt = seatOf(await read('({ eye: one.game.camera.position, yaw: one.game.camera.rotation.y })'));
    const gap = p => Math.hypot(p.x - centreAt.x, p.y - centreAt.y, p.z - centreAt.z);
    const pin = pins.find(p => gap(p.at) < .01);
    if (!pin || (expected && (gap(expected.p) > .01 || pin.name !== expected.name))) throw new Error('Unexpected seat ' + json(centreAt));
    await event(name + '-seat', { pin });
    await shot(name + '-start');
    await delay(2120);
    if (!await film()) throw new Error('Left lookout early');
    await shot(name + '-middle');
    await delay(1930);
    if (await film()) await shot(name + '-last');
    await until(async () => !(await state()).film, 'No return from lookout', 20);
    const after = await read('one.visit.won.finds.slice()');
    const gained = after.filter(key => !before.includes(key));
    await event(name + '-return', { gained });
    if (expected && (!after.includes(expected.save) || (before.includes(expected.save) ? gained.length : !gained.includes(expected.save))))
      throw new Error('Wrong discovery ' + expected.save);
    await delay(500);
    await shot(name + '-back');
  }
  async function stage(start) {
    const prior = await state();
    if (prior.film || prior.dead || prior.fighting || prior.flies || !prior.grounded)
      throw new Error('Cannot stage during an encounter or flight');
    const [x, y, z, facing] = start;
    await event('stage', { to: start });
    await read(`(async () => {
      const mark = ${json({ at: { x, y, z }, facing })};
      await __city.ground.round(mark.at);
      await __city.dress.round(mark.at);
      cameraLog.staging(true);
      one.game.put(mark);
      cameraLog.staging(false);
    })()`, 25000);
    await event('put');
    await delay(1050);
    await until(async () => (await state()).grounded, 'Staged start has no floor');
    await event('settled');
  }
  async function lookAround(id) {
    const yaw = (await state()).yaw;
    for (const [hand, angle] of [['left', .72], ['right', -.72]]) {
      await turn(yaw + angle);
      await delay(160);
      await shot(id + '-' + hand);
    }
    await turn(yaw);
  }
  async function trial({ id, start, expected, turns = true }) {
    await stage(start);
    const entry = { id, began: (await state()).ms };
    report.trials.push(entry);
    const [x, y, z] = start;
    const close = p => p.grounded && Math.hypot(x - p.x, y - p.y, z - p.z) < .95;
    try {
      const from = await state();
      if (!close(from) || Math.hypot(from.x - expected.p.x, from.z - expected.p.z) < 2)
        throw new Error('No separate approach');
      await shot(id + '-approach');
      await walk([expected.p.x, expected.p.z], .38, 4);
      await delay(300);
      const arrived = await state();
      if (!arrived.grounded || Math.hypot(arrived.x - expected.p.x, arrived.y - expected.p.y, arrived.z - expected.p.z) > .85)
        throw new Error('Missed seat');
      await look(id, expected);
      if (turns) await lookAround(id);
      await walk([x, z], .45, 4);
      await delay(320);
      await shot(id + '-exit');
      if (!close(await state())) throw new Error('Missed return');
    } catch (e) {
      entry.failure = e.message;
      await shot(id + '-failure');
      console.error(id, e.message);
      process.exitCode = 1;
    }
    entry.ended = (await state()).ms;
  }
  report.start = await read('document.body.innerText');
  await delay(650);
  await shot('begin');
  for (const step of route.steps) {
    if (step.trial) {
      if (Date.now() - started > 225000) throw new Error('Requeue remaining viewpoints in a new run');
      await trial(step.trial);
    }
    if (step.stage) await stage(step.stage);
    if (step.deed) await deed(step);
    if (step.walk) await walk(step.walk, step.reach, step.secs);
    if (step.turn !== undefined) await turn(step.turn);
    if (step.land) await until(async () => {
      const p = await state();
      if (p.dead) throw new Error('Died before landing');
      return p.grounded;
    }, 'No landing', step.land);
    if (step.pause) await delay(step.pause);
    if (step.look) await look(step.look, step.expected);
    if (step.shot) await shot(step.shot);
  }
  await delay(400);
  await shot('end');
} catch (e) {
  report.failure = e.message;
  console.error(e.message);
  if (page) writeFileSync(join(dir, 'failure.jpg'), await page.shot(width, height, 1, 88).catch(() => ''));
  process.exitCode = 1;
} finally {
  if (page) {
    report.visible = await page.eval('document.body.innerText', 4000).catch(() => '');
    const trace = await page.eval('window.cameraLog?.stop()', 8000).catch(() => null);
    if (trace) {
      report.samples = trace.length;
      report.summary = cover(trace);
      for (const t of report.trials) {
        const samples = trace.filter(p => p.ms >= t.began && p.ms <= t.ended);
        t.summary = cover(samples);
        if (!t.failure && !t.summary.film?.count) { t.failure = 'No frames'; process.exitCode = 1; }
      }
      writeFileSync(join(dir, 'trace.json'), json(trace) + '\n');
    }
  }
  page?.close();
  await closeSession(session);
  clearTimeout(timeout);
  writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(layout, report.samples, report.tier, report.errors.slice(0, 3));
  if (report.errors.length || report.console.length || !report.samples) process.exitCode = 1;
}
