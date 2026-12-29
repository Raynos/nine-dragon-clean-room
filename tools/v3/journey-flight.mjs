// Replay the roof from an earned normal M3 Continue. Serve the first-six test
// build's site/next directory on loopback. Arguments are URL, save, new folder.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { walking } from './firstwalk-miss.mjs';
import { record } from './journey-save.mjs';

const [address, file, dir] = process.argv.slice(2);
const target = new URL(address);
if (!['127.0.0.1', 'localhost'].includes(target.hostname) || target.protocol !== 'http:' || target.pathname !== '/one/')
  throw Error('Use a local first-six test build at /one/.');
const session = 'nine-dragon-v3-firstwalk';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('firstwalk busy');
const saved = JSON.parse(readFileSync(file, 'utf8')), clean = record(saved.raw ?? saved.kept ?? {}, 3);
if (!clean) throw Error('Expected a normal M3 Continue snapshot.');
mkdirSync(dir);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = {
  trace: [], errors: [],
  staged: 'Continue from earned M3. Walk by keys to the table. The joined campaign pilot then turns the camera and presses keys.',
};

// In the page. Read the same marker the city supplies to a player on foot.
function street() {
  const o = window.one, h = o.game.hero, p = o.playing;
  const goal = o.mmo.quests.find(x => x.id === 'm4'), r = goal?.at && o.mmo.road(goal.at);
  return {
    ...h.pos, yaw: o.game.cam.yaw, grounded: h.grounded, word: p?.use?.()?.word,
    to: r?.at ?? goal?.at, black: o.veiled || p?.black, beat: o.visit.file.mine.live.get('beat')?.at.m4,
  };
}

async function fly() {
  // Fourth entry of the six modules in tools/walks/first-six.mjs.
  window.flight = (await import('/assets/walk-3.js')).plays4();
  const o = window.one, trace = window.flightTrace = [];
  let jump = false;
  addEventListener('keydown', e => { if (e.code === 'Space') jump = true; }, true);
  addEventListener('keyup', e => { if (e.code === 'Space') jump = false; }, true);
  function track() {
    const h = o.game.hero, p = o.playing, f = o.game.fight.fighter, to = p?.to;
    trace.push({
      t: o.visit.city.clock.now, beat: o.visit.file.mine.live.get('beat')?.at.m4,
      at: [h.pos.x, h.pos.y, h.pos.z], st: h.st, on: h.grounded, stamina: h.stamina, vel: h.vel.y,
      hp: 100 * f.hp / f.maxHp, jump, count: p?.count, prompt: p?.prompt?.text,
      to: to && [to.x, to.y, to.z],
    });
    if (trace.length < 10000) requestAnimationFrame(track);
  }
  requestAnimationFrame(track);
  return !!o.screen.renderer.backend.isWebGPUBackend;
}

function marker(v) {
  if (v.beat !== 'glide') return v.beat;
  const y = v.at[1];
  if (v.on && Math.abs(y - 150) < 1) return 'breath';
  return y > 156 ? 'above' : y > 124 ? 'street' : y > 110 ? 'edge' : 'ring';
}

let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') report.errors.push(params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error')
      report.errors.push(params.args.map(a => a.value || a.description).join(' '));
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await page.initScript(`if (location.origin === ${JSON.stringify(target.origin)} && !localStorage.length)
    for (const [k,v] of Object.entries(${JSON.stringify(clean.kept)})) localStorage.setItem(k,v)`);
  await page.open(target.origin + '/one/?mute=1');
  let last = 0;
  for (let i = 0; i < 180; i++) {
    const b = await read(`(() => {
      if (window.one?.game?.hero && !window.one.veiled && window.one.playing) return 'ok';
      const b = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && /^(Play|Continue)/.test(b.innerText));
      if (!b) return;
      const r = b.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, text: b.innerText };
    })()`);
    if (b === 'ok') break;
    if (b && Date.now() - last > 1300) {
      console.log(b.text);
      last = Date.now();
      for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 });
    }
    await sleep(250);
  }
  const key = (type, k) => send('Input.dispatchKeyEvent', {
    type, key: k.toLowerCase(), code: 'Key' + k, windowsVirtualKeyCode: k.charCodeAt(0),
  });
  const sample = () => read(`(${street})()`), act = s => s.word === 'Go to Roof homes' || s.word === 'Sit down with them';
  const { step, pause } = walking({ sample, key, nap: sleep, touch: false }, 185);
  const start = Date.now();
  for (let i = 0; i < 70; i++) {
    const s = await sample();
    report.trace.push(s);
    if (s.beat) break;
    if (Date.now() - start > 55000) throw Error('Street budget');
    if (!s.grounded || s.black) { await sleep(200); continue; }
    if (act(s)) {
      await pause();
      console.log(s.word, s.x, s.y, s.z);
      await key('keyDown', 'E'); await sleep(100); await key('keyUp', 'E');
      await sleep(1200);
      continue;
    }
    if (!s.to) { await sleep(220); continue; }
    const { x, z } = s.to;
    await step(x, z, q => Math.hypot(q.x - x, q.z - z) < .4 || act(q) ||
      (q.to && Math.hypot(q.to.x - x, q.to.z - z) > .65), 4900);
    await pause();
  }
  if (!report.trace.at(-1)?.beat) throw Error('No mission start');
  report.webgpu = await read(`(${fly})()`);
  const seen = new Set();
  while (Date.now() - start < 118000) {
    const v = await read('window.flightTrace.at(-1)');
    if (!v) { await sleep(80); continue; }
    const mark = marker(v);
    if (mark && !seen.has(mark) && /^[a-z0-9-]+$/.test(mark)) {
      seen.add(mark);
      console.log(mark, v.stamina, v.at);
      writeFileSync(join(dir, mark + '.jpg'), await page.shot(1440, 900, 1, 79));
    }
    if (v.beat === 'queue') break;
    await sleep(180);
  }
  report.flight = await read('window.flight.stop(); window.flightTrace');
  const glide = report.flight.filter(v => v.beat === 'glide');
  const rest = glide.find(v => v.on && Math.abs(v.at[1] - 150.05) < 1);
  const bridge = report.flight.find(v => v.on && v.t > (rest?.t ?? Infinity) && Math.abs(v.at[1] - 103) < 2);
  report.measure = {
    street: rest, bridge, minStamina: Math.min(...glide.map(v => v.stamina)), minHp: Math.min(...glide.map(v => v.hp)),
  };
  if (!report.webgpu) throw Error('This replay requires WebGPU');
  if (!rest || !bridge || !seen.has('queue') || report.errors.length ||
      report.measure.minStamina <= 0 || report.measure.minHp < glide[0].hp)
    throw Error('Missed a landing, exhausted the umbrella, lost health or logged a page error');
} catch (e) {
  report.failure = e.message;
  console.log(e.message, report.trace.at(-1));
  if (page) try { writeFileSync(join(dir, 'failed.jpg'), await page.shot(1440, 900, 1, 77)); } catch {}
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
}
