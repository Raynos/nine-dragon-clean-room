// Controlled approaches to physical city rooms in pages/one. Supply only the
// named arrival and square fixture. A later layout can resume a saved position,
// so walk outside before testing entry in every layout.
// node tools/v3/market-rooms.mjs well desktop,portrait,landscape <new directory>
// node tools/v3/market-rooms.mjs yard desktop,portrait,landscape <new directory>
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';

const [route, layouts, dir] = process.argv.slice(2);
const rad = Math.PI / 180, angle = -26.001;
const doors = {
  well: { spot: 'the-well/contract', x: 2 + 38.6 * Math.sin(angle * rad), y: 211, z: 4 + 38.6 * Math.cos(angle * rad), turn: angle + 180 },
  yard: { spot: 'west-market/rice', x: -232.242, y: 250, z: 136.857, turn: 79.578 },
};
const views = { desktop: [1280, 720], portrait: [402, 874], landscape: [874, 402] };
if (!dir || !doors[route] || layouts.split(',').some(k => !views[k])) throw Error('Expected room, layouts and new output directory.');
const door = doors[route], c = Math.cos(door.turn * rad), s = Math.sin(door.turn * rad);
const session = 'nine-dragon-v3-market', url = 'http://localhost:54108/one/?city=city&mute=1&res=1';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw Error('The market session is busy.');
mkdirSync(dir);
const trace = [], errors = [], nap = ms => new Promise(ok => setTimeout(ok, ms));
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send } = page, read = expr => page.eval(expr, 10000);
  page.on(m => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); });
  const kept = JSON.parse(readFileSync(new URL('../saves/square.json', import.meta.url), 'utf8')).kept;
  kept['test-one.spot'] = door.spot;
  await page.initScript(`if (location.origin === 'http://localhost:54108' && !sessionStorage.getItem('visit-' + location.hash)) {
    sessionStorage.setItem('visit-' + location.hash, '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }`);
  const finger = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
  const key = (k, on) => send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', key: k.toLowerCase(), code: 'Key' + k, windowsVirtualKeyCode: k.charCodeAt(0) });
  const state = async () => {
    const q = await read(`(() => {
      const g = one.game, h = g.hero;
      return { pos: h.pos, yaw: g.cam.yaw, camera: g.camera.position, arm: g.cam.arm, grounded: h.grounded, act: h.st,
        veil: one.veiled, use: one.playing.use?.()?.word, hint: document.querySelector('.hint-box:not([hidden])')?.innerText, draws: one.draws };
    })()`);
    const x = q.pos.x - door.x, z = q.pos.z - door.z;
    return { ...q, right: x * c - z * s, depth: -x * s - z * c };
  };
  for (const layout of layouts.split(',')) {
    const [width, height] = views[layout], touch = layout !== 'desktop';
    const report = { layout, width, height, shots: [], steps: [] };
    trace.push(report);
    const shot = async name => {
      const q = await state();
      report.shots.push({ name, ...q });
      console.log(layout, name, q.right.toFixed(2), q.depth.toFixed(2), q.pos.y.toFixed(2), q.draws, q.use);
      writeFileSync(join(dir, layout + '-' + name + '.jpg'), await page.shot(width, height, 1, 88));
      return q;
    };
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
    await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
    await page.open(url + '&tier=' + (touch ? 'phone' : 'desktop') + '#' + layout);
    const ready = "!!window.one?.game?.hero && !!window.__city && !one.veiled && !one.game.filmed && !one.input.blocked && document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')";
    for (const end = Date.now() + 75000; !(await read(ready));) {
      if (Date.now() > end) throw Error('No playable city');
      await nap(120);
    }
    await nap(1100);
    report.tier = await read(`({ coarse: matchMedia('(pointer: coarse)').matches, phone: one.game.told.phone,
      renderer: __city.dress.city?.phone, dpr: devicePixelRatio, gpu: one.screen.renderer.backend?.isWebGPUBackend })`);
    assert.deepEqual([report.tier.coarse, report.tier.phone, report.tier.renderer], [touch, touch, touch]);
    const walk = async (right, depth) => {
      const to = { x: door.x + right * c - depth * s, z: door.z - right * s - depth * c };
      let stick, best = Infinity, moved = Date.now();
      const keys = new Set();
      try {
        for (const end = Date.now() + 6500; Date.now() < end;) {
          const q = await state(), dx = to.x - q.pos.x, dz = to.z - q.pos.z, d = Math.hypot(dx, dz);
          report.steps.push({ to, ...q });
          if (d < .22 || Date.now() - moved > 1250) break;
          if (d < best - .05) { best = d; moved = Date.now(); }
          const x = (dx * Math.cos(q.yaw) - dz * Math.sin(q.yaw)) / d, y = (dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw)) / d;
          if (touch) {
            if (!stick) {
              stick = await read("(() => { const b = document.querySelector('#touch .ring:not(.far)').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()");
              await finger('touchStart', stick);
            }
            const r = Math.min(48, 15 + d * 32);
            await finger('touchMove', { x: stick.x + r * x, y: stick.y + r * y });
          } else {
            const want = (x > .38 ? 'D' : x < -.38 ? 'A' : '') + (y > .38 ? 'S' : y < -.38 ? 'W' : '');
            for (const k of keys) if (!want.includes(k)) { await key(k, false); keys.delete(k); }
            for (const k of want) if (!keys.has(k)) { await key(k, true); keys.add(k); }
          }
          await nap(55);
        }
      } finally {
        if (stick) await finger('touchEnd');
        for (const k of keys) await key(k, false);
      }
      await nap(620);
    };
    await shot('arrival');
    const face = turning(page, width, height, touch);
    if (route === 'yard') await face(door.turn * rad);
    await walk(0, -1.35);
    await shot('threshold');
    await walk(0, 1.8);
    await shot('inside');
    if (route === 'yard') {
      await walk(.79, 1.06);
      const q = await state();
      await face(door.turn * rad - Math.atan2(2.27 - q.right, 1.77 - q.depth));
      await nap(400);
      await shot('counter');
    }
    await walk(0, -1.6);
    await shot('outside');
    await page.open('about:blank');
  }
  assert.deepEqual(errors, []);
  for (const row of trace) {
    assert.ok(row.shots[1].depth < -.8, row.layout + ' did not start on the street');
    assert.ok(row.shots[2].depth > .75, row.layout + ' did not get in');
    assert.ok(row.shots.at(-1).depth < -.8, row.layout + ' did not get out');
    assert.ok([...row.steps, ...row.shots].some(q => q.use === (route === 'yard' ? 'Order porridge' : 'Sit down for tea')), row.layout + ' missed service');
    assert.ok(row.steps.every(q => !q.veil && Math.abs(q.pos.y - door.y) < .25), row.layout + ' left the street');
  }
} finally {
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify({ door, trace, errors }, null, 2) + '\n');
}
