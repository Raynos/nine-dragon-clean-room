// Times every part of a frame apart, on the walked route through the old city, at full and at half speed (row B9a).
//
//   pnpm site
//   node tools/timing.mjs -- node tools/bench/parts.mjs dist-site/play [--slow 1,2] [--legs 4] [--out parts.json]
//
//   <a built folder, or an address. Only a folder is served so that Chrome gives the page its fine clock>
//   --legs 4          only the first four legs of the route (0: all fifteen, about six minutes a speed)
//   --plant physics=3 burns 3 ms inside physics once a frame, to prove that the tool blames the right part
//   --w --h --dpr     the window, 1440 x 900 at 1 unless told
//
// "Apart" means each part's own time: physics inside a game tick counts as physics and not as logic, and the shadow
// drawn in the middle of the main pass counts as shadow. So the parts add up to the frame. These are milliseconds of
// the processor. The graphics chip is not timed. Run it through tools/timing.mjs; a run on a busy machine says so.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { cpus, loadavg, tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { driveStack, openStackSave } from './stack.mjs';
import { over, overWhenStopped } from './chrome.mjs';

export const PARTS = {
  main: 'Main pass', shadow: 'Shadow pass', mirror: 'Mirror pass', post: 'Picture effects',
  logic: 'Game logic', physics: 'Physics', crowd: 'Crowd', cells: 'Streaming', views: 'Views, camera, sound', rest: 'The rest',
};

/** Each part's own time. `enter` and `leave` nest; what runs inside a part and has its own name is taken out of it. */
export function partClock(names, now) {
  const stack = [];
  let own = null, since = 0;
  const settle = () => { const t = now(); if (own && stack.length) own[stack.at(-1)] += t - since; since = t; };
  return {
    begin() { own = Object.fromEntries(names.map((name) => [name, 0])); stack.length = 0; since = now(); stack.push('rest'); },
    enter(name) { settle(); stack.push(name); },
    leave() { settle(); stack.pop(); },
    end() { settle(); const done = own; own = null; stack.length = 0; return done; },
  };
}

/** Runs in the page: wraps the game's own functions and three's renderer, once the city is there. */
function watch(names, plant, makeClock) {
  const seen = window.__parts = { frames: [], errors: [], backend: null };
  addEventListener('error', (e) => seen.errors.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => seen.errors.push(String(e.reason)));
  document.addEventListener('nine-dragon:play', () => { seen.started = performance.now(); });
  const clock = makeClock(names, () => performance.now());
  const burn = (ms) => { for (const until = performance.now() + ms; performance.now() < until;); };
  let draws = null, inFrame = false, drew = false, burnt = false;
  const planted = (part) => { if (plant?.part === part && !burnt) { burnt = true; burn(plant.ms); } };
  const time = (object, method, part) => {
    const run = object?.[method];
    if (!run) { (seen.missing ??= []).push(`${part}: ${method}`); return; }
    object[method] = function (...args) {
      if (!inFrame) return run.apply(this, args);
      clock.enter(part);
      try { planted(part); return run.apply(this, args); } finally { clock.leave(); }
    };
  };
  const passes = [];
  const hook = () => {
    const city = window.__city;
    if (!city?.view || !city.play) { requestAnimationFrame(hook); return; }
    const { renderer, view, play, town, place, stream, skyline, sound } = city;
    seen.backend = renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU';

    time(play, 'tick', 'logic');
    time(place.phys, 'step', 'physics');
    for (const query of ['move', 'stepUp', 'cast', 'sweepBall', 'holds']) time(place.phys, query, 'physics');
    time(town, 'tick', 'crowd'); time(town, 'draw', 'crowd');
    time(stream, 'tick', 'cells');
    for (const method of ['frame', 'draw', 'lens', 'eye', 'after']) time(play, method, 'views');
    time(skyline, 'update', 'views'); time(sound, 'draw', 'views'); time(city.cam, 'update', 'views');

    // three names the scene after the pass while it draws one: ShadowNode.renderShadow and ReflectorNode.updateBefore
    const render = renderer.render;
    renderer.render = function (scene, camera) {
      if (!inFrame) return render.call(this, scene, camera);
      const part = scene.isQuadMesh ? 'post' : camera.isShadowCamera || /^Shadow Map/.test(scene.name) ? 'shadow'
        : /\[ Reflector \]$/.test(scene.name) ? 'mirror' : 'main';
      clock.enter(part); passes.push(part);
      try { planted(part); return render.call(this, scene, camera); } finally { passes.pop(); clock.leave(); }
    };
    const { backend } = renderer, submit = backend.draw;
    backend.draw = function (item, ...args) {
      // three's own counter: it skips an object with nothing to draw
      const { render: r } = renderer.info, calls = r.drawCalls, triangles = r.triangles;
      const result = submit.call(this, item, ...args), count = draws?.[passes.at(-1)];
      if (count) { count[0] += r.drawCalls - calls; count[1] += r.triangles - triangles; }
      return result;
    };
    const show = view.draw;
    view.draw = function (...args) { drew = true; clock.enter('views'); try { return show.apply(this, args); } finally { clock.leave(); } };

    const loop = renderer.getAnimationLoop();
    let last = 0;
    renderer.setAnimationLoop((now, ...more) => {
      draws = Object.fromEntries(['main', 'shadow', 'mirror', 'post'].map((part) => [part, [0, 0]]));
      drew = burnt = false; inFrame = true;
      const at = performance.now();
      clock.begin();
      try { loop(now, ...more); } finally {
        inFrame = false;
        const own = clock.end();
        if (drew && seen.started) seen.frames.push({ at, gap: last ? at - last : 0, own, draws, told: renderer.info.render.drawCalls });
        if (drew) last = at;
      }
    });
  };
  requestAnimationFrame(hook);
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(p * (list.length - 1))] ?? 0;
const total = (frame) => sum(Object.values(frame.own));

/** Middle frame, the busiest 5% of frames taken together, and the worst frame, part by part. */
export function summary(frames) {
  const byCost = [...frames].sort((a, b) => total(b) - total(a)), busy = byCost.slice(0, Math.max(1, Math.round(frames.length / 20)));
  const row = (pick) => ({ middle: at(frames.map(pick), .5), busy: sum(busy.map(pick)) / busy.length, worst: byCost.length ? pick(byCost[0]) : 0 });
  const parts = Object.fromEntries(Object.keys(PARTS).map((name) => [name, row((f) => f.own[name])]));
  const passes = Object.fromEntries(['main', 'shadow', 'mirror', 'post'].map((name) => [name, {
    draws: row((f) => f.draws[name][0]), triangles: row((f) => f.draws[name][1]) }]));
  const drawn = (f) => sum(Object.values(f.draws).map(([n]) => n));
  const countsDiffer = frames.filter((f) => f.told !== undefined && f.told !== drawn(f)).length;
  return { frames: frames.length, countsDiffer, all: row(total), parts, passes, draws: row(drawn),
    // what B9b to B9d must bring to 12 ms at half speed: every pass, and all that moves the game on
    drawingAndLogic: row((f) => total(f) - f.own.rest),
    gap: { middle: at(frames.map((f) => f.gap), .5), p99: at(frames.map((f) => f.gap), .99) } };
}

export function table(read) {
  const cell = (v, n = 1) => v.toFixed(n).padStart(8);
  const line = (name, r) => `  ${name.padEnd(24)}${cell(r.middle)}${cell(r.busy)}${cell(r.worst)}`;
  return [`  ${'milliseconds'.padEnd(24)}  middle    busy   worst`, ...Object.entries(PARTS).map(([key, name]) => line(name, read.parts[key])),
    line('Whole frame', read.all), line('Drawing and logic', read.drawingAndLogic), '',
    `  ${'draws'.padEnd(24)}  middle    busy   worst   thousand triangles, busy`,
    ...Object.entries(read.passes).map(([key, p]) => `  ${PARTS[key].padEnd(24)}${cell(p.draws.middle, 0)}${cell(p.draws.busy, 0)}${cell(p.draws.worst, 0)}${cell(p.triangles.busy / 1000, 0)}`),
    `  ${'All passes'.padEnd(24)}${cell(read.draws.middle, 0)}${cell(read.draws.busy, 0)}${cell(read.draws.worst, 0)}`].join('\n');
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
/** Serves a built folder, cut off from other sites: such a page has a clock of 0.005 ms, any other 0.1 ms. */
function serve(folder) {
  const server = createServer((ask, answer) => {
    let path = join(folder, decodeURIComponent(new URL(ask.url, 'http://x').pathname));
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
    if (!path.startsWith(folder + sep) || !existsSync(path)) { answer.writeHead(404).end(); return; }
    answer.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' });
    answer.end(readFileSync(path));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

async function measure(url, { slow, legs, plant, w, h, dpr }) {
  const port = 47900 + (process.pid % 90), dir = mkdtempSync(join(tmpdir(), 'nd-parts-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--enable-unsafe-webgpu',
    '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' }), calm = overWhenStopped(chrome, dir);
  let ws;
  try {
    let page;
    for (let i = 0; i < 80 && !page; i++) { await wait(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
    if (!page) throw new Error('Chrome did not start');
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    let id = 0;
    const open = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data), p = open.get(d.id); open.delete(d.id); if (p) d.error ? p.no(new Error(d.error.message)) : p.ok(d.result); };
    const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result?.value;
    };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: false });
    await send('Page.addScriptToEvaluateOnNewDocument', { source:
      `(${watch.toString()})(${JSON.stringify(Object.keys(PARTS))}, ${JSON.stringify(plant)}, ${partClock.toString()});(${openStackSave.toString()})('dragon-gate-square:way-in')` });
    const address = new URL(url);
    for (const [k, v] of [['stack', '1'], ['go', '1'], ['tier', 'desktop']]) address.searchParams.set(k, v);
    await send('Page.navigate', { url: address.href });
    let started = false;
    for (const until = Date.now() + 240_000; !started && Date.now() < until;) { await wait(500); started = await run('!!window.__parts?.started'); }
    if (!started) throw new Error('the game did not start within four minutes');
    const fine = await run('crossOriginIsolated');
    // loading is not slowed, so that both speeds walk the same warm city
    await send('Emulation.setCPUThrottlingRate', { rate: slow });
    await wait(3000);
    await run(`window.__parts.frames.length = 0; (${driveStack.toString()})(window.__city, window.__parts, 1, false, ${legs}, '')`);
    let route;
    for (const until = Date.now() + 1200_000; Date.now() < until;) {
      await wait(1500);
      route = await run('(({ done, error, leg, metres }) => ({ done, error, leg, metres }))(window.__parts.route)');
      if (route.done || route.error) break;
    }
    const seen = await run('({ frames: window.__parts.frames, backend: window.__parts.backend, errors: window.__parts.errors, missing: window.__parts.missing ?? [] })');
    return { ...seen, route, fine };
  } finally { ws?.close(); await over(chrome, dir); calm(); }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
  const what = process.argv[2] ?? '', folder = existsSync(join(what, 'index.html')) ? resolve(what) : null;
  if (!folder && !/^https?:/.test(what)) throw new Error('usage: node tools/bench/parts.mjs <built folder or url> [--slow 1,2] [--legs 0] [--plant physics=3] [--out file.json]');
  const served = folder && await serve(folder), url = served ? served.url : what;
  const [part, ms] = arg('plant', '').split('='), plant = part ? { part, ms: Number(ms) } : null;
  if (plant && (!(part in PARTS) || !(plant.ms > 0))) throw new Error(`--plant takes one of ${Object.keys(PARTS).join(', ')} and a time, as physics=3`);
  const out = arg('out', ''), report = { game: folder ? 'a built folder' : url, date: new Date().toISOString(), machine: cpus()[0].model, plant, speeds: {} };
  for (const slow of arg('slow', '1,2').split(',').map(Number)) {
    const before = loadavg()[0];
    const seen = await measure(url, { slow, plant, legs: Number(arg('legs', 0)), w: Number(arg('w', 1440)), h: Number(arg('h', 900)), dpr: Number(arg('dpr', 1)) });
    const load = Math.max(before, loadavg()[0]), shared = before > 4;
    const read = summary(seen.frames);
    report.speeds[slow] = { ...read, load, shared, backend: seen.backend, route: seen.route, fineClock: seen.fine, errors: seen.errors, missing: seen.missing };
    console.log(`\nSlowed ${slow} times · ${seen.backend} · ${read.frames} frames · ${seen.route.metres.toFixed(0)} m${seen.route.done ? '' : ' · ROUTE NOT FINISHED'}${plant ? ` · planted ${plant.ms} ms in ${part}` : ''}`);
    console.log(shared ? `  TAKEN WHILE OTHERS WORKED (load ${before.toFixed(0)}). Do it again in a quiet hour.` : `  Quiet machine (load ${before.toFixed(1)}).`);
    if (!seen.fine) console.log('  Coarse clock, 0.1 ms: small parts are rough. Give the tool the built folder instead.');
    console.log(table(read));
    if (read.countsDiffer) console.log(`  draws outside these passes in ${read.countsDiffer} frames, so a pass is missing from this table`);
    for (const wrong of [...seen.missing.map((m) => `not found, so not timed: ${m}`), ...new Set(seen.errors), ...(seen.route.error ? [JSON.stringify(seen.route.error)] : [])]) console.error(`  ${wrong}`);
    if (!seen.route.done || seen.missing.length || seen.errors.length || !read.frames) process.exitCode = 1;
  }
  served?.close();
  if (out) writeFileSync(out, JSON.stringify(report, null, 1));
}
