// One fresh, ordinary Continue per invocation. Serve the production build
// without caching. Never use "from", dev controls, a clock override or a bot.
// node tools/v3/coach.mjs http://127.0.0.1:54106/one/ <new directory> m2 desktop
// Also m19, portrait and landscape. The touch layouts are Chrome emulations.
// COACH_SAVE may name a normal active checkpoint from first-six. COACH_SESSION
// selects the isolated browser profile. Both default to this probe's usual run.
// COACH_WARM=1 adds a second trip, on the page's own new save. Serve without
// --no-cache for that pair. The second report goes in a separate warm folder.
// COACH_RECEIPTS can point to that server's optional --receipts file.
// POCKET_METER=1 attributes the renderer's buffer and texture allocations.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release, type } from 'node:os';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { record } from './journey-save.mjs';
import { checkRide, checkSteel } from './coach-check.ts';
import { followCoach, watchCoaches } from './coach-observe.mjs';
import { inventoryBytes, sameTransfer, warmedAssets, workerTransfer } from './pocket-meter.mjs';

const [address, dir, mission, layout] = process.argv.slice(2);
const sizes = { desktop: [1440, 900], portrait: [402, 874], landscape: [874, 402] };
const beats = { m2: 'king', m19: 'downhill' };
if (!dir || !Object.hasOwn(sizes, layout) || !Object.hasOwn(beats, mission) ||
    !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/one\/$/.test(address))
  throw new Error('Expected the local /one/ URL, new output directory, m2 or m19, and desktop, portrait or landscape.');
const [width, height] = sizes[layout], touch = layout !== 'desktop', deviceScaleFactor = touch ? 2 : 1;
const file = process.env.COACH_SAVE;
const saved = JSON.parse(readFileSync(file || new URL(`../../tests/v3/coach/${mission}.json`, import.meta.url), 'utf8'));
const beat = beats[mission], parts = JSON.parse(saved.kept['test-one.both-hands.mine.1']).parts;
if (saved.made || saved.row !== 'Continue' || saved.mission !== mission || parts.beat.at[mission] !== beat || parts.beat.at[mission + ' amid'] !== 'yes')
  throw new Error('Expected an in-progress coach save');

if (file) {
  const earned = record(saved.kept, Number(mission.slice(1)), beat);
  if (!earned) throw Error('Expected a normal save through the preceding mission');
  saved.kept = earned.kept;
}

const session = process.env.COACH_SESSION || 'nine-dragon-v3-coach';
if (JSON.parse(await ab(session, 'session', 'info', '--json')).data?.active) throw new Error(`Close the occupied ${session} session first`);
mkdirSync(dir);
const pair = process.env.COACH_WARM === '1';
const receipts = process.env.COACH_RECEIPTS;
const transferred = new Map();
function trip(warm) {
  const begin = Date.now(), output = warm ? join(dir, 'warm') : dir;
  if (warm) mkdirSync(output);
  const report = {
    mission, beat, layout, width, height, deviceScaleFactor, os: [type(), release()],
    start: new Date(begin).toISOString(), source: warm ? 'Previous page exit' : saved.source, story: parts.story.on,
    errors: [], warnings: [], shots: [], actions: [],
    network: { responses: 0, cached: [], reused: [], city: [], documents: [], chunks: [] },
  };
  const ms = () => Date.now() - begin;
  const save = (file, data) => writeFileSync(join(output, file), data);
  return { warm, report, ms, save };
}
const sleep = ms => new Promise(done => setTimeout(done, ms));
async function until(question, why, seconds = 15) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
    const result = await question();
    if (result) return result;
    await sleep(60);
  }
  throw new Error(why);
}

async function play({ warm, report, ms, save }, page) {
  const { network, errors, warnings } = report;
  const { send, eval: read } = page;
  report.browser = (await send('Browser.getVersion')).product;
  // Chrome can reuse an image loaded earlier on this very page. Require
  // evidence of the first network transfer before accepting such a repeat.
  const requests = new Map(), loaded = new Map(), memory = new Set(), workers = [];
  page.on(({ method, params: p }) => {
    if (method === 'Network.requestWillBeSent' && /\/assets\/(start|city|edges-files)-[\w-]+\.js$/.test(p.request.url))
      network.chunks.push({ url: p.request.url, ms: ms() });
    if (method === 'Network.requestServedFromCache') memory.add(p.requestId);
    if (method === 'Network.loadingFinished' && requests.has(p.requestId) && p.encodedDataLength > 0)
      loaded.set(requests.get(p.requestId), p.encodedDataLength);
    if (method === 'Network.responseReceived') {
      const r = p.response;
      network.responses++;
      const local = memory.delete(p.requestId);
      if (pair && p.type !== 'Document' && sameTransfer(loaded, r))
        network.reused.push({ url: r.url, type: p.type, firstBytes: loaded.get(r.url), disk: true });
      else if (pair && !warm && receipts && p.type !== 'Document' && r.status === 200 &&
          r.fromDiskCache && !r.fromPrefetchCache && !r.fromServiceWorker) {
        const header = name => Object.entries(r.headers).find(([k]) => k.toLowerCase() === name)?.[1];
        workers.push({ url: r.url, type: p.type, status: r.status, disk: true, at: Date.now(),
          key: header('x-asset-transfer'), bytes: Number(header('content-length')) });
      }
      else if (r.fromDiskCache || r.fromServiceWorker || r.fromPrefetchCache || r.status === 304)
        network.cached.push({ url: r.url, type: p.type, status: r.status });
      else if (local) {
        const firstBytes = loaded.get(r.url);
        const inline = /^(data|blob):/.test(r.url);
        (firstBytes || inline ? network.reused : network.cached).push({
          url: r.url.slice(0, 240), type: p.type, firstBytes, inline,
        });
      } else if (r.status === 200) requests.set(p.requestId, r.url);
      if (p.type === 'Document') network.documents.push(r.url);
      if (r.url.includes('.city.')) network.city.push(r.url);
      if (r.status >= 400) errors.push(r.status + ' ' + r.url);
    }
    if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (method === 'Log.entryAdded' && ['warning', 'error'].includes(p.entry.level))
      (p.entry.level === 'error' ? errors : warnings).push(p.entry.text);
    if (method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(p.type))
      (p.type === 'error' ? errors : warnings).push(p.args.map(a => a.value ?? a.description).join(' '));
  });
  await send('Log.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: !pair });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: touch });
  if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.initScript(`(${watchCoaches})()`);
  // Only the game's pagehide save, in an empty profile, before opening Play.
  if (!warm) await page.initScript(`if (location.href === ${JSON.stringify(address)} && !localStorage.length) {
    for (const [k,v] of Object.entries(${JSON.stringify(saved.kept)})) localStorage.setItem(k, v);
    window.coachContinued = true;
  }`);
  const opening = Date.now();
  await page.open(address);
  if (warm) {
    const continuing = record(await read('({ ...localStorage })'), Number(mission.slice(1)), beat);
    if (!continuing || await read('!!window.coachContinued')) throw Error('Reload lost the active checkpoint');
  } else if (!await read('!!window.coachContinued')) throw new Error('Profile was not empty');
  const shot = async name => {
    save(name + '.jpg', await page.shot(width, height, 1, 90));
    report.shots.push({ name, ms: ms(), frame: await read('window.coachRide?.frames.length') });
    if (process.env.POCKET_METER) {
      const costs = report.costs ??= {};
      costs[name] = await read('(' + inventoryBytes + ')(one.screen.renderer)');
    }
  };
  const centre = (selector, word = '') => read(`(() => {
    const b = Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(e => e.getClientRects().length && !e.disabled && e.innerText.includes(${JSON.stringify(word)}));
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.left + r.width/2, y: r.top + r.height/2, label: b.getAttribute('aria-label') || b.innerText };
  })()`);
  const finger = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ id: 1, x, y }] });
  const tap = async ({ x, y, label }) => {
    report.actions.push({ ms: ms(), label, x, y });
    if (touch) {
      await finger('touchStart', x, y);
      await sleep(70);
      await finger('touchEnd');
    } else {
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
  };
  const strike = async () => {
    if (touch) {
      const point = await until(() => centre('#touch .button.attack'), 'No visible Cut button', 2);
      return tap({ ...point, label: 'Cut' + (point.label ? ' (' + point.label + ')' : '') });
    }
    await tap({ x: 720, y: 450, label: 'LMB' });
  };
  const playButton = () => until(() => centre('button', 'Play'), 'No Play button', 30);
  const start = await playButton();
  const selected = ms();
  network.play = selected;
  await tap(start);
  if (touch && /anyway/i.test(start.label)) {
    await until(() => read('!document.getElementById("phone")'), 'Phone warning stayed open', 10);
    await tap(await playButton());
  }
  await until(() => read(`!!window.one?.game?.hero?.grounded && !one.veiled && !one.playing?.black &&
    one.playing?.hands === 'all' && one.visit.file.mine.live.get('beat')?.at.${mission} === '${beat}' &&
    !!one.game.scene.getObjectByName('the 6:10 on its way') && one.game.hero.pos.y > 281`), 'Did not reach the moving roof', 80);
  report.toControlMs = ms() - selected;
  await read(`(${followCoach})('${mission}')`);
  // Keep the contact trace from the first frame. The loading cover may
  // still be fading out for 900 ms. Wait it out before the first photo.
  await until(() => read(`!document.getElementById('first') && !document.body.classList.contains('loading')`),
    'The street did not uncover', 10);
  report.toViewMs = ms() - selected;
  report.env = await read(`({
    webgpu: !!one.screen.renderer.backend.isWebGPUBackend, phone: one.game.told?.phone,
    viewport: [innerWidth, innerHeight, devicePixelRatio], coarse: matchMedia('(pointer: coarse)').matches,
    locale: navigator.language, hour: one.visit.hour, place: one.game.id,
    rainVisible: one.game.scene.getObjectByName('Rain')?.visible, step: one.visit.quests.step('${mission}')?.id,
    bundle: document.querySelector('script[type=module][src]')?.src
  })`);
  if (!report.env.webgpu || report.env.phone !== touch || report.env.coarse !== touch) errors.push('Wrong renderer or tier');
  await shot('board');
  // Pan with the in-game look controls. The desktop sweep also looks back.
  if (touch) {
    const drag = async dx => {
      const x = .68 * width, y = .38 * height;
      report.actions.push({ ms: ms(), label: 'drag', x, y, dx });
      await finger('touchStart', x, y);
      for (let i = 1; i <= 3; i++) { await finger('touchMove', x + i * dx / 3, y + i * 9); await sleep(38); }
      await finger('touchEnd');
    };
    await drag(102);
    await sleep(150);
    await shot('side');
    await drag(-102);
  } else {
    const move = (x, y) => {
      report.actions.push({ ms: ms(), label: 'look', x, y });
      return send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    };
    await move(720, 450);
    await tap({ x: 720, y: 450, label: 'focus' });
    await until(() => read('!!document.pointerLockElement'), 'No look control', 3);
    await move(1370, 528);
    await sleep(260);
    await shot('side');
    await move(70, 528);
    await sleep(240);
    await shot('reverse');
    await move(720, 450);
  }
  await shot('approach');
  for (let n = 0; n < 36; n++) {
    const f = await read('coachRide.frames.at(-1)');
    if (f.player.dead || f.beat !== beat || f.ms > 13000) break;
    if (f.foes.some(e => e.distance < 3.6)) await strike();
    if (n === 8 || n === 19) await shot('pursuit-' + n);
    if (f.ms > 6000 && f.foes.some(e => e.hp < e.max)) break;
    await sleep(225);
  }
  await shot('fight');
  const ride = await read('coachRide');
  save('ride.json', JSON.stringify(ride));
  const checked = checkRide(ride, mission, touch);
  report.measure = checked.measure;
  // The game's renderer reports the last frame. Keep absolute samples, too.
  report.resources = {};
  for (const key of ['bytes', 'draws', 'triangles']) {
    const values = ride.frames.map(f => f[key]).sort((a, b) => a - b);
    report.resources[key] = { median: values[Math.floor(values.length / 2)], max: values.at(-1) };
  }
  errors.push(...checked.errors);
  if (!report.actions.some(a => touch ? a.label.startsWith('Cut') : a.label === 'LMB')) errors.push('No strike input');
  network.unmatched = [...memory];
  for (const item of network.chunks) item.bytes = loaded.get(item.url) ?? 0;
  network.bytes = Object.fromEntries([...network.documents, ...network.city].map(url => [url, loaded.get(url) ?? 0]));
  if (!network.city.length || !network.city.every(url => loaded.has(url)) ||
      network.documents.length !== 1 || network.documents[0] !== address || !loaded.has(address))
    errors.push('No network transfer for page and city');
  if (warm) {
    network.warmed = warmedAssets(transferred, network.cached);
    if (!network.warmed.length) errors.push('No previously transferred asset used from cache');
  } else {
    if (workers.length) {
      const seen = new Map(readFileSync(receipts, 'utf8').split('\n').filter(Boolean).map(s => {
        const row = JSON.parse(s);
        return [row.key, row];
      }));
      for (const hit of workers) {
        const worker = workerTransfer(seen, hit, opening);
        if (worker) network.reused.push({ ...hit, firstBytes: worker.bytes, worker, opening });
        else network.cached.push(hit);
      }
    }
    for (const [url, bytes] of loaded) transferred.set(url, bytes);
    if (network.cached.length || memory.size) errors.push('Not a cold city load');
  }
}

async function ride(warm) {
  const active = trip(warm);
  const { report, ms, save } = active, { errors, warnings } = report;
  let page, timer;
  try {
    page = await connect(await browserUrlAsync(session));
    await Promise.race([play(active, page), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Timed out waiting for play')), 160000);
    })]);
  } catch (e) {
    errors.push(String(e));
    if (page && ms() < 160000) try { save('failure.jpg', await page.shot(width, height, 1, 87)); } catch { /* crashed */ }
  } finally {
    clearTimeout(timer);
    if (page) {
      try {
        report.gpu = await page.eval('coachGPU', 3000);
        errors.push(...checkSteel(report.gpu));
        report.shaders = await page.eval(`(() => {
          const s = window.one?.screen?.shaders;
          return s && { failed: s.failed, missing: s.missing, steel: s.names.filter(n => n.includes('the coaches')) };
        })()`, 3000);
        if (report.shaders?.failed?.length || report.shaders?.missing) errors.push('Renderer reported a rejected shader');
        if (warnings.some(w => /validation error|invalid shader|GPUPipelineError/i.test(w))) errors.push('Graphics validation warning');
        report.end = await page.eval('document.body.innerText', 3000);
      } catch (e) { errors.push(String(e)); }
      if (pair && !warm && !errors.length) {
        try { await page.open('about:blank'); } catch (e) { errors.push(String(e)); }
      }
      page.close();
    }
    report.ms = ms();
    save('report.json', JSON.stringify(report, null, 2) + '\n');
    console.log({ mission, layout, ms: report.ms, measure: report.measure, errors });
    if (errors.length) process.exitCode = 1;
  }
  return !errors.length;
}

try {
  const clean = await ride(false);
  if (pair && clean) await ride(true);
} finally {
  await closeSession(session);
}
