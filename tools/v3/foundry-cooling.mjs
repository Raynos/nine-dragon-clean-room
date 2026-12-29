// Stage only a public street start on /one/. Walk both ways on the normal
// controls. The fixed comparisons use the separate gaps/gap-foundry kit.
// node tools/v3/foundry-cooling.mjs http://127.0.0.1:54104/one/ new-folder desktop approach
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';

const [base, dir, layout = 'desktop', route = 'approach'] = process.argv.slice(2);
const sizes = { desktop: [1440, 900], portrait: [402, 874], landscape: [874, 402] };
const starts = {
  approach: [-124.6, 64.05, 197],
  return: [-144.5, 64.05, 229.5],
  yard: [-138, 64.05, 220],
  service: [-138, 64.05, 220],
  high: [-138, 164.05, 103.5],
};
const session = 'nine-dragon-v3-underpass', url = new URL(base);
if (!Object.hasOwn(sizes, layout) || !Object.hasOwn(starts, route) || !dir
    || !['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/one/' || url.hash || url.search)
  throw Error('Give a local /one/ build address, a fresh output directory, layout and route.');
const [width, height] = sizes[layout], touch = layout !== 'desktop', start = starts[route];
url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + start.join(',');
const busy = async () => JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active;
if (await busy()) throw Error('The private underpass browser is in use.');
mkdirSync(dir);
const report = { route, layout, width, height, start, url: url.href, errors: [], warnings: [], downloads: [], trace: [], shots: {} };
const nap = ms => new Promise(done => setTimeout(done, ms));
async function until(fn, seconds, why) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) { const p = await fn(); if (p) return p; await nap(55); }
  throw Error(why);
}
let page;
try {
  page = await connect(await browserUrlAsync(session));
  const { send, eval: read } = page;
  const requests = new Map();
  page.on(m => {
    const p = m.params;
    if (m.method === 'Network.requestWillBeSent') requests.set(p.requestId, p.request.url);
    if (m.method === 'Network.loadingFailed') report.downloads.push({ url: requests.get(p.requestId), error: p.errorText, cancelled: p.canceled });
    if (m.method === 'Network.responseReceived' && (p.response.status >= 400 || /edges-files|city(\.v1)?\.gz/.test(p.response.url)))
      report.downloads.push({ url: p.response.url, status: p.response.status, cache: p.response.fromDiskCache });
    if (m.method === 'Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(m.params.type)) {
      const text = m.params.args.map(a => a.value ?? a.description).join(' ');
      if (m.params.type === 'error' || /not painted|painter broke|yard-stair|failed to load/i.test(text)) report.errors.push(text);
      else report.warnings.push(text);
    }
  });
  await send('Network.enable');
  const sample = async () => {
    const p = await read(`(() => {
      const g=one.game, h=g.hero, r=one.screen.renderer;
      return { ...h.pos, yaw:g.cam.yaw, pitch:g.cam.pitch, eye:g.camera.position.toArray(),
        hp:h.vital.hp, dead:h.dead, grounded:h.grounded, time:g.fight.time, ms:performance.now(),
        calls:r.info?.render?.drawCalls, triangles:r.info?.render?.triangles };
    })()`);
    report.trace.push(p);
    return p;
  };
  const shot = async name => {
    const p = await sample();
    report.shots[name] = { ...p, ...await read(`(() => {
      const g=one.game, cam=g.camera, person=one.visit.earner.person, r=one.screen.renderer;
      const yard=window.__city?.dress?.all?.get('yard-stair');
      return { body:document.body.innerText, word:one.playing?.use?.()?.word, hour:one.visit.hour,
        coins:person.coins, xp:person.xp, level:person.level, fov:cam.fov, zoom:cam.zoom,
        yard:yard?.looks ? { visible:yard.group?.visible, awake:yard.awake, movers:yard.looks.look?.movers?.length||0,
          things:yard.looks.things?.map(o=>[o.name,o.visible,o.children?.length,o.count]) } : String(yard),
        phone:g.told.phone, gpu:r.backend?.isWebGPUBackend, memory:r.info?.memory, heap:performance.memory?.usedJSHeapSize,
        projection:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements, inputs:window.coldWalk };
    })()`) };
    writeFileSync(join(dir, name + '.jpg'), await page.shot(width, height, 1, 89));
    report.shots[name].captured = await read('performance.now()');
  };
  const key = (type, k) => send('Input.dispatchKeyEvent', { type, ...(k === ' ' ?
    { code: 'Space', key: ' ', windowsVirtualKeyCode: 32 } :
    { code: 'Key' + k, key: k.toLowerCase(), windowsVirtualKeyCode: k.charCodeAt(0) }) });
  const finger = (type, p) => send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ id: 1, ...p }] : [] });
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.open(url.href);
  report.coarse = await read('matchMedia("(pointer: coarse)").matches');
  if (report.coarse !== touch) throw Error('Unexpected pointer type');
  await until(() => read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`), 75, 'No street after loading');
  await read(`(() => {
    window.coldWalk = { touches:0, keys:0, mouse:0 };
    // A tab-local observer. No engine hooks. Include screenshot stalls in
    // the raw trace and retain each capture interval so they can be isolated.
    window.coldFrames = [];
    const record = t => {
      const g=one.game, h=g.hero, r=one.screen.renderer.info, p=h.pos;
      coldFrames.push([t,p.x,p.y,p.z,g.cam.yaw,r.render.drawCalls,r.render.triangles,r.memory?.geometries,
        r.memory?.textures,performance.memory?.usedJSHeapSize]);
      if (coldFrames.length < 18000) window.coldRequest = requestAnimationFrame(record);
    };
    window.coldRequest = requestAnimationFrame(record);
    addEventListener('pointerdown', e => { if(e.isTrusted && e.pointerType === 'touch') coldWalk.touches++; }, true);
    addEventListener('keydown', e => { if(e.isTrusted) coldWalk.keys++; }, true);
    addEventListener('mousemove', e => { if(e.isTrusted) coldWalk.mouse++; }, true);
  })()`);
  await nap(1120);
  const button = css => until(() => read(`(() => {
    const b=document.querySelector(${JSON.stringify(css)})?.getBoundingClientRect();
    return b?.width && { x:b.x+b.width/2, y:b.y+b.height/2 };
  })()`), 5, 'Missing control ' + css);
  const stick = touch && await button('#touch .ring:not(.far)');
  const controls = { sample, key, finger, nap, touch, report, stick };
  const { face: swipe } = hands(controls), { step, pause, steer } = walking(controls, 63.4);
  let mouse = width - 60, vertical = height * .5;
  const move = type => send('Input.dispatchMouseEvent', { type, x: mouse, y: vertical, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
  async function face(yaw, pitch = -.12) {
    if (touch) await swipe(yaw);
    else if (!await read('!!document.pointerLockElement')) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await move(type);
      await until(() => read('!!document.pointerLockElement'), 3, 'Mouse look did not start');
    }
    for (let i = 0; i < 18; i++) {
      const p = await sample(), dx = p.yaw - yaw, turn = Math.atan2(Math.sin(dx), Math.cos(dx)), tilt = p.pitch - pitch;
      if (Math.abs(turn) < .10 && Math.abs(tilt) < .09) return;
      if (touch) {
        const x = width * .55, y = height * .42;
        await finger('touchStart', { x, y });
        await finger('touchMove', { x: x + Math.max(-55, Math.min(55, turn * 105)), y: y + Math.max(-52, Math.min(52, tilt * 105)) });
        await finger('touchEnd');
      } else {
        mouse += Math.max(-235, Math.min(235, Math.round(turn / .0023)));
        vertical += Math.max(-115, Math.min(115, Math.round(tilt / .0023)));
        await move('mouseMoved');
      }
      await nap(120);
    }
    report.warnings.push('Control stopped short of requested view ' + [yaw, pitch]);
  }
  const look = async (name, x, z, pitch) => {
    const p = await sample();
    await face(Math.atan2(p.x - x, p.z - z), pitch);
    await nap(370);
    await shot(name);
  };
  const go = async (x, z, r = .39) => step(x, z, p => Math.hypot(x - p.x, z - p.z) < r, 10000);
  await shot('arrival');
  const a = report.shots.arrival;
  if (a.dead || a.phone !== touch || Math.hypot(a.x - start[0], a.y - start[1], a.z - start[2]) > 1.2)
    throw Error('Wrong arrival or controls');
  if (route === 'high') {
    await look('upper', -138, 220, -.71);
  } else if (route === 'service') {
    await look('turn', -138.24, 206.28, -.31);
    await go(-138.38, 208.35);
    await pause();
    await look('vent', -138.24, 206.28, .03);
    await steer(.12187, -.99255, (await sample()).yaw);
    await nap(880);
    await pause();
    await shot('touching');
    await look('beam', -138.24, 206.28, .71);
    await look('from-wall', -135, 217);
    await go(-135, 213);
    await go(-127.4, 214.8);
    await pause();
    await look('shield', -120.9, 212.5, .31);
    await look('gauge', -123.9, 219.9, .28);
    await go(-130.98, 223.52);
    await pause();
    await look('collect', -127.1, 227, .25);
    await go(-135.3, 227.8);
    await pause();
    await look('off-duty', -130.2, 234.6, .21);
    await go(-138.7, 229);
    await pause();
    await look('fence', -138.25, 231, -.12);
    await look('stops', -136.6, 213, -.34);
    await go(-138, 220);
    await pause();
  } else {
    if (route === 'approach') {
      await look('way-in', -131.5, 209);
      // Some builds show the roofs before the storeys from Slag Heap.
      // Keep a second, motionless reading at the same eye before walking.
      await nap(1800);
      await shot('settled');
      await go(-131.5, 209);
      await pause();
      await look('return-wall', -135, 205, .36);
      await look('way-in-turn', -138, 220);
      await go(-138, 220);
      await pause();
    } else if (route === 'return') {
      await look('from-fence', -138, 220);
      await go(-138, 220);
      await pause();
    }
    await face(-Math.PI / 6, -.14);
    await nap(1600);
    await shot('yard');
    await look('tanks', -121, 221, .14);
    await look('rear', -138, 231);
    await look('beside', -147, 215, .07);
    await look('window', -135.7, 207, .04);
    await go(-136.55, 213.2);
    await pause();
    await look('signal', -135.2, 206.9, .13);
    await nap(1900);
    await shot('rack');
    await go(-135.6, 207.7);
    await pause();
    await look('seam', -135.6, 206, -.16);
    await look('under', -135.6, 206, .68);
    await look('back', -139, 221, -.06);
    await go(-138, 220);
    await go(-141, 228);
    await pause();
    await look('last', -124.6, 197, -.04);
    await go(-138, 220);
    if (route === 'approach') {
      await go(-131.5, 209);
      await go(-124.6, 197);
    } else if (route === 'return') await go(-144.5, 229.5);
    await pause();
  }
  await shot('finish');
  const b = report.shots.finish;
  if (!b.grounded || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 1.12) throw Error('Missed the return');
  if (report.trace.some(p => p.hp !== a.hp || p.dead)) throw Error('Injury on route');
  if (a.coins !== b.coins || a.xp !== b.xp) throw Error('Changed player earnings');
  if (!(touch ? b.inputs.touches && !b.inputs.keys : b.inputs.mouse && (route === 'high' || b.inputs.keys))) throw Error('Missing trusted input');
  if (report.errors.length) throw Error('Page exception');
  console.log(layout, route, Object.keys(report.shots).length, 'frames', b.x, b.y, b.z, b.inputs);
} catch (error) {
  report.failure = error.message;
  if (page) await page.shot(width, height, 1, 84).then(data => writeFileSync(join(dir, 'failure.jpg'), data)).catch(() => {});
  console.log(route, report.failure, report.trace.at(-1), report.errors);
  process.exitCode = 1;
} finally {
  if (page) {
    report.frameFields = ['ms','x','y','z','yaw','calls','triangles','geometries','textures','heap'];
    report.frames = await page.eval('(() => { cancelAnimationFrame(window.coldRequest); return window.coldFrames||[] })()').catch(() => []);
  }
  page?.close();
  await closeSession(session);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify(report, null, 2) + '\n');
  await until(async () => !(await busy()), 6, 'Browser did not close');
}
