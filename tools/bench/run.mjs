// How the game really runs: plays it with the bot in Chrome at phone size on a slowed processor, and says where every
// slow frame went. A Mac's graphics chip is far faster than a phone's, so this finds hitches in our code, loading and
// shader building; it says nothing about the phone's own drawing speed.
//   node tools/bench/run.mjs <url> [--slow 4] [--secs 60] [--w 402] [--h 874] [--net] [--out file.json] [--shot dir] [--grey]
//   Add --stack to walk the playable Stack, with --desktop, --gl, --laps 2, or --profile as needed.
// For readable names, give it a build made with `vite build --minify false`.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { grey, greyLine } from '../capture/grey.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { driveStack, openStackSave } from './stack.mjs';
import { over, overWhenStopped } from './chrome.mjs';

const has = (k) => process.argv.includes(`--${k}`);
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : Number(process.argv[i + 1]) || process.argv[i + 1]; };
const route = has('stack'), phone = !has('desktop'), profiling = !route || has('profile');
const address = new URL(process.argv[2]);
if (route) {
  address.searchParams.delete('bot');
  address.searchParams.set('stack', '1');
  address.searchParams.set('go', '1');
  address.searchParams.set('tier', phone ? 'phone' : 'desktop');
  if (phone) address.searchParams.set('touch', '1');
}
if (has('gl')) address.searchParams.set('gl', '1');
const url = address.href, laps = arg('laps', 1), legs = arg('legs', 0), slow = arg('slow', route ? 1 : 4);
const focus = arg('focus', '');
if (focus && (!route || focus !== 'gauge' || laps !== 1)) throw new Error('Use --stack --focus gauge with a single traversal');
if (route && (!Number.isInteger(laps) || laps < 1 || !Number.isInteger(legs) || legs < 0)) throw new Error('Invalid route length');
const secs = arg('secs', route ? Math.max(900, laps * 650) : 60);
const w = arg('w', phone ? 402 : 1440), h = arg('h', phone ? 874 : 900), dpr = arg('dpr', phone ? 2 : 1);
const out = arg('out', ''), shot = arg('shot', ''), port = 47400 + (process.pid % 500);
const dir = mkdtempSync(join(tmpdir(), 'nd-bench-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--enable-unsafe-webgpu',
  '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
overWhenStopped(chrome, dir);

let ws, id = 0;
const open = new Map(), consoleErrors = [];
const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result?.value;
};

// put in before the page's own code: every gap between frames, and what the graphics driver was asked to build
const spy = `(() => {
  const B = window.__bench = { gaps: [], frames: [], passes: [], pipes: [], mods: [], uploads: {}, bufferBytes: {}, cost: {}, slowCosts: [], long: [], errors: [], t0: performance.now() };
  document.addEventListener('nine-dragon:ready', () => B.ready = performance.now());
  document.addEventListener('nine-dragon:play', () => B.started = performance.now());
  let renderObject, renderMaterial, renderCamera, renderPass;
  const shaderObject = () => {
    if (!renderObject || !renderMaterial || !renderCamera || !B.started) return null;
    const names = [];
    for (let o = renderObject; o; o = o.parent) names.push(o.name || o.type);
    return { object: names, material: renderMaterial.name || renderMaterial.type, id: renderMaterial.id,
      layers: renderCamera.layers.mask, pass: renderPass, eye: { ...window.__city.cam.eye } };
  };
  let p = 0, hooked = false, drawn = 0;
  const f = (t) => {
    if (p) B.gaps.push([p, t - p]); p = t;
    const city = window.__city;
    if (!hooked && city?.view) {
      const { view, renderer } = city, draw = view.draw;
      let surveyed = 0, sample = null;
      hooked = true;
      B.backend = renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU';
      if (${has('passes')}) {
        const drawObject = renderer._renderObjectDirect;
        renderer._renderObjectDirect = function (object, material, scene, camera, lights, group, clipping, pass) {
          const oldObject = renderObject, oldMaterial = renderMaterial, oldCamera = renderCamera, oldPass = renderPass;
          renderObject = object; renderMaterial = material; renderCamera = camera; renderPass = pass;
          try { return drawObject.apply(this, arguments); }
          finally { renderObject = oldObject; renderMaterial = oldMaterial; renderCamera = oldCamera; renderPass = oldPass; }
        };
        const batch = window.__placed?.batch;
        if (batch) {
          const write = batch.write;
          const uploads = B.instanceBuffers = { writes: 0, bytes: 0 };
          batch.write = function (mesh, list) {
            const attrs = [mesh.instanceMatrix, ...['aSeed', 'aTint', 'aData'].map((key) => mesh.geometry.getAttribute(key))];
            const before = attrs.map((attr) => attr.version);
            write.call(this, mesh, list);
            if (B.started) for (const [i, attr] of attrs.entries()) if (attr.version !== before[i]) {
              uploads.writes++;
              for (const range of attr.updateRanges) uploads.bytes += range.count * attr.array.BYTES_PER_ELEMENT;
            }
          };
        }
        const backend = renderer.backend, submit = backend.draw;
        backend.draw = function (item, ...args) {
          const result = submit.call(this, item, ...args);
          if (sample && item.drawParams) {
            let owner = item.object;
            while (owner && !owner.name) owner = owner.parent;
            const key = item.camera.layers.mask + ' ' + (owner?.name || item.object.type);
            const group = sample.groups[key] ??= { draws: 0, vertices: 0 };
            group.draws++;
            group.vertices += item.drawParams.vertexCount * item.drawParams.instanceCount;
          }
          return result;
        };
      }
      if (${route}) {
        const timing = (obj, method, name) => {
          if (!obj?.[method]) return;
          const run = obj[method], total = B.cost[name] = { calls: 0, ms: 0 };
          obj[method] = function (...args) {
            const at = performance.now(), result = run.apply(this, args);
            const duration = performance.now() - at;
            total.calls++; total.ms += duration;
            if (B.started && duration > 24) B.slowCosts.push([at, duration, name, B.route?.leg]);
            return result;
          };
        };
        timing(city.play, 'tick', 'game tick');
        timing(city.play, 'frame', 'camera and animation');
        timing(city.play, 'draw', 'game view');
        timing(city.play?.game, 'target', 'quest guidance');
        timing(city.play?.game.nav, 'path', 'navigation search');
        timing(city.town, 'draw', 'town view');
        timing(city.town, 'tick', 'town tick');
        timing(city.skyline, 'update', 'skyline');
        timing(city.stream, 'tick', 'cell stream');
        timing(city.place, 'addCell', 'cell collider install');
        timing(city.place.phys, 'step', 'physics');
        // Begin after the title. These work counters are deliberately separate from the renderer's reported draws.
        document.addEventListener('nine-dragon:play', () => {
          for (const o of Object.values(B.cost)) { o.calls = 0; o.ms = 0; }
        });
      }
      view.draw = function (...args) {
        const at = performance.now();
        if (${has('passes')} && B.started && at - surveyed >= 4000) {
          surveyed = at;
          sample = { at, eye: { ...city.cam.eye }, leg: B.route?.leg, groups: {} };
          B.passes.push(sample);
        }
        const result = draw.apply(this, args);
        sample = null;
        const { drawCalls, triangles } = renderer.info.render;
        if (drawn) B.frames.push([at, at - drawn, performance.now() - at, drawCalls, triangles, city.pixels.scale]);
        drawn = at;
        return result;
      };
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) B.long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  addEventListener('error', (e) => B.errors.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => B.errors.push(String(e.reason)));
  const D = self.GPUDevice && GPUDevice.prototype;
  if (D) for (const [k, to] of [['createRenderPipeline', 'pipes'], ['createRenderPipelineAsync', 'pipes'], ['createComputePipeline', 'pipes'], ['createShaderModule', 'mods']]) {
    const was = D[k]; D[k] = function (d) { const t = performance.now(), r = was.call(this, d); B[to].push([t, k.includes('Async') ? 'async' : 'sync', performance.now() - t, d?.label || '', shaderObject()]); return r; };
  }
  const GL = self.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (GL) {
    const link = GL.linkProgram;
    GL.linkProgram = function (program) {
      const t = performance.now(), r = link.call(this, program);
      B.pipes.push([t, 'GL link', performance.now() - t, '', shaderObject()]);
      return r;
    };
  }
  if (${route}) for (const [api, names] of [
    [self.GPUQueue?.prototype, ['writeBuffer', 'writeTexture', 'copyExternalImageToTexture']],
    [GL, ['bufferData', 'bufferSubData', 'texImage2D', 'texImage3D', 'texSubImage2D', 'texSubImage3D']],
  ]) for (const name of names) {
    const upload = api?.[name];
    if (!upload) continue;
    B.uploads[name] = 0;
    api[name] = function (...args) {
      B.uploads[name]++;
      if (${has('passes')} && name === 'writeBuffer') {
        const [buffer, , data, offset = 0, count] = args, width = data.BYTES_PER_ELEMENT || 1;
        const key = buffer.label || 'unlabelled';
        B.bufferBytes[key] = (B.bufferBytes[key] || 0) + (count === undefined ? data.byteLength - offset * width : count * width);
      }
      return upload.apply(this, args);
    };
  }
})()`;

try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const p = open.get(d.id);
      open.delete(d.id);
      d.error ? p.no(new Error(d.error.message)) : p.ok(d.result);
    } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error' && consoleErrors.length < 20) {
      consoleErrors.push(d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1200));
    }
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Profiler.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: phone });
  await send('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 });
  await send('Emulation.setCPUThrottlingRate', { rate: slow });
  if (process.argv.includes('--net')) { await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 2.5e6, uploadThroughput: 1e6 }); }
  const fixture = focus === 'gauge' ? 'dragon-vein:joint' : 'dragon-gate-square:way-in';
  await send('Page.addScriptToEvaluateOnNewDocument', { source: spy + (route ? `;(${openStackSave.toString()})(${JSON.stringify(fixture)})` : '') });
  if (profiling) { await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Profiler.start'); }
  await send('Page.navigate', { url });
  const snap = async (n) => { if (!shot) return; mkdirSync(shot, { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(join(shot, `${n}.jpg`), Buffer.from(r.data, 'base64')); };
  // playing: the title is gone (ui/cover.ts). Give it ?bot=1 or ?go=1, or it waits there for a thumb
  const t0 = Date.now();
  let started = 0;
  for (const at of [500, 2000, 4000]) { await wait(Math.max(0, at - (Date.now() - t0))); await snap(`load-${at}`); }
  while (!started && Date.now() - t0 < 90_000) { started = await run('window.__city?.play && document.body.classList.contains("playing") ? performance.now() : 0') || 0; if (!started) await wait(200); }
  if (!started) throw new Error('the game did not start within 90 s');
  started = await run('window.__bench.started') || started;
  if (route) await run(`(${driveStack.toString()})(window.__city, window.__bench, ${laps}, ${phone}, ${legs}, ${JSON.stringify(focus)})`);
  const every = Math.max(1, Math.round(secs / 12));
  // brightness (tools/capture/grey.mjs): three frames once the timed play is over, so the measure costs the timing nothing;
  // with --grey also one at each step of the play (a screenshot holds a frame: do not read frame times off such a run)
  const greys = [], look = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); greys.push([n, grey(Buffer.from(r.data, 'base64'))]); };
  const memory = [];
  if (route) {
    let prior = -1;
    for (const stop = Date.now() + secs * 1000; Date.now() < stop;) {
      const status = await run(`(() => {
        const { route, backend } = window.__bench, { hero, renderer, stream } = window.__city;
        return { leg: route.leg, name: route.stages.at(-1).name, done: route.done, error: route.error, time: performance.now(),
          at: { ...hero.pos }, cells: stream.loaded, held: stream.heldFor, memory: { ...renderer.info.memory },
          uploads: { ...window.__bench.uploads }, instanceBuffers: window.__bench.instanceBuffers,
          lamps: window.__city.play?.s?.lights?.look?.lamps?.lamps?.length ?? null, backend };
      })()`);
      if (prior !== status.leg || status.error || status.done) {
        console.log(`${status.backend} · ${status.name} · ${(status.time / 1000).toFixed(1)} s · ${JSON.stringify(status.at)}`);
        memory.push({ ...status, heap: await send('Runtime.getHeapUsage') });
        prior = status.leg;
      }
      if (status.error || status.done) break;
      await wait(1100);
    }
  } else for (let s = 0; s < secs; s += every) { await wait(every * 1000); await snap(`play-${String(s + every).padStart(3, '0')}`); if (has('grey')) await look(`${s + every} s`); }
  const b = await run('({ ...window.__bench, tier: document.body.className, size: innerWidth + "x" + innerHeight, work: window.__dress?.work, stats: window.__dress?.stats, where: window.__city && { ...window.__city.hero.pos } })');
  const { profile } = profiling ? await send('Profiler.stop') : { profile: { nodes: [], samples: [], startTime: 0, endTime: 0 } };
  for (let i = 0; i < 3; i++) { await look(`end ${i + 1}`); await wait(700); }

  // where the time went inside the slow frames only
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const play = b.gaps.filter(([t]) => t > started), bad = play.filter(([, g]) => g > 50);
  const label = (n) => { const c = n.callFrame; return `${c.functionName || '(anonymous)'} ${c.url.split('/').pop().replace(/-[\w-]{8}\.js/, '')}:${c.lineNumber + 1}`; };
  let t = profile.startTime;
  const self = new Map(), total = new Map();
  // the five longest holds one by one, and the wait before play, each with its own list
  const apart = [...bad].sort((x, y) => y[1] - x[1]).slice(0, 5).sort((x, y) => x[0] - y[0]).map(([s, g]) => ({ name: `held ${g.toFixed(0)} ms at ${((s - started) / 1000).toFixed(1)} s`, from: s, to: s + g, m: new Map() }));
  apart.unshift({ name: 'before play', from: 0, to: started, m: new Map() });
  // the profiler's clock and the page's run at the same rate: line them up at the end of the run
  const endPage = b.gaps.at(-1)[0] + b.gaps.at(-1)[1], off = profile.endTime / 1000 - endPage;
  let k = 0, all = 0, busy = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    t += profile.timeDeltas[i];
    const ms = t / 1000 - off, d = profile.timeDeltas[i] / 1000;
    for (const a of apart) if (ms >= a.from && ms < a.to) {
      const seen = new Set();
      for (let q = profile.samples[i]; q !== undefined; q = up.get(q)) { const l = label(nodes.get(q)); if (!seen.has(l)) { seen.add(l); a.m.set(l, (a.m.get(l) ?? 0) + d); } }
    }
    if (ms > started && nodes.get(profile.samples[i]).callFrame.functionName !== '(idle)') busy += d;
    while (k < bad.length && bad[k][0] + bad[k][1] < ms) k++;
    if (k >= bad.length || ms < bad[k][0]) continue;
    all += d;
    let n = nodes.get(profile.samples[i]);
    self.set(label(n), (self.get(label(n)) ?? 0) + d);
    const seen = new Set();
    for (let q = n.id; q !== undefined; q = up.get(q)) { const l = label(nodes.get(q)); if (!seen.has(l)) { seen.add(l); total.set(l, (total.get(l) ?? 0) + d); } }
  }
  const top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([l, v]) => `${v.toFixed(0).padStart(7)} ms  ${l}`).join('\n');
  const sorted = play.map(([, g]) => g).sort((x, y) => x - y), pct = (p) => sorted[Math.floor(sorted.length * p)]?.toFixed(0);
  const late = (a) => a.filter(([s]) => s > started);
  console.log(`${url}\n${b.size}, processor slowed ${slow} times`);
  console.log(`brightness: ${greys.filter(([, g]) => g.ok).length} of ${greys.length} frames in the paintings' band\n${greys.map(([n, g]) => `  ${n.padEnd(6)} ${greyLine(g)}`).join('\n')}`);
  const span = (play.at(-1)?.[0] - started) / 1000;
  console.log(`playing after ${((b.started ?? started) / 1000).toFixed(1)} s. Then ${play.length} animation callbacks in ${span.toFixed(1)} s: middle ${pct(0.5)} ms, 95% under ${pct(0.95)}, 99% under ${pct(0.99)}, worst ${sorted.at(-1)?.toFixed(0)}`);
  console.log(`frames over 50 ms: ${bad.length}; over 100: ${bad.filter(([, g]) => g > 100).length}; time lost in them ${(bad.reduce((s, [, g]) => s + g, 0) / 1000).toFixed(1)} s`);
  if (profiling) console.log(`our own work on the processor: ${(busy / span / 10).toFixed(0)}% of the time`);
  console.log(`shader pipelines: ${b.pipes.length}, of them built during play ${late(b.pipes).length} (${late(b.pipes).filter((x) => x[1] === 'sync').length} holding the frame); modules during play ${late(b.mods).length}`);
  console.log(`the worst: ${[...bad].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([s, g]) => `${((s - started) / 1000).toFixed(1)}s ${g.toFixed(0)}ms`).join(', ')}`);
  const errors = [...new Set([...b.errors, ...consoleErrors])];
  console.log(`errors: ${errors.length ? errors.slice(0, 5).join(' | ') : 'none'}; dressing ${JSON.stringify(b.work)}; ${JSON.stringify(b.stats)}`);
  if (profiling) {
    console.log(`\ninside the slow frames (${all.toFixed(0)} ms sampled), by function and all it calls:\n${top(total, 45)}\n\nby function alone:\n${top(self, 22)}`);
    for (const a of apart) console.log(`\n${a.name}:\n${top(a.m, a.from ? 26 : 60)}`);
  }
  const frames = b.frames.filter(([t, gap]) => t - gap >= (b.route?.stages[0].at ?? started) && t < (b.route?.stages.at(-1).end ?? Infinity));
  if (route) {
    const percent = (n, p) => {
      const values = frames.map((f) => f[n]).sort((a, b) => a - b);
      return values[Math.floor(p * (values.length - 1))];
    };
    const lateFrames = frames.filter((f) => f[1] > 50).length;
    console.log(`${b.backend} · drew ${frames.length} frames · intervals p50/p95/p99 ${[.5, .95, .99].map((p) => percent(1, p)?.toFixed(1)).join('/')} ms · ${lateFrames} over 50 ms`);
    console.log(`draw CPU p95 ${percent(2, .95)?.toFixed(1)} ms · p95 ${percent(3, .95)} draw calls · p95 ${percent(4, .95)} triangles`);
    console.log(`route ${b.route.done ? 'complete' : 'incomplete'} · ${b.route.metres.toFixed(1)} m · ${b.route.trainSeconds.toFixed(1)} s aboard`);
    if (b.route.error) console.error(JSON.stringify(b.route.error));
    const expected = address.searchParams.get('gl') === '1' ? 'WebGL2' : 'WebGPU';
    if (b.backend !== expected) console.error(`Expected ${expected}, received ${b.backend}`);
    if (b.route.error || !b.route.done || b.backend !== expected || errors.length) process.exitCode = 1;
    const overPhoneBudget = phone && frames.some((f) => f[3] >= 250 || f[4] >= 1_000_000);
    if (has('accept') && (lateFrames || overPhoneBudget || !frames.length)) {
      console.error('The measured route exceeded its frame or phone geometry budget.');
      process.exitCode = 1;
    }
  }
  if (out) writeFileSync(out, JSON.stringify({ started, ready: b.ready, backend: b.backend, play, frames, pipes: b.pipes,
    mods: b.mods.length, long: b.long, errors, route: b.route, paths: b.paths, memory, cost: b.cost, slowCosts: b.slowCosts, uploads: b.uploads,
    passes: b.passes, bufferBytes: b.bufferBytes, instanceBuffers: b.instanceBuffers }));
} finally { ws?.close(); await over(chrome, dir); }
