// How the game really runs: plays it with the bot in Chrome at phone size on a slowed processor, and says where every
// slow frame went. A Mac's graphics chip is far faster than a phone's, so this finds hitches in our code, loading and
// shader building; it says nothing about the phone's own drawing speed.
//   node v2/tools/bench.mjs <url> [--slow 4] [--secs 60] [--w 402] [--h 874] [--net] [--out file.json] [--shot dir] [--grey]
// For readable names, give it a build made with `vite build --minify false`.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { grey, greyLine } from './grey.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2], arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : Number(process.argv[i + 1]) || process.argv[i + 1]; };
const slow = arg('slow', 4), secs = arg('secs', 60), w = arg('w', 402), h = arg('h', 874), out = arg('out', ''), shot = arg('shot', ''), port = 47400 + (process.pid % 500);
const dir = mkdtempSync(join(tmpdir(), 'nd-bench-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--enable-unsafe-webgpu',
  '--autoplay-policy=no-user-gesture-required', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });

let ws, id = 0;
const open = new Map(), events = [];
const send = (method, params = {}) => new Promise((ok, no) => { open.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;

// put in before the page's own code: every gap between frames, and what the graphics driver was asked to build
const spy = `(() => {
  const B = window.__bench = { gaps: [], pipes: [], mods: [], long: [], errors: [], t0: performance.now() };
  let p = 0; const f = (t) => { if (p) B.gaps.push([p, t - p]); p = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) B.long.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  addEventListener('error', (e) => B.errors.push(String(e.message)));
  addEventListener('unhandledrejection', (e) => B.errors.push(String(e.reason)));
  const D = self.GPUDevice && GPUDevice.prototype;
  if (D) for (const [k, to] of [['createRenderPipeline', 'pipes'], ['createRenderPipelineAsync', 'pipes'], ['createComputePipeline', 'pipes'], ['createShaderModule', 'mods']]) {
    const was = D[k]; D[k] = function (d) { const t = performance.now(), r = was.call(this, d); B[to].push([t, k.includes('Async') ? 'async' : 'sync', performance.now() - t, d?.label || '']); return r; };
  }
})()`;

try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const p = open.get(d.id); open.delete(d.id); d.error ? p.no(new Error(d.error.message)) : p.ok(d.result); } else events.push(d); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Profiler.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Emulation.setCPUThrottlingRate', { rate: slow });
  if (process.argv.includes('--net')) { await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 2.5e6, uploadThroughput: 1e6 }); }
  await send('Page.addScriptToEvaluateOnNewDocument', { source: spy });
  await send('Profiler.setSamplingInterval', { interval: 500 });
  await send('Profiler.start');
  await send('Page.navigate', { url });
  const snap = async (n) => { if (!shot) return; mkdirSync(shot, { recursive: true }); const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); writeFileSync(join(shot, `${n}.jpg`), Buffer.from(r.data, 'base64')); };
  // playing: the title is gone (ui/cover.ts). Give it ?bot=1 or ?go=1, or it waits there for a thumb
  const t0 = Date.now();
  let started = 0;
  for (const at of [500, 2000, 4000]) { await wait(Math.max(0, at - (Date.now() - t0))); await snap(`load-${at}`); }
  while (!started && Date.now() - t0 < 90_000) { started = await run('window.__city?.play && document.body.classList.contains("playing") ? performance.now() : 0') || 0; if (!started) await wait(200); }
  if (!started) throw new Error('the game did not start within 90 s');
  const every = Math.max(1, Math.round(secs / 12));
  // brightness (tools/grey.mjs): three frames once the timed play is over, so the measure costs the timing nothing;
  // with --grey also one at each step of the play (a screenshot holds a frame: do not read frame times off such a run)
  const greys = [], look = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); greys.push([n, grey(Buffer.from(r.data, 'base64'))]); };
  for (let s = 0; s < secs; s += every) { await wait(every * 1000); await snap(`play-${String(s + every).padStart(3, '0')}`); if (process.argv.includes('--grey')) await look(`${s + every} s`); }
  const b = await run('({ ...window.__bench, tier: document.body.className, size: innerWidth + "x" + innerHeight, work: window.__dress?.work, stats: window.__dress?.stats, where: window.__city && { ...window.__city.hero.pos } })');
  const { profile } = await send('Profiler.stop');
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
  console.log(`playing after ${(started / 1000).toFixed(1)} s. Then ${play.length} frames in ${secs} s: middle ${pct(0.5)} ms, 95% under ${pct(0.95)}, 99% under ${pct(0.99)}, worst ${sorted.at(-1)?.toFixed(0)}`);
  console.log(`frames over 50 ms: ${bad.length}; over 100: ${bad.filter(([, g]) => g > 100).length}; time lost in them ${(bad.reduce((s, [, g]) => s + g, 0) / 1000).toFixed(1)} s`);
  console.log(`our own work on the processor: ${(busy / secs / 10).toFixed(0)}% of the time`);
  console.log(`shader pipelines: ${b.pipes.length}, of them built during play ${late(b.pipes).length} (${late(b.pipes).filter((x) => x[1] === 'sync').length} holding the frame); modules during play ${late(b.mods).length}`);
  console.log(`the worst: ${[...bad].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([s, g]) => `${((s - started) / 1000).toFixed(1)}s ${g.toFixed(0)}ms`).join(', ')}`);
  console.log(`errors: ${b.errors.length ? [...new Set(b.errors)].slice(0, 5).join(' | ') : 'none'}; dressing ${JSON.stringify(b.work)}; ${JSON.stringify(b.stats)}`);
  console.log(`\ninside the slow frames (${all.toFixed(0)} ms sampled), by function and all it calls:\n${top(total, 45)}\n\nby function alone:\n${top(self, 22)}`);
  for (const a of apart) console.log(`\n${a.name}:\n${top(a.m, a.from ? 26 : 60)}`);
  if (out) writeFileSync(out, JSON.stringify({ started, play, pipes: b.pipes, mods: b.mods.length, long: b.long }));
} finally { ws?.close(); chrome.kill(); await wait(400); rmSync(dir, { recursive: true, force: true }); }
