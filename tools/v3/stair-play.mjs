// Replay an earned one-stair save in the built game. As with the chain, kept
// contains the page's localStorage. No test route or changes to the running game.
// node tools/v3/stair-play.mjs http://127.0.0.1:54104/one/ beat-one-stair.json <new folder> landscape
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inPicture, watchesLens } from '../chain/lens.mjs';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, file, out, view = 'landscape'] = process.argv.slice(2);
const sizes = { desktop: [1280, 800], portrait: [402, 874], landscape: [874, 402] };
if (!out || !Object.hasOwn(sizes, view) || new URL(address).search || new URL(address).hash)
  throw Error('Give the ordinary game address, an earned save, a new output folder and desktop, landscape or portrait.');
const [width, height] = sizes[view], touch = view !== 'desktop';
const { kept } = JSON.parse(readFileSync(file, 'utf8'));
const mine = kept['test-one.both-hands.mine.1'];
const at = (typeof mine === 'string' ? JSON.parse(mine) : mine)?.parts.beat.at;
if (at?.m6 !== 'one-stair' || at['m6 amid'] !== 'yes') throw Error('Need an active M6 one-stair save.');
// STAIR_SESSION selects another isolated browser profile on a shared machine.
const session = process.env.STAIR_SESSION || 'nine-dragon-v3-stair';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('Stair browser in use.');
mkdirSync(out);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const start = Date.now(), elapsed = () => (Date.now() - start) / 1000;
const report = { view, width, height, touch, errors: [], presses: [], trace: [] };
let page;
const timer = setTimeout(async () => { await closeSession(session); process.exit(2); }, 165000);

// Inspect the same scene the player sees. Record impacts independently of
// the input decisions so a missed frame can't turn a lost guard into a kill.
function watch(visible) {
  if (!window.stairEvents) {
    window.stairEvents = [];
    window.stairSeen = new WeakSet();
    addEventListener('pointerdown', e => window.stairEvents.push({ event: e.pointerType, trusted: e.isTrusted, x: e.clientX, y: e.clientY }), true);
  }
  const log = window.stairEvents, seen = window.stairSeen;
  const fight = one.game.fight, camera = one.game.camera;
  if (fight !== one.playing.fight.house.s.fight) throw Error('Not watching the stair fight');
  const moves = one.playing.fight.house.moves;
  if (!seen.has(moves)) moves.on(e => {
    if (e.type === 'did') log.push({ event: e.id, time: fight.time, foe: e.foe?.id });
  });
  seen.add(moves);
  if (seen.has(fight)) return;
  seen.add(fight);
  fight.on(e => {
    if (!['kill','tell','strike','hurt','parry','scathed'].includes(e.type)) return;
    const f = e.tell?.foe ?? e.foe;
    log.push({ event: e.type, time: fight.time, attack: e.tell?.attack.id, tell: e.tell?.id, foe: f?.id,
      who: f?.kind.name, shown: f && visible(camera, f.pos), cause: e.cause ?? e.what });
  });
}
function sample(visible) {
  const o = window.one, g = o?.game, f = g?.fight, p = o?.playing;
  if (!f || !o.visit?.file || o.veiled) return null;
  const h = p?.fight?.house, pos = g.hero.pos, camera = g.camera;
  const up = h?.up ?? [], men = up.map(m => ({ at: m.pos, id: m.id, d: Math.hypot(m.pos.x - pos.x, m.pos.z - pos.z),
    shown: visible(camera, m.pos), tell: m.act && !m.act.tell.cancelled && !m.act.tell.struck ? m.act.tell.id : null, attack: m.act?.a.id }));
  return { beat: o.visit.file.mine.live.get('beat')?.at.m6, part: h?.part, attemptTime: h?.t, t: f.time,
    ease: f.ease.id, level: f.fighter.level, kinder: f.kinder,
    hp: f.fighter.hp, pos, yaw: g.cam.yaw, phase: g.hero.st, men: men.sort((a,b) => a.d - b.d),
    arm: g.cam.arm, shown: g.cam.heroShown, down: f.fighter.down, moving: h?.apart.section('stair').moving,
    falls: h?.falls, low: h?.light, prompt: p?.prompt?.text };
}

try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.initScript(`if (location.origin === ${JSON.stringify(new URL(address).origin)} && !localStorage.length)
    for (const [key, v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key, typeof v === 'string' ? v : JSON.stringify(v));`);
  await page.open(address);
  report.coarse = await read('matchMedia("(pointer: coarse)").matches');
  if (report.coarse !== touch) throw Error('Unexpected input layout');
  const shot = async name => writeFileSync(join(out, name + '.jpg'), await page.shot(width, height, 1, 86));
  const finger = (type, ...points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })) });
  const key = (k, on) => send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', ...(k === 'Shift' ?
    { key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 } :
    { key: k.toLowerCase(), code: 'Key' + k, windowsVirtualKeyCode: k.charCodeAt(0) }) });
  const centre = (selector, match = '') => read(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.getClientRects().length && !e.disabled && e.innerText.includes(${JSON.stringify(match)}));
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width/2, y: b.y + b.height/2, text: el.innerText };
  })()`, 8000);
  const tap = async point => {
    if (touch) { await finger('touchStart', point); await sleep(75); await finger('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: point.x, y: point.y, button: 'left', clickCount: 1 });
  };
  for (;;) {
    if (elapsed() > 30) throw Error('No Play button');
    const point = await centre('button', 'Play');
    if (point) { await tap(point); if (!/anyway/i.test(point.text)) break; }
    await sleep(130);
  }
  const letters = new Set();
  let stick, pushed, pressed = '', release = 0;
  const free = async () => {
    if (touch && (stick || pressed)) await finger('touchEnd');
    for (const k of letters) await key(k, false);
    letters.clear(); stick = pushed = null; pressed = '';
  };
  const hold = async k => { if (!letters.has(k)) { await key(k, true); letters.add(k); } };
  async function walk(s, to) {
    const dx = to.x - s.pos.x, dz = to.z - s.pos.z, d = Math.hypot(dx, dz) || 1;
    const x = (dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) / d, y = -(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) / d;
    if (touch) {
      if (!stick) {
        stick = await centre('#touch .ring:not(.far)');
        if (!stick) throw Error('No movement stick');
        await finger('touchStart', stick);
      }
      pushed = { x: stick.x + 48*x, y: stick.y - 48*y };
      await finger('touchMove', pushed);
    } else {
      const want = (x > .38 ? 'D' : x < -.38 ? 'A' : '') + (y > .38 ? 'W' : y < -.38 ? 'S' : '');
      for (const k of letters) if (!want.includes(k)) { await key(k, false); letters.delete(k); }
      for (const k of want) await hold(k);
    }
  }
  async function press(s, action, duration, toward) {
    await free();
    if (toward) await walk(s, toward);
    if (touch) {
      const pt = await centre('#touch .button.' + action);
      if (!pt) throw Error('No ' + action + ' disc');
      await finger('touchStart', ...[pushed, pt].filter(Boolean));
    } else await hold({ attack: 'C', parry: 'X', dodge: 'Shift' }[action]);
    pressed = action; release = s.t + duration;
    report.presses.push({ action, t: s.t, duration });
  }

  // A hesitant player. Read one visible warning at a time, missing every
  // fourth shield attack. Guard after a reaction delay, release after one
  // blow, take ordinary cuts between them.
  // No strike times, held clock, direct input writes or camera adjustments.
  const seen = new Map(), guards = new Set(), missed = new Set(), answered = new Set();
  let previous, lastCut = -1, nextTrace = 0, started = false, first = true, tries = 0, shoves = 0;
  const readState = `(${sample})(${inPicture})`;
  while (elapsed() < 152) {
    await sleep(60);
    const s = await read(readState, 10000);
    if (!s) continue;
    if (s.t >= nextTrace) { report.trace.push(s); nextTrace = s.t + .22; }
    if (s.beat === 'old-floors') {
      if (s.falls || s.down) throw Error('Fall before the gallery');
      await free(); await shot('gallery'); report.finish = s; break;
    }
    if (s.beat !== 'one-stair') throw Error('Wrong beat ' + s.beat);
    if (s.ease !== 'normal') throw Error('Expected Normal');
    if (!s.part) { if (!started && elapsed() > 45) throw Error('Stair save did not resume'); continue; }
    if (s.down) { await free(); previous = s; continue; }
    if (!previous || previous.down || s.attemptTime < previous.attemptTime) {
      if (++tries > 3) throw Error('Three losses');
      await read(`(${watch})(${inPicture})`);
      guards.clear(); seen.clear(); missed.clear(); answered.clear(); report.tries = tries; report.since = s.t;
      report.drops = 0;
    }
    if (!started && s.attemptTime > .1) { started = true; await read(watchesLens); await shot('entry'); }
    if (s.moving && !previous?.moving) report.drops++;
    previous = s;
    if (s.falls) throw Error('Fall on stairs');
    if (pressed && s.t < release) continue;
    if (pressed) await free();
    if (s.part === 'seam' || !s.men.length) {
      if (guards.size === 5 && !s.moving) await walk(s, s.low);
      else await free();
      continue;
    }
    for (const m of s.men) guards.add(m.id);
    const warning = s.men.find(m => m.shown && m.tell !== null && m.d < 7.5);
    if (warning) {
      if (!seen.has(warning.tell)) {
        seen.set(warning.tell, s.t);
        if (warning.attack !== 'ram' && ++shoves % 4 === 0) missed.add(warning.tell);
        if (first || warning.attack === 'ram' && !report.ram) {
          await shot(first ? 'shield' : 'ram');
          first = false;
          if (warning.attack === 'ram') report.ram = true;
        }
      }
      if (missed.has(warning.tell)) {
        if (warning.d < 2.55 && s.t >= lastCut + .63) { await press(s, 'attack', .09); lastCut = s.t; }
        continue;
      }
      await free();
      if (answered.has(warning.tell)) continue;
      const waited = s.t - seen.get(warning.tell);
      if (warning.attack === 'ram') {
        // Respond once when she calls Slide. Pressing repeatedly through
        // the same charge sent a second dodge off the broken edge. For
        // later runs use the other answer the sergeant teaches, Stop.
        if (waited < .95 || warning.d > 3.2) continue;
        if (s.prompt === 'Slide') await press(s, 'dodge', .13, warning.at);
        else await press(s, 'parry', .8);
        answered.add(warning.tell);
      } else if (waited >= .35 + (seen.size % 3) * .05) {
        await press(s, 'parry', .76);
        answered.add(warning.tell);
        lastCut = release - .63;
      }
      continue;
    }
    if (stick || letters.size) await free();
    if (s.men.some(m => m.shown && m.d < 2.55) && s.t >= lastCut + .63) { await press(s, 'attack', .09); lastCut = s.t; }
  }
  if (!report.finish) throw Error('Did not reach the gallery in this session');
  if (report.drops !== 2) throw Error('Did not see both drops');
  const events = await read('window.stairEvents');
  const kills = events.filter(e => e.event === 'kill' && e.time >= report.since);
  if (kills.map(e => e.who).join() !== 'Shield,Shield,Shield,Shield,Sergeant' || kills.some(e => e.cause !== 'hero'))
    throw Error('Did not beat all five guards directly');
  if (touch && !events.some(e => e.event === 'touch' && e.trusted)) throw Error('No trusted touch events');
  if (report.errors.length) throw Error('Page error');
} catch (error) {
  report.failure = error.message; process.exitCode = 1;
} finally {
  if (page) {
    report.visible = await page.eval('document.body.innerText.slice(-550)', 4000).catch(() => '');
    report.events = await page.eval('window.stairEvents || []', 4000).catch(() => []);
    report.lens = await page.eval('window.hisLens?.ends();window.hisLens?.fights', 4000).catch(() => []);
    if (report.failure) await page.shot(width, height, 1, 82).then(b => writeFileSync(join(out, 'end.jpg'), b)).catch(() => {});
    page.close();
  }
  await closeSession(session); clearTimeout(timer);
  const events = report.events ?? [], count = what => events.filter(e => e.event === what).length;
  report.counts = { cuts: report.presses.filter(p => p.action === 'attack').length, touches: count('touch'),
    parries: count('parry'), stops: count('stop'), slides: count('slide'), hits: count('hurt'), warnings: count('tell'), strikes: count('strike'),
    unseenHits: events.filter(e => e.event === 'hurt' && !e.shown).length };
  writeFileSync(join(out, 'walk.json'), JSON.stringify(report, null, 2));
  const last = report.finish ?? report.trace.at(-1);
  console.log(JSON.stringify({ view, tries: report.tries, drops: report.drops, ...report.counts, finish: report.finish?.beat, failure: report.failure }));
  if (last) console.log('Last', JSON.stringify({ time: last.attemptTime, part: last.part, hp: last.hp, level: last.level,
    phase: last.phase, at: last.pos, arm: last.arm, nearest: last.men[0]?.d }));
  for (const lens of report.lens ?? []) console.log('Lens', JSON.stringify(lens));
}
