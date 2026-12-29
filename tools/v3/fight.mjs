// Local, fully rendered Play → M1. Input events only, with a read-only event listener.
// Serve a built game on 54111, then run node tools/v3/fight.mjs <new output folder> portrait.
// A dedicated AGENT_BROWSER_PROFILE can preserve an ordinary save across short runs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [dir, layout = 'desktop'] = process.argv.slice(2);
const round = x => +x.toFixed(2);

// A wide cut may touch four men. Keep the number of contacts separate from the
// number of cuts. Include travel, the drops, the climbs and the last quiet second.
function ten(report) {
  const samples = report.samples.filter(s => s.beat === 'ten'), start = samples[0];
  if (!start) return null;
  const end = report.samples.find(s => s.t > start.t && s.beat !== 'ten') ?? samples.at(-1);
  const events = (report.events ?? []).filter(e => e.beat === 'ten');
  const hits = events.filter(e => e.type === 'hit'), damage = hits.filter(e => e.amount > 0);
  const times = [start.t, ...damage.map(e => e.t), end.t];
  return {
    layout: report.layout, difficulty: start.difficulty, after: end.beat,
    seconds: round(end.t - start.t), wall: round(end.wall - start.wall),
    roster: new Set(samples.flatMap(s => s.foes.map(f => f.id))).size,
    swings: events.filter(e => e.type === 'swing').length, damage: damage.length,
    blocked: hits.filter(e => e.blocked).length,
    gap: round(Math.max(...times.slice(1).map((t, i) => t - times[i]))),
    attackersSampled: Math.max(...samples.map(s => s.held)),
    hurt: events.filter(e => e.type === 'hurt').reduce((n, e) => n + e.amount, 0),
    hp: end.hp, errors: report.errors,
  };
}
if (dir === '--report') {
  for (const path of process.argv.slice(3)) console.log(path, JSON.stringify(ten(JSON.parse(readFileSync(join(path, 'fight.json'), 'utf8')))));
  process.exit();
}
const session = 'nine-dragon-v3-fight', address = 'http://127.0.0.1:54111/one/';
const [width, height] = { desktop: [1280, 720], portrait: [390, 844], landscape: [844, 390] }[layout];
const touch = layout !== 'desktop', start = Date.now(), now = () => (Date.now() - start) / 1000;
const delay = ms => new Promise(done => setTimeout(done, ms));
const report = { layout, width, height, shots: [], samples: [], errors: [], events: [] };
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('Fight session in use');
mkdirSync(dir);
let page, alarm;
const angle = x => Math.atan2(Math.sin(x), Math.cos(x));
const clamp = (x, max) => Math.max(-max, Math.min(max, x));
const write = () => writeFileSync(join(dir, 'fight.json'), JSON.stringify(report, null, 2));

// Only inspect the live game. The driver never calls gameplay methods or sets game state.
function observe() {
  const o = window.one, g = o?.game, h = g?.hero;
  if (!h || o.veiled || document.body.classList.contains('loading')) return null;
  const f = g.fight, beat = () => o.visit?.file.mine.live.get('beat')?.at.m1 ?? '';
  const pos = p => p && ({ x: p.x, y: p.y, z: p.z });
  if (!window.fightTrace) {
    const events = window.fightTrace = [];
    f.on(e => {
      if (!['swing','hit','kill','tell','parry','hurt','finish','hero_down','thrown','give_up'].includes(e.type)) return;
      const target = e.hit?.foe ?? e.foe ?? e.tell?.foe;
      events.push({ t: f.time, ms: performance.now(), beat: beat(), type: e.type, id: target?.id,
        move: e.move ?? e.hit?.move ?? e.tell?.attack.id, amount: e.hit?.amount ?? e.amount, blocked: e.hit?.blocked,
        cause: e.cause, credited: e.credited, hp: f.fighter.hp });
    });
  }
  return { beat: beat(), t: f.time, at: pos(h.pos), v: pos(h.vel), st: h.st, grounded: h.grounded, dead: h.dead,
    hp: f.fighter.hp, to: pos(o.playing?.to), talking: o.words.talking, yaw: g.cam.yaw, pitch: g.cam.pitch,
    locked: !!document.pointerLockElement, hook: h.hook?.id, pull: !!o.playing?.use?.(), difficulty: f.ease.id,
    action: g.input.device, held: f.director.attackers,
    foes: f.foes.filter(m => m.alive && m.awake && !m.gone && !m.yielded).map(m => ({
      id: m.id, at: pos(m.pos), st: m.st, held: m.line?.held, clipped: !!m.line, hp: m.hp,
      stance: m.mind?.look?.stance, left: m.act && !m.act.tell.struck ? m.act.tell.strikeAt - f.time : null,
    })) };
}

async function run() {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') report.errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.args[0]?.value?.startsWith?.('OUT OF REACH')) report.errors.push(params.args[0].value);
  });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const shot = async name => {
    const file = report.shots.length + '-' + name + '.jpg';
    writeFileSync(join(dir, file), await page.shot(width, height, 1, 86));
    report.shots.push({ file, at: round(now()) });
  };
  const button = (selector, words = '') => read(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(b => b.getClientRects().length && !b.disabled && b.innerText.includes(${JSON.stringify(words)}));
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, label: el.innerText };
  })()`);
  const held = new Set();
  async function key(code, down) {
    if (held.has(code) === down) return;
    if (down) held.add(code); else held.delete(code);
    const letter = code.startsWith('Key') && code.slice(3);
    await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: letter ? letter.toLowerCase() : code,
      windowsVirtualKeyCode: letter ? letter.charCodeAt(0) : code === 'Space' ? 32 : 0 });
  }
  const fingers = new Map();
  async function finger(id, where) {
    const type = where ? (fingers.has(id) ? 'touchMove' : 'touchStart') : 'touchEnd';
    if (!where && !fingers.has(id)) return;
    if (where) fingers.set(id, { id, x: where.x, y: where.y }); else fingers.delete(id);
    await send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers.values()] });
  }
  const click = async ({ x, y }) => {
    if (touch) { await finger(3, { x, y }); await delay(55); await finger(3, null); }
    else for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  async function tap(code, talking = false) {
    if (!touch) { await key(code, true); await delay(50); await key(code, false); return; }
    const disc = { Space: 'jump', KeyC: 'attack', KeyQ: 'grapple', KeyX: 'parry' }[code];
    const point = talking ? { x: width / 2, y: height * .59 } : await button(disc ? '#touch .button.' + disc : '.hint-box.pressed-here');
    if (point) await click(point);
  }
  let ring;
  async function walk(yaw, x = 0, z = 0) {
    const d = Math.hypot(x, z) || 1;
    const u = (x * Math.cos(yaw) - z * Math.sin(yaw)) / d, v = (-x * Math.sin(yaw) - z * Math.cos(yaw)) / d;
    if (!touch) {
      for (const [c, on] of [['KeyW', v > .38], ['KeyS', v < -.38], ['KeyA', u < -.38], ['KeyD', u > .38]]) await key(c, on);
    } else if (x || z) {
      if (!fingers.has(1)) {
        ring = await button('#touch .ring');
        if (!ring) return;
        await finger(1, ring);
      }
      await finger(1, { x: ring.x + u * 54, y: ring.y - v * 54 });
    } else await finger(1, null);
  }
  async function turn(s, yaw, pitch) {
    const dx = angle(s.yaw - yaw), dy = s.pitch - pitch;
    if (Math.abs(dx) + Math.abs(dy) < .05) return;
    if (!touch) {
      if (!s.locked) { await click({ x: width * .6, y: height * .42 }); return; }
      const movementX = Math.round(clamp(dx / .0023, 145)), movementY = Math.round(clamp(dy / .0023, 90));
      await read(`dispatchEvent(new MouseEvent('mousemove', { movementX: ${movementX}, movementY: ${movementY} }))`);
    } else {
      const x = width * .65, y = height * .34;
      await finger(2, { x, y });
      await finger(2, { x: x + clamp(dx / .005, width * .22), y: y + clamp(dy / .005, height * .18) });
      await finger(2, null);
    }
  }

  await page.open(address);
  for (let opened = false; !opened;) {
    if (now() > 50) throw new Error('No play button');
    const p = await button('button', 'Play') ?? await button('button', 'Continue');
    if (!p) { await delay(150); continue; }
    await click(p); await delay(400);
    opened = !/anyway/i.test(p.label);
    if (opened) report.start = p.label;
  }
  let was, since = 0, last = -10, sample = -1, jump = null, again = false, nextShot = 0;
  while (now() < 158) {
    const s = await read('(' + observe + ')()', 10000);
    if (!s) { await delay(120); continue; }
    const { at: h, beat, yaw, t, to } = s;
    if (beat !== was || now() - sample > 1) {
      sample = now();
      report.samples.push({ wall: round(sample), ...s });
      if (beat !== was || report.samples.length % 10 === 0) {
        console.log(round(sample), beat || 'street', round(t), [h.x,h.y,h.z].map(round), s.hp, s.foes.length, s.hook);
        report.events = await read('window.fightTrace'); write();
      }
    }
    if (beat !== was) {
      await walk(yaw);
      was = beat; since = t; last = -10; nextShot = t + 2;
      await shot(beat || 'street');
      if (['c2','both-hands','fight','c3','wreck'].includes(beat)) { report.reached = beat; break; }
    }
    if (beat === 'ten' && t >= nextShot) { await shot('ten'); nextShot = t + 12; }
    const press = async (code, rest, talking = false) => { if (t - last > rest) { await tap(code, talking); last = t; } };
    if (!beat) {
      if (h.y < 248 || s.dead) throw new Error('Missed the ramp');
      if (h.z > 76.7) await walk(yaw, h.z < 97 && Math.abs(h.x + 8.8 + s.v.x * .08) > .27 ? Math.sign(-8.8 - h.x) : 0, -1);
      else { await walk(yaw); await press('KeyE', .8); }
    } else if (s.talking || beat === 'bucket') {
      await walk(yaw); await press('KeyE', .8, true);
    } else if (beat === 'hatch' && to) {
      const dx = to.x - h.x, dz = to.z + .1 - h.z;
      if (s.st === 'hang') { await walk(yaw, 0, 1); await press('Space', .5); }
      else if (s.grounded) {
        jump = null; again = false;
        if (Math.hypot(dx - s.v.x * .08, dz - s.v.z * .08) > .29) await walk(yaw, dx, dz);
        else { await walk(yaw); await press('Space', .6); }
      } else {
        jump ??= t;
        if (!again && t - jump >= .22) { await tap('Space'); again = true; }
        if (t - jump > .4) await walk(yaw, 0, 1);
      }
    } else if (beat === 'over' || (beat === 'gap' && h.x < 0)) {
      const across = beat === 'gap';
      const aim = across ? -Math.PI / 2 : Math.PI / 2;
      await turn(s, aim, .055);
      if (s.grounded && s.hook?.startsWith(across ? 'far-lamp' : 'own-lamp')) {
        await walk(yaw); await press('KeyQ', .75);
      } else if (s.grounded && across && h.x < -7.4) await walk(yaw, 1, 0);
      else await walk(yaw);
    } else if (s.pull) {
      await walk(yaw); await press('KeyE', .8);
    } else if (['three','five','gap','ten'].includes(beat)) {
      const d = p => Math.hypot(p.x - h.x, p.z - h.z);
      const close = s.foes.filter(m => !m.held && m.clipped && Math.abs(m.at.y - h.y) < 1.6).sort((a,b) => d(a.at) - d(b.at));
      const threat = close.find(m => m.left !== null && m.left < .24);
      const p = (threat ?? close[0])?.at;
      if (p) {
        if (d(p) > 2.15) await walk(yaw, p.x - h.x, p.z - h.z);
        else await walk(yaw);
        if (threat) await press('KeyX', .24);
        else if (d(p) < 3.3) await press('KeyC', .48);
      } else if (beat === 'gap' && to && d(to) > .75) await walk(yaw, to.x - h.x, to.z - h.z);
      else await walk(yaw);
    } else await walk(yaw);
    if (['hatch','bucket','gap','over'].includes(beat) && t - since > 40) throw new Error('Stalled at ' + beat);
    if (!beat && t - since > 25) throw new Error('Stalled on the way in');
    await delay(55);
  }
  if (!report.reached) throw new Error('Time limit before Ho and Zhen');
}

try {
  await Promise.race([run(), new Promise((_, reject) => { alarm = setTimeout(() => reject(new Error('Bounded run ended')), 165000); })]);
} catch (error) {
  report.failure = String(error); console.error(error); process.exitCode = 1;
} finally {
  clearTimeout(alarm);
  if (page) {
    try { report.events = await page.eval('window.fightTrace', 2000); report.hud = await page.eval('document.body.innerText', 2000); } catch { /* page exited */ }
    page.close();
  }
  await closeSession(session);
  report.ten = ten(report);
  console.log('M1', JSON.stringify(report.ten));
  write();
}
