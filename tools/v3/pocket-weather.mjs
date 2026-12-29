// Take a cold street and the same street again on one browser profile.
// Soap and yard stage a street and a story start. Market opens the retained
// Night Market exit with Continue, then its actual last save. Serve a hashed
// local build with its normal cache policy and a fresh browser session.
// node tools/v3/pocket-weather.mjs http://127.0.0.1:54102/one/ new-folder soap landscape
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { walking } from './firstwalk-miss.mjs';
import { inventoryBytes, warmedAssets } from './pocket-meter.mjs';
import { continuation, init } from './journey-resume.mjs';

const [base, dir, route = 'soap', layout = 'landscape'] = process.argv.slice(2);
const session = process.env.STREET_SESSION || 'nine-dragon-v3-firstwalk';
const sizes = { desktop: [1440, 900], landscape: [874, 402], portrait: [402, 874] };
const soap = route === 'soap', market = route === 'market';
const start = market ? [-1.5, 226.03, 88.6] : soap ? [-127.26, 226.4, -37.94] : [-124.6, 64.05, 197];
if (!dir || !['yard', 'soap', 'market'].includes(route) || !Object.hasOwn(sizes, layout) ||
    !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/one\/$/.test(base)) throw Error('Expected local /one/, new folder, yard, market or soap and a layout');
const [width, height] = sizes[layout], touch = layout !== 'desktop';
const url = market ? base : base + '?city=city&mute=1&stories=all&from=m7.lift&stand=' + start.join(',');
const retained = market && continuation(JSON.parse(readFileSync(new URL('../../tests/v3/journey/kept/m1.json', import.meta.url), 'utf8')));
const busy = async () => JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active;
if (await busy()) throw Error('Browser session already in use');
mkdirSync(dir);
const report = { layout, route, start, errors: [], warnings: [] };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(read, ms, message) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const hit = await read();
    if (hit) return hit;
    await wait(80);
  }
  throw Error(message);
}

function scene(inventory) {
  const { game, screen } = window.one, r = screen.renderer, roll = inventory(r);
  const { drawCalls, triangles } = r.info.render, image = game.scene.getObjectByName('papers on the walls');
  let paper;
  if (image?.triangles) image.material.colorNode.traverse(n => {
    if (!n.isTextureNode || n.value?.image?.width !== 2048 || n.value.image.height !== 1536) return;
    const actual = r.backend.get(n.value)?.texture;
    if (actual?.width === 2048 && actual.height === 1536) paper = { sheet: n.value.id, faces: image.triangles };
  });
  return { at: performance.now(), webgpu: r.backend.isWebGPUBackend, eye: game.camera.position.toArray(),
    bytes: r.info.memory.total, drawCalls, triangles, walls: roll.walls, paper };
}

let page;
const hard = setTimeout(async () => {
  report.failure = 'Page budget exceeded';
  writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
  page?.close(); await closeSession(session); process.exit(1);
}, 135000);
try {
  page = await connect(await browserUrlAsync(session));
  const { eval: read, send } = page;
  const transfers = new Map(), pending = new Map(), cached = [];
  let warm = false;
  page.on(({ method, params }) => {
    if (method === 'Runtime.exceptionThrown') report.errors.push(params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(params.type))
      (params.type === 'error' ? report.errors : report.warnings).push(params.args.map(a => a.value ?? a.description).join(' '));
    if (method === 'Network.responseReceived') {
      const r = params.response;
      if (!r.url.startsWith(base.slice(0, -5) + '/assets/') || r.status !== 200 || r.fromServiceWorker) return;
      if (warm && r.fromDiskCache) cached.push({ url: r.url });
      if (!warm && !r.fromDiskCache && !r.fromPrefetchCache) pending.set(params.requestId, r.url);
    }
    if (method === 'Network.loadingFinished' && pending.has(params.requestId)) {
      if (!warm && params.encodedDataLength > 0) transfers.set(pending.get(params.requestId), params.encodedDataLength);
      pending.delete(params.requestId);
    }
  });
  await send('Network.enable');
  await send('Runtime.enable');
  await send('Network.clearBrowserCache');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (retained) await page.initScript(init(retained.kept));
  for (const visit of ['cold', 'warm']) {
    warm = visit === 'warm';
    if (warm) await page.open('about:blank');
    const trip = report[visit] = { shots: {} };
    await page.open(url);
    if (retained) {
      const title = () => read(`(() => {
        const b = [...document.querySelectorAll('button')].find(b =>
          b.getClientRects().length && !b.disabled && /Play/.test(b.innerText));
        if (!b) return;
        const r = b.getBoundingClientRect();
        return { x:r.x+r.width/2, y:r.y+r.height/2, text:b.innerText, restored:!!window.journeyRestored };
      })()`);
      for (let attempt = 0; attempt < 2; attempt++) {
        const play = await until(title, 20000, 'No title');
        if (play.restored === warm || !/Continue|anyway/i.test(play.text)) throw Error('No intact Night Market Continue');
        const { x, y } = play;
        if (touch) {
          await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y }] });
          await wait(70);
          await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else for (const type of ['mousePressed', 'mouseReleased'])
          await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
        if (/Continue/i.test(play.text)) { trip.play = play; break; }
        await until(() => read('!document.getElementById("phone")'), 5000, 'Phone warning');
      }
      if (!trip.play) throw Error('Did not continue');
    }
    await until(() => read("!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' && document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')"), 75000, 'No street after loading');
    if (touch !== await read('matchMedia("(pointer: coarse)").matches')) throw Error('Wrong pointer');
    const sample = () => read('(() => {const {hero:h, cam} = one.game; return {...h.pos, dead:h.dead, hp:h.vital.hp, pitch:cam.pitch, yaw:cam.yaw}})()');
    const finger = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
    const key = (type, k) => send('Input.dispatchKeyEvent', { type, code: 'Key' + k, key: k.toLowerCase(), windowsVirtualKeyCode: k.charCodeAt(0) });
    const stick = touch && await until(() => read("(() => {const r=document.querySelector('#touch .ring:not(.far)')?.getBoundingClientRect();return r?.width ? { x:r.x+r.width/2, y:r.y+r.height/2 } : null})()"), 5000, 'No stick');
    const { step, pause } = walking({ sample, key, finger, nap: wait, touch, stick }, start[1] - 4);
    let x = width - 60, y = height / 2;
    const mouse = type => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
    async function face(yaw, pitch) {
      if (!touch && !await read('!!document.pointerLockElement')) {
        for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await mouse(type);
        await until(() => read('!!document.pointerLockElement'), 3000, 'No mouse look');
      }
      for (let i = 0; i < 20; i++) {
        const p = await sample(), dx = p.yaw - yaw, turn = Math.atan2(Math.sin(dx), Math.cos(dx)), tilt = p.pitch - pitch;
        if (Math.abs(turn) < .09 && Math.abs(tilt) < .08) return;
        if (touch) {
          const a = width * .55, b = height * .42;
          await finger('touchStart', { x: a, y: b });
          await finger('touchMove', { x: a + Math.max(-55, Math.min(55, turn * 105)), y: b + Math.max(-52, Math.min(52, tilt * 105)) });
          await finger('touchEnd');
        } else {
          x += Math.max(-235, Math.min(235, Math.round(turn / .0023)));
          y += Math.max(-115, Math.min(115, Math.round(tilt / .0023)));
          await mouse('mouseMoved');
        }
        await wait(120);
      }
      throw Error('Lens did not settle');
    }
    const take = async name => {
      const p = await sample(), info = await read('(' + scene + ')(' + inventoryBytes + ')');
      trip.shots[name] = { p, ...info };
      writeFileSync(join(dir, visit + '-' + name + '.jpg'), await page.shot(width, height, 1, 90));
      if (!info.webgpu || p.dead || !info.walls.length) throw Error('Missing active street');
      if (soap && (!info.paper || info.paper.sheet !== trip.shots.opening.paper?.sheet)) throw Error('Missing or changed paper');
    };
    const at = await sample(), yaw = market ? -Math.PI / 2 : soap ? Math.atan2(.7057, -.7085) : Math.atan2(6.9, -12);
    if (retained) {
      trip.player = await read(`(() => {const {level,xp,coins}=one.visit.earner.person;
        return {level,xp,coins,done:one.visit.quests.done('m1'),ease:one.game.fight.ease.id}})()`);
      if (!trip.player.done || trip.player.ease !== 'normal' ||
          ['level', 'xp', 'coins'].some(k => trip.player[k] !== retained.expected[k])) throw Error('Wrong market progress');
    }
    if (Math.hypot(at.x - start[0], at.y - start[1], at.z - start[2]) > .7) throw Error('Wrong starting floor');
    await face(yaw, -.12); await wait(1500); await take('opening');
    const next = market ? [5.8, 93.6] : soap ? [-129.28, -39.95] : [-131.5, 209];
    if (market) await step(5.8, 88.8);
    await step(...next); await pause();
    await face(market ? Math.PI : soap ? yaw : .713, market || soap ? -.12 : .36); await wait(600); await take('near');
    if (market) await step(5.8, 88.8);
    await step(start[0], start[2]); await pause();
    await face(yaw, -.12); await wait(900); await take('return');
    const back = trip.shots.return.p;
    if (Math.hypot(at.x - back.x, at.y - back.y, at.z - back.z) > 1 || at.hp !== back.hp) throw Error('Did not safely return');
  }
  report.reused = warmedAssets(transfers, cached).length;
  if (!report.reused) throw Error('No hashed transfer from the first page observed on the second');
  if (report.errors.length) throw Error(report.errors[0]);
  console.log(layout, route, report.reused, 'cache hits from the cold page', report.warnings.length, 'warnings');
} catch (error) {
  report.failure = String(error); process.exitCode = 1;
  console.error(report.failure);
} finally {
  clearTimeout(hard);
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'report.json'), JSON.stringify(report, null, 2));
}
