// Follow an earned M6 old-floors checkpoint through the gallery and down to
// the theatre. Movement, jump, Stop and the turn with both children are inputs.
// Use a fresh named session, the ordinary /one/ build and the kept storage
// from a Normal stair clear. The script reads the house and its renderer.
// node tools/v3/underpass.mjs http://127.0.0.1:54104/one/ save.json new-output landscape
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { walking } from './firstwalk-miss.mjs';
import { auditGallery, watchGallery } from './pocket-gallery.mjs';

const [address, save, out, view = 'desktop'] = process.argv.slice(2);
const sizes = { desktop: [1440, 900], portrait: [402, 874], landscape: [874, 402] };
const url = new URL(address), session = process.env.GALLERY_SESSION || 'nine-dragon-v3-underpass';
const audit = process.env.GALLERY_AUDIT === '1';
if (!Object.hasOwn(sizes, view) || !out || !['localhost', '127.0.0.1'].includes(url.hostname)
    || url.pathname !== '/one/' || url.hash || url.search) throw Error('Give the ordinary local game address, save, output and layout.');
const { kept } = JSON.parse(readFileSync(save, 'utf8'));
const file = kept['test-one.both-hands.mine.1'];
const at = (typeof file === 'string' ? JSON.parse(file) : file)?.parts?.beat?.at;
if (at?.m6 !== 'old-floors' || at['m6 amid'] !== 'yes') throw Error('Need the checkpoint earned by clearing the stair.');
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('Underpass session already in use.');
mkdirSync(out);
const [width, height] = sizes[view], touch = view !== 'desktop';
const report = { view, width, height, touch, trace: [], errors: [], shots: {} };
const nap = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check, seconds, why) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    const result = await check();
    if (result) return result;
    await nap(65);
  }
  throw Error(why);
}

let page;
const timer = setTimeout(async () => { await closeSession(session); process.exit(2); }, 145000);
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.initScript(`if (location.origin === ${JSON.stringify(url.origin)} && !localStorage.length)
    for (const [key, v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key, typeof v === 'string' ? v : JSON.stringify(v));`);
  await page.open(address);
  report.coarse = await read('matchMedia("(pointer: coarse)").matches');
  if (report.coarse !== touch) throw Error('Unexpected controls');
  const centre = (css, text = '') => read(`(() => {
    const button = [...document.querySelectorAll(${JSON.stringify(css)})].find(el =>
      el.getClientRects().length && !el.disabled && el.innerText.includes(${JSON.stringify(text)}));
    if (!button) return null;
    const b = button.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, text: button.innerText };
  })()`);
  const key = (type, k) => send('Input.dispatchKeyEvent', { type, ...(k === ' ' ?
    { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 } :
    { key: k.toLowerCase(), code: 'Key' + k, windowsVirtualKeyCode: k.charCodeAt(0) }) });
  let first;
  const finger = (type, p) => {
    first = p && { id: 1, x: p.x, y: p.y };
    return send('Input.dispatchTouchEvent', { type, touchPoints: first ? [first] : [] });
  };
  const press = async (button, ms) => { await finger('touchStart', button); await nap(ms); await finger('touchEnd'); };
  const action = async (name, k, ms) => {
    if (touch) await press(await until(() => centre('#touch .button.' + name), 2, name), ms);
    else { await key('keyDown', k); await nap(ms); await key('keyUp', k); }
  };
  const sample = async () => {
    const p = await read(`(() => {
      const o = window.one, g = o.game, h = g.hero, b = o.playing?.fight?.house;
      return { ...h.pos, yaw: g.cam.yaw, grounded: h.grounded, dead: h.dead, hp: h.vital.hp,
        beat: o.visit.file.mine.live.get('beat')?.at.m6, part: b?.part, children: b?.children,
        t: b?.t, falls: b?.falls, on: b?.apart.on(h.pos)?.id, prompt: o.playing?.prompt?.text };
    })()`);
    report.trace.push(p);
    if (p.falls || p.dead) throw Error('Lost footing on ' + p.part);
    return p;
  };
  const shot = async name => {
    const p = await sample();
    p.camera = await read(`(() => {
      const { camera, cam, scene } = one.game, r = one.screen.renderer;
      const moving = scene.getObjectByName('Shared • what moves in there');
      return { eye: cam.eye, aim: cam.hub, degrees: camera.fov,
        calls: r.info?.render?.drawCalls, triangles: r.info?.render?.triangles,
        moving: moving?.children.map(m => ({ visible: m.visible, instances: m.instanceCount, draws: m._multiDrawCount })),
        project: camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements };
    })()`);
    report.shots[name] = p;
    if (audit) p.before = await read('window.galleryFrame?.()');
    writeFileSync(join(out, name + '.jpg'), await page.shot(width, height, 1, 87));
    if (audit) p.after = await read('window.galleryFrame?.()');
  };
  for (;;) {
    const play = await until(() => centre('button', 'Play'), 30, 'No Play button');
    if (touch) await press(play, 70);
    else for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, x: play.x, y: play.y, button: 'left', clickCount: 1 });
    if (!/anyway/i.test(play.text)) break;
    await nap(150);
  }
  await until(() => read('!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === "all" && !document.body.classList.contains("loading")'),
    45, 'No live checkpoint');
  await nap(900);
  report.paint = await read(`(() => {
    window.walkInputs = { touch: 0, key: 0 };
    addEventListener('pointerdown', e => { if (e.isTrusted && e.pointerType === 'touch') window.walkInputs.touch++; }, true);
    addEventListener('keydown', e => { if (e.isTrusted) window.walkInputs.key++; }, true);
    const r = one.screen.renderer, f = one.game.fight;
    return { phone: one.game.told?.phone, gpu: !!r.backend?.isWebGPUBackend, calls: r.info?.render?.drawCalls,
      ease: f.ease.id, level: f.fighter.level, kinder: f.kinder };
  })()`);
  if (report.paint.ease !== 'normal') throw Error('Expected Normal');
  const stick = touch && await until(() => centre('#touch .ring:not(.far)'), 5, 'No movement stick');
  const { step, pause, steer } = walking({ sample, key, touch, stick, finger, nap }, 198);
  const west = 106, north = 36; // M6 house origin
  const walk = (x, z, done) => step(west + x, north + z, done);
  const wait = (test, seconds, why) => until(async () => test(await sample()), seconds, why);
  if (audit) await read('(' + watchGallery + ')()');
  await shot('turn');
  if (report.shots.turn.part !== 'seam') throw Error('Unexpected arrival');
  await walk(10.1, 3, p => p.z > north + 1.75);
  await shot('first-bay');
  await walk(10.1, 4, p => p.z > north + 2.5);
  await shot('under');
  await walk(10.1, 7, p => p.z > north + 4.5);
  await shot('second-bay');
  await walk(10.1, 15, p => p.z > north + 13);
  await shot('open');
  await walk(10.9, 21, p => p.z > north + 18.4);
  await shot('gap');
  // A standing jump falls two storeys short. Keep the run-up to the lip.
  const jump = touch && await until(() => centre('#touch .button.jump'), 2, 'No jump button');
  await walk(11, 22, p => p.z > north + 20.65);
  if (touch) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, { id: 2, x: jump.x, y: jump.y }] });
    await wait(p => p.part === 'quiet', 2, 'Missed the upper landing');
  } else {
    await action('jump', ' ', 50);
    await walk(11, 26.9, p => p.part === 'quiet');
  }
  await pause();
  await shot('old');
  if (audit) {
    const frames = await read('window.galleryAudit()');
    writeFileSync(join(out, 'passes.json'), JSON.stringify(frames) + '\n');
    report.gallery = auditGallery(frames);
    if (!report.gallery.both || report.gallery.shared || report.gallery.unbound)
      throw Error('No independent draw tables in the moving gallery');
  }
  if (report.shots.old.on !== 'e-top') throw Error('Wrong floor after the jump');
  await wait(p => p.part === 'old', 25, 'No old stair');
  for (let lap = 0; lap < 4; lap++) {
    const z = lap % 2 ? 25.4 : 28.5, side = lap % 2 ? 1 : -1, x = side === 1 ? 11 : -2.9;
    await walk(side === 1 ? -2.9 : 11, z);
    await walk(x, z, p => side * (p.x - west - 5) > 0);
    await shot('flight-' + lap);
    if (lap === 3) break;
    await walk(x, z);
    if (lap === 2) {
      await walk(x, 26.9, p => p.prompt === 'Stop it');
      await pause();
      await shot('rescue');
      await action('parry', 'X', 1200);
      await wait(p => p.children, 5, 'Did not take both children');
    }
  }
  await walk(14, 25.4, p => p.beat === 'theatre');
  await steer(0, 0);
  if (!report.shots['flight-3'].children) throw Error('Left the children behind');
  report.inputs = await read('window.walkInputs');
  if (!(touch ? report.inputs.touch : report.inputs.key)) throw Error('No trusted inputs');
  if (report.errors.length) throw Error('Page exception');
  report.finish = (await sample()).beat;
} catch (e) {
  report.failure = e.message;
  process.exitCode = 1;
  if (page) await page.shot(width, height, 1, 82).then(b => writeFileSync(join(out, 'failure.jpg'), b)).catch(() => {});
} finally {
  page?.close();
  await closeSession(session);
  clearTimeout(timer);
  writeFileSync(join(out, 'walk.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ view, finish: report.finish, failure: report.failure, shots: Object.keys(report.shots),
    inputs: report.inputs, paint: report.paint, last: report.trace.at(-1) }));
}
