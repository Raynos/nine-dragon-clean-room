// Staged M20 and M18 inspection. CAMERA_SAVE with night selects an earned
// M18 knock handoff on a fresh ordinary Continue. CAMERA_ADDRESS and
// CAMERA_SESSION select a separate local /one/ and an empty named session.
// The story owns its shot, the player owns any
// turn on the roof. No choice is committed and no camera state is written.
// Serve /one/ on 54110. Pass a new output folder, a layout and scenes,
// e.g. desktop choice,walk,gap or desktop night,portrait/walk.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../../media/cdp.mjs';
import { observe } from './trace.mjs';
import { cover } from './readback.mjs';
import { turning } from './turn.mjs';
import { init } from '../journey-resume.mjs';
import { earnedNight, nightChecks } from './earned.mjs';

const [dir, layout = 'desktop', path = 'choice'] = process.argv.slice(2);
const sizes = { desktop: [1280, 720], portrait: [402, 874], landscape: [874, 402] };
const [width, height] = sizes[layout];
const session = process.env.CAMERA_SESSION || 'nine-dragon-v3-camera';
const base = process.env.CAMERA_ADDRESS || 'http://localhost:54110/one/';
const file = process.env.CAMERA_SAVE;
const earned = file && earnedNight(JSON.parse(readFileSync(file, 'utf8')), path, base);
const roof = 'stand=-188,400.11,-196.4';
const scenes = { choice: 'stories=all&from=m20.zhen.choice&' + roof, walk: 'stories=all&from=m20.lamp.last-lamp&' + roof,
  gap: 'stories=all&from=m20.duel.gap&' + roof,
  clash: 'stories=all&from=m20.zhen.clash&' + roof,
  night: 'stories=all&from=m18.forty.knock&stand=55.4,250.1,143.4' };
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const start = Date.now();
const report = { layout, width, height, staged: !earned, build: process.env.CAMERA_BUILD, visits: [] };
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error('Camera session already in use');
mkdirSync(dir);
let page, visit;
const save = () => writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
const hard = setTimeout(async () => {
  report.failure = 'Page budget exceeded';
  save();
  page?.close();
  await closeSession(session);
  process.exit(1);
}, 163000);

// Reading the ranges and the cached boxes must not populate the cache.
function state(tag, story) {
  const { game: g, screen, input, draws } = window.one;
  const { behind, dress } = window.__city;
  const pieces = [];
  g.scene.traverse(o => {
    if (!o.isBatchedMesh || !o.slots) return;
    const info = o._geometryInfo;
    const uncached = info.find(i => !i.boundingBox && i.indexCount);
    pieces.push({ name: o.name, total: info.length, turnedOn: o.slots.filter(s => s.on && !s.bare).length,
      missing: info.filter(i => !i.boundingBox && i.indexCount).length, first: uncached?.indexStart,
      bytes: o.geometry.index.array.byteLength, draws: o.draws });
  });
  const { x, y, z } = g.hero.pos;
  const near = story === 'm18' && g.scene.getObjectByName('roofs, near');
  const rays = [];
  if (tag) {
    const c = g.camera, e = c.position, d = new one.THREE.Vector3();
    for (let j = 1; j < 10; j++) for (let i = 1; i < 16; i++) {
      d.set(i / 8 - 1, 1 - j / 5, .5).unproject(c).sub(e).normalize();
      const hit = g.phys.cast(e.x, e.y, e.z, d.x, d.y, d.z, 40, 1 | 16 | 32 | 64);
      if (hit) rays.push([i / 16, j / 10, hit.t, ...d.multiplyScalar(hit.t).add(e).toArray()]);
    }
  }
  return {
    deck: story === 'm18' ? { clear: window.__city.ground.clear.has('Quiet'),
      near: near && { id: near.id, visible: near.visible } } : undefined,
    beat: one.visit?.file.mine.live.get('beat')?.at[story], step: one.visit?.quests.step(story)?.id,
    picture: one.playing?.picture, veiled: one.veiled,
    rays, camera: tag ? [...g.camera.matrixWorld.elements, ...g.camera.projectionMatrix.elements] : undefined,
    now: performance.now(), phone: dress.city.phone, coarse: matchMedia('(pointer: coarse)').matches,
    gpu: screen.renderer.backend.isWebGPUBackend, at: [x, y, z], eye: g.camera.position.toArray(),
    yaw: g.camera.rotation.y, rig: g.cam.yaw, pitch: g.camera.rotation.x, fov: g.camera.fov, frame: g.filmed,
    locked: input.pointerLocked, blocked: input.blocked, dead: g.hero.dead, fight: g.fight.fighting,
    off: behind.off, has: behind.has, counts: { ...behind.told }, pieces, calls: draws?.calls, triangles: draws?.triangles,
  };
}

async function record(id, mode) {
  if (!scenes[id]) throw new Error('Unknown scene ' + id);
  const [width, height] = sizes[mode], touch = mode !== 'desktop';
  const label = mode === layout ? id : mode + '-' + id;
  const address = earned ? base : base + '?city=city&' + scenes[id];
  const night = id === 'night', story = night ? 'm18' : 'm20', beat = night ? 'that-night' : id === 'walk' ? 'last-lamp' : id;
  if (visit?.layout !== mode) {
    if (visit) await page.open('about:blank');
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
    await page.send('Emulation.setTouchEmulationEnabled', touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  }
  visit = { id: label, layout: mode, width, height, address, samples: [], errors: [], warnings: [] };
  report.visits.push(visit);
  if (earned) await page.initScript(init(earned.kept));
  await page.open(address);
  const end = Math.min(start + 145000, Date.now() + 90000);
  while (!await page.eval('!!window.one?.game?.hero && !!window.__city?.behind && !one.veiled')) {
    if (Date.now() > end) throw new Error('No roof');
    if (earned && !visit.play) {
      const play = await page.eval(`(() => {
        const b = [...document.querySelectorAll('button')].find(b =>
          b.getClientRects().length && !b.disabled && /Play/.test(b.innerText));
        if (!b) return;
        const r = b.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, text: b.innerText, restored: window.journeyRestored };
      })()`);
      if (play) {
        if (!play.restored || !/Continue|anyway/i.test(play.text)) throw Error('No intact Continue on the title');
        const { x, y } = play;
        if (touch) {
          await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await wait(65);
          await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else for (const type of ['mousePressed', 'mouseReleased'])
          await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
        if (/Continue/i.test(play.text)) visit.play = play;
      }
    } else if (touch) {
      const play = await page.eval(`(() => {
        const hit = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.innerText.includes('Play anyway'));
        if (hit) { const b = hit.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }
      })()`);
      if (play) {
        await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [play] });
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
    }
    await wait(100);
  }
  const sample = async tag => {
    const row = await page.eval('(' + state.toString() + ')(' + !!tag + ',' + JSON.stringify(story) + ')');
    visit.samples.push({ ...row, tag });
    if (row.phone !== touch || row.coarse !== touch) throw new Error('Wrong tier');
    if (tag) {
      save();
      console.log(label, tag, row.beat, row.at.map(n => +n.toFixed(2)), row.frame, row.off, row.has, row.counts.asked, row.counts.hidden, row.counts.pieces, row.calls, row.triangles,
        row.pieces.map(p => [p.total, p.missing, p.bytes]));
      writeFileSync(join(dir, label + '-' + tag + '.jpg'), await page.shot(width, height, touch ? .5 : 1, 90));
    }
    return row;
  };
  const onRoof = s => Math.abs(s.at[1] - 465.12) < 2 && !s.veiled && s.beat === beat && (!night || s.frame);
  const limit = Math.min(start + (night ? 130000 : 145000), Date.now() + (night ? 125000 : 65000));
  let row = await sample('load');
  if (earned) {
    if (!visit.play) throw Error('No real Continue click');
    visit.opened = await page.eval(`(() => {
      const { level, xp, coins } = one.visit.earner.person;
      return { level, xp, coins, difficulty: one.game.fight.ease.id };
    })()`);
    if (visit.opened.difficulty !== 'normal' || ['level', 'xp', 'coins'].some(k => visit.opened[k] !== earned.player[k]))
      throw Error('The saved player changed on Continue');
  }
  while (!onRoof(row)) {
    if (Date.now() > limit) throw new Error('No ' + beat + ' on the roof');
    await wait(night && row.beat === 'knock' ? 500 : 160);
    row = await sample();
  }
  await page.eval('(' + observe.toString() + ')()');
  await sample('arrival');
  const since = Date.now();
  const timings = night ? [1500, 5300, 9100, 11500, 14800, 17800, 21500, 24600, 27500, 29000]
    : [500, 1000, 2000, 4000, 6000, 8000, 10000, 12000];
  let next = 0;
  while (Date.now() - since < (night ? 30500 : mode !== layout && id === 'walk' ? 5200 : 13000)) {
    await wait(180);
    const ms = Date.now() - since;
    await sample(ms >= timings[next] ? 'frame-' + ++next : undefined);
  }
  if (id === 'walk') {
    const turn = turning(page, width, height, touch);
    try {
      // Move three strides out of the stairhead so the orbit is over the
      // actual deck. The starting aperture is only one metre across.
      const from = await sample('door');
      if (from.blocked || from.frame || from.beat !== 'last-lamp') throw new Error('No free look');
      const key = type => page.send('Input.dispatchKeyEvent', { type, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
      const stick = touch && await page.eval(`(() => {
        const r = document.querySelector('#touch .ring')?.getBoundingClientRect();
        return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`);
      const push = (type, dy) => page.send('Input.dispatchTouchEvent', { type,
        touchPoints: dy === undefined ? [] : [{ x: stick.x, y: stick.y + dy, id: 1 }] });
      try {
        if (touch) { await push('touchStart', 0); await push('touchMove', -54); }
        else await key('keyDown');
        await wait(970);
      } finally { if (touch) await push('touchEnd'); else await key('keyUp'); }
      await wait(550);
      const deck = await sample('deck'), first = deck.rig;
      if (Math.hypot(deck.at[0] - from.at[0], deck.at[2] - from.at[2]) < 2)
        visit.errors.push('Did not leave the stairhead');
      for (const quarter of [1, 2, 3, 4]) {
        await turn(first - quarter * Math.PI / 2);
        await sample('turn-' + quarter);
        await wait(1050);
        await sample('still-' + quarter);
      }
    } catch (e) { visit.errors.push(e.message); }
  }
  visit.visible = await page.eval('document.body.innerText');
  const trace = await page.eval('cameraLog.stop()');
  visit.summary = cover(trace);
  writeFileSync(join(dir, label + '-trace.json'), JSON.stringify(trace) + '\n');
  const last = visit.samples.at(-1);
  const actual = visit.samples.filter(onRoof);
  if (earned) {
    let exit;
    while (Date.now() < start + 153000) {
      exit = await sample();
      if (!exit.veiled && exit.beat && exit.beat !== 'that-night') { exit = await sample('exit'); break; }
      await wait(240);
    }
    visit.errors.push(...nightChecks(visit.samples[0], actual, exit));
  }
  if (!actual.length || !actual.some(s => s.has && s.counts.asked > 0)) visit.errors.push('No active roof depth test');
  if (!actual.some(s => s.pieces.some(p => p.total && !p.bytes))) visit.errors.push('No released city buffer');
  if (actual.some(s => s.pieces.some(p => p.missing && !p.bytes))) visit.errors.push('Missing bounds after upload');
  if (visit.samples.some(s => s.off) || !last.has || !last.gpu) visit.errors.push('Depth test disabled');
  if (visit.errors.length || !trace.length) process.exitCode = 1;
  save();
}

try {
  page = await connect(await browserUrlAsync(session));
  page.on(({ method, params }) => {
    if (!visit) return;
    if (method === 'Runtime.exceptionThrown') visit.errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) {
      const message = params.args.map(a => a.description ?? a.value).join(' ');
      const list = params.type === 'error' ? visit.errors : visit.warnings;
      if (!list.includes(message)) list.push(message);
    }
  });
  for (const step of path.split(',')) {
    const [mode, id] = step.includes('/') ? step.split('/') : [layout, step];
    if (Date.now() - start > (id === 'night' ? 28000 : 134000)) throw new Error('Continue in a new session');
    await record(id, mode);
  }
} catch (e) {
  report.failure = e.message;
  if (page) writeFileSync(join(dir, 'failure.jpg'), await page.shot(visit?.width ?? width, visit?.height ?? height).catch(() => ''));
  console.error(e.message);
  process.exitCode = 1;
} finally {
  page?.close();
  await closeSession(session);
  clearTimeout(hard);
  save();
  for (const v of report.visits) console.log(v.id, v.errors.slice(0, 3));
}
