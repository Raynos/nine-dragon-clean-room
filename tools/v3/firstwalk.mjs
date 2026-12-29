// Fresh ordinary Play through the mouth of the cable-car ramp. Zero steering.
// Run against a built, locally served page, in the session named here only.
// node tools/v3/firstwalk.mjs http://127.0.0.1:54102/one/ <empty output directory> desktop
// Also portrait and landscape. Chrome's touch emulation is not an iPhone.
// Append miss to jump into the opening first and walk up the iron stair.
// Use gallery for the longer detour at the second landing.
// Use market to descend one more flight and trade the fruit for supper.
// For the repaired dragon after the first parade, use hall or eaves instead.
// No spawn selection, scripted time, placement, camera override or game writes.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { gate } from './firstwalk-gate.mjs';
import { miss } from './firstwalk-miss.mjs';

const [address, output, kind = 'desktop', mode = 'straight'] = process.argv.slice(2);
const views = new Map([['desktop', [1440, 900]], ['portrait', [402, 874]], ['landscape', [874, 402]]]);
if (!output || !views.has(kind) || !address || new URL(address).search || new URL(address).hash)
  throw new Error('Give the ordinary entry address, an output directory, and desktop, portrait or landscape.');
if (!['straight', 'miss', 'market', 'gallery', 'hall', 'eaves'].includes(mode)) throw new Error('Use straight, miss, market, gallery, hall or eaves.');
const [width, height] = views.get(kind), touch = kind !== 'desktop';
const session = process.env.FIRSTWALK_SESSION || 'nine-dragon-v3-firstwalk';
if (!/^nine-dragon-v3-firstwalk[-a-z0-9]*$/.test(session)) throw new Error('Use a dedicated firstwalk session.');
const inUse = async () => JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active;
const active = await inUse();
if (active) throw new Error(`The ${session} session is in use. Pick another with FIRSTWALK_SESSION.`);
const dir = join(output, kind);
mkdirSync(output, { recursive: true });
mkdirSync(dir);
const nap = ms => new Promise(done => setTimeout(done, ms));
async function until(question, secs, why) {
  for (const end = Date.now() + secs * 1000; Date.now() < end;) {
    const answer = await question();
    if (answer) return answer;
    await nap(50);
  }
  throw new Error(why);
}
const trace = [], report = { kind, width, height, touch, mode, errors: [], trace };
let page, heartbeat;
try {
  page = await connect(await browserUrlAsync(session));
  // The CLI counts direct CDP calls as idle. The first normal parade is longer than its timer.
  if (mode === 'hall' || mode === 'eaves')
    heartbeat = setInterval(() => void ab(session, 'get', 'cdp-url').catch(() => {}), 45_000);
  const { send, eval: read } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.open(address);
  const shot = async name => writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 88));
  const finger = (type, point) => send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ id: 1, ...point }] : [] });
  const press = async ({ x, y }) => {
    if (touch) { await finger('touchStart', { x, y }); await finger('touchEnd'); }
    else for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const key = (type, letter) => send('Input.dispatchKeyEvent', { type, key: letter.toLowerCase(), code: 'Key' + letter, windowsVirtualKeyCode: letter.charCodeAt(0) });
  const centre = (selector, text) => read(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.getClientRects().length && !e.disabled && e.innerText.includes(${JSON.stringify(text)}));
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, label: el.innerText };
  })()`);
  for (let i = 0; i < 2; i++) {
    const p = await until(() => centre('button', 'Play'), 30, 'No Play button');
    await press({ x: p.x, y: p.y });
    if (!/anyway/.test(p.label)) break;
    await until(() => read('!document.getElementById("phone")'), 10, 'Phone warning stayed open');
  }
  await until(() => read(`!!window.one?.game?.hero && !one.veiled && /Get into the cable car/.test(document.body.innerText)`), 120, 'The first goal never appeared');
  const stick = touch && await until(() => centre('#touch .ring', ''), 10, 'No touch stick');
  report.opening = await read('document.body.innerText');
  await shot('start');
  const start = Date.now();
  const sample = async () => {
    const v = await read(`(() => {
      const g = one.game, h = g.hero, { x, y, z } = h.pos;
      return { x, y, z, grounded: h.grounded, action: h.st, yaw: g.cam.yaw, dead: h.dead, hp: h.vital.hp };
    })()`);
    trace.push({ ms: Date.now() - start, ...v });
    return v;
  };
  const spawn = await sample();
  if (Math.hypot(spawn.x + 10.3, spawn.y - 250, spawn.z - 120) > .5) throw new Error('Not a fresh start at Dragon Gate');
  const controls = { sample, key, finger, press, centre, read, shot, touch, stick, send, report, nap, until };
  if (mode === 'hall' || mode === 'eaves') await gate(controls, mode);
  if (mode === 'miss' || mode === 'market' || mode === 'gallery') await miss(controls, mode);
  const ramp = trace.length;
  if (touch) {
    await finger('touchStart', { x: stick.x, y: stick.y });
    await finger('touchMove', { x: stick.x, y: stick.y - 54 });
  } else await key('keyDown', 'W');
  try {
    await until(async () => {
      const h = await sample();
      return h.dead || h.z < 76.65 || h.y < 248;
    }, 20, 'Forward alone did not reach the stop line');
  } finally {
    if (touch) await finger('touchEnd'); else await key('keyUp', 'W');
  }
  await until(async () => {
    const v = await sample();
    const before = trace.findLast(p => p.ms < trace.at(-1).ms - 500);
    return v.dead || (v.grounded && before?.grounded && Math.hypot(v.x - before.x, v.y - before.y, v.z - before.z) < .05);
  }, 10, 'Did not settle after releasing forward');
  report.landing = await read('document.body.innerText');
  await shot('stop');
  report.lowest = Math.min(...trace.slice(ramp).map(h => h.y));
  if (report.lowest < 248 || trace.some(h => h.dead)) throw new Error('Fell below the boarding deck');
  const getIn = await until(() => centre('.hint-box', 'Get in'), 5, 'No Get in prompt at rest');
  if (touch) await press(getIn);
  else { await key('keyDown', 'E'); await nap(80); await key('keyUp', 'E'); }
  await until(() => read(`one.visit.file.mine.live.get('beat')?.at.m1 === 'bucket' && !!one.words?.talking`), 35, 'No inspection in the car');
  await nap(500);
  await shot('inspection');
  report.boarded = true;
} catch (error) {
  report.failure = error.message;
  if (page) {
    report.visible = await page.eval('document.body.innerText').catch(() => '');
    await page.shot(width, height, 1, 88).then(data => writeFileSync(join(dir, 'failure.jpg'), data)).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  clearInterval(heartbeat);
  page?.close();
  await closeSession(session);
  // The CLI may resolve while its browser is still exiting. Leave a following layout a fresh profile.
  await until(async () => !(await inUse()), 6, 'Browser stayed open after the run');
  writeFileSync(join(dir, 'trace.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(kind, report.failure ?? report.choice ?? 'Boarded', trace.at(-1), report.errors);
}
