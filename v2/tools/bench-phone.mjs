// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-phone.mjs URL output.json [--gpu|--webkit] [--landscape|--viewport=360x780] [--throttle] [--cold-only] [--graphics] [--profile]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [, , base, output, ...flags] = process.argv;
if (!base || !output) throw new Error('Expected a production URL and output file');
const { chromium, webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const safari = flags.includes('--webkit'), gpu = flags.includes('--gpu');
const throttle = flags.includes('--throttle'), landscape = flags.includes('--landscape');
const profile = flags.includes('--profile');
if (safari && (throttle || profile)) throw new Error('CPU and network throttling and CPU profiles require CDP');
const custom = flags.find(flag => flag.startsWith('--viewport='));
const dimensions = custom?.match(/^--viewport=([1-9]\d*)x([1-9]\d*)$/);
if (custom && !dimensions) throw new Error('Expected --viewport=WIDTHxHEIGHT in CSS pixels');
const viewport = dimensions ? { width: Number(dimensions[1]), height: Number(dimensions[2]) }
  : landscape ? { width: 874, height: 402 } : { width: 402, height: 874 };
const browser = safari ? await webkit.launch() : await chromium.launch({
  channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
});
const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
const cdp = safari ? null : await page.context().newCDPSession(page);
const system = safari ? null : await browser.newBrowserCDPSession();
const url = new URL(base);
url.searchParams.set('tier', 'phone');
if (!gpu) url.searchParams.set('gl', '1');
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Page crashed'));
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
const network = { latency: 80, downloadThroughput: 1_250_000, uploadThroughput: 375_000 };
const result = { url: url.href, engine: safari ? 'Playwright WebKit' : 'Chrome', version: browser.version(), viewport,
  dpr: 3, throttle: throttle ? { ...network, cpu: 4 } : null, runs: [], errors };
const snapshot = async () => {
  const heap = cdp.send('Runtime.getHeapUsage').then(usage => ({ ...usage, at: Date.now() }));
  const { processInfo } = await system.send('SystemInfo.getProcessInfo');
  const rss = {};
  const list = execFileSync('ps', ['-o', 'pid=,rss=', '-p', processInfo.map(({ id }) => id).join(',')], { encoding: 'utf8' });
  for (const row of list.trim().split('\n')) {
    const [id, kb] = row.trim().split(/\s+/).map(Number);
    const type = processInfo.find(p => p.id === id)?.type;
    rss[type] = (rss[type] ?? 0) + kb * 1024;
  }
  return { wallMs: Date.now(), rss, heap: await heap };
};

try {
  if (throttle) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.emulateNetworkConditions', { ...network, offline: false });
  }
  await page.addInitScript((graphics) => {
    const bench = window.phoneBench = { phases: {}, cover: [], voice: [], heard: [], shots: [], frames: [], tasks: [] };
    const at = (phase, t = performance.now()) => { bench.phases[phase] ??= t; };
    if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      new PerformanceObserver(list => bench.tasks.push(...list.getEntries().map(e => [e.startTime, e.duration])))
        .observe({ type: 'longtask', buffered: true });
    }
    // Automation mutes the game by default. The real start button still grants the audio gesture.
    document.addEventListener('nine-dragon:ready', () => { at('ready'); window.__city.sound.audio.setMuted(false); });
    document.addEventListener('nine-dragon:play', () => at('play'));
    document.addEventListener('webglcontextlost', () => at('contextLost'), true);
    if (graphics && window.GPUDevice && window.GPUTexture) {
      const create = GPUDevice.prototype.createTexture, destroy = GPUTexture.prototype.destroy;
      const ids = new WeakMap(), readings = bench.textures = [];
      GPUDevice.prototype.createTexture = function (descriptor) {
        const texture = create.call(this, descriptor);
        const { width, height, depthOrArrayLayers: depth, mipLevelCount: mips, format, label, sampleCount: samples, dimension } = texture;
        ids.set(texture, readings.length);
        readings.push({ t: performance.now(), width, height, depth, mips, format, label, samples, dimension });
        return texture;
      };
      GPUTexture.prototype.destroy = function () {
        const id = ids.get(this);
        if (id !== undefined) readings[id].destroyed ??= performance.now();
        return destroy.call(this);
      };
    }
    let last = 0, work = '', shot = '';
    const frame = () => {
      const t = performance.now();
      const detail = document.querySelector('#title .work')?.textContent;
      if (detail && detail !== work) bench.cover.push([t, work = detail]);
      const city = window.__city, game = city?.play?.game;
      if (city) at('world');
      if (city && !bench.hooked) {
        const draw = city.view.draw.bind(city.view);
        city.view.draw = (...args) => {
          const drawn = performance.now(), picture = draw(...args);
          bench.frames.push([drawn, performance.now() - drawn]);
          return picture;
        };
        bench.hooked = true;
      }
      if (game?.framed) {
        at('opening', t);
        const scene = city.play.scenes.player.main;
        const camera = scene?.score?.shots?.findLast(s => s.t <= scene.t)?.name;
        if (camera && shot !== camera) bench.shots.push([t, shot = camera]);
        for (const line of city.play.speaking()) {
          if (!bench.voice.some(v => v[1] === line.key && v[2] === Boolean(line.buf))) bench.voice.push([t, line.key, Boolean(line.buf)]);
          if (city.sound.audio.desk?.live.has(line.key) && !bench.heard.includes(line.key)) bench.heard.push(line.key);
        }
      } else if (game?.time > .1 && (bench.phases.opening || sessionStorage.getItem('phone-bench-reload'))) at('gameplay', t);
      if (document.getElementById('title')?.classList.contains('failed')) at('failed', t);
      if (!last && document.querySelector('#title')) at('cover', last = t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, flags.includes('--graphics'));

  for (const kind of flags.includes('--cold-only') ? ['cold'] : ['cold', 'refresh']) {
    const baseline = system && await snapshot();
    const memory = [];
    const run = { kind, baseline, memory };
    result.runs.push(run);
    if (profile) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
      await cdp.send('Profiler.start');
      await cdp.send('HeapProfiler.startSampling', {
        samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
      });
    }
    let sampling = true;
    const sample = async () => {
      while (sampling) {
        try { memory.push(await snapshot()); }
        catch { if (sampling) memory.push({ wallMs: Date.now(), unavailable: true }); }
        await new Promise(resolve => setTimeout(resolve, 350));
      }
    };
    run.start = Date.now();
    const pending = system && sample();
    try {
      if (kind === 'cold') await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
      else {
        await page.evaluate(() => sessionStorage.setItem('phone-bench-reload', '1'));
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
      }
      const startButton = page.getByRole('button', { name: kind === 'cold' ? /^New game/ : /^Continue/ });
      if (profile) {
        await startButton.waitFor({ timeout: 90000 });
        const [cpu, allocations] = await Promise.all([cdp.send('Profiler.stop'), cdp.send('HeapProfiler.stopSampling')]);
        writeFileSync(`${output}.${kind}.cpuprofile`, JSON.stringify(cpu.profile));
        writeFileSync(`${output}.${kind}.heapprofile`, JSON.stringify(allocations.profile));
      }
      await startButton.tap({ timeout: 90000 });
      await page.waitForFunction(() => window.phoneBench.phases.gameplay, null, { timeout: 90000, polling: 200 });
      assert.equal(await page.evaluate(() => window.__city.play.game.framed), false);
      if (kind === 'cold') {
        const opening = await page.evaluate(() => window.phoneBench);
        assert.ok(opening.phases.opening, 'The full opening ran before gameplay');
        assert.equal(opening.shots.length, 9, 'Every authored opening shot appeared');
        for (const id of ['shan.window', 'you.window', 'shan.strike', 'shan.late']) {
          assert.ok(opening.heard.includes(`arrival/${id}`), `The audio engine played ${id}`);
        }
      }
      await page.waitForFunction(() => window.__city.hero.grounded);
      const start = await page.evaluate(() => window.__city.hero.pos);
      if (cdp) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y: viewport.height - 100 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 80, y: viewport.height - 155 }] });
      } else await page.keyboard.down('KeyW');
      await page.waitForFunction(p => Math.hypot(window.__city.hero.pos.x - p.x, window.__city.hero.pos.z - p.z) >= .7, start);
      if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await page.keyboard.up('KeyW');
      await page.evaluate(() => {
        window.phoneBench.phases.firstMove = performance.now();
        window.__city.play.save();
      });
    } finally {
      sampling = false;
      await pending;
      Object.assign(run, await page.evaluate(() => {
        const city = window.__city, canvas = document.getElementById('gl');
        const geometry = [], seen = new Set(), staticSurfaces = new Set();
        const sizeOf = a => {
          const buf = (a?.array ?? a?.data?.array)?.buffer;
          if (!buf || seen.has(buf)) return 0;
          seen.add(buf);
          return buf.byteLength;
        };
        city?.view.scene.traverse(o => {
          const g = o.geometry;
          if (!g) return;
          if (o.name === 'static:kit') for (const key of ['normal', 'aCol', 'aFace']) {
            const a = g.getAttribute(key);
            if (a) staticSurfaces.add(a.array.constructor.name);
          }
          const arrays = [g.index, o.instanceMatrix, ...Object.values(g.attributes),
            ...Object.values(g.morphAttributes).flat()];
          const bytes = arrays.reduce((total, a) => total + sizeOf(a), 0);
          if (bytes) geometry.push({ name: o.name || o.parent?.name || o.type, bytes,
            vertices: g.attributes.position?.count, visible: o.visible });
        });
        geometry.sort((a, b) => b.bytes - a.bytes);
        return {
          ...window.phoneBench, title: document.querySelector('#title .say')?.textContent,
          renderer: city?.renderer.backend.isWebGLBackend ? 'WebGL2' : city ? 'WebGPU' : null,
          drawSize: [canvas.width, canvas.height], town: city?.town?.steps, stage: window.__placed?.times,
          bodies: { town: city?.town?.view.bodies, fighters: city?.play?.fightView.people?.all.length },
          rendererMemory: city?.renderer.info.memory,
          geometry: { bytes: geometry.reduce((total, g) => total + g.bytes, 0), biggest: geometry.slice(0, 30) },
          staticSurfaces: [...staticSurfaces],
          navigation: performance.getEntriesByType('navigation')[0]?.toJSON(),
          resources: performance.getEntriesByType('resource').map(e => ({
            path: new URL(e.name).pathname, start: e.startTime, end: e.responseEnd,
            size: e.transferSize, encoded: e.encodedBodySize, decoded: e.decodedBodySize, type: e.initiatorType,
          })),
        };
      }).catch(() => ({})));
      run.workers = await Promise.all(page.workers().map(async worker => ({
        url: worker.url(),
        ...(await worker.evaluate(() => ({
          timeOrigin: performance.timeOrigin,
          resources: performance.getEntriesByType('resource').map(e => ({
            path: new URL(e.name).pathname, start: e.startTime, end: e.responseEnd,
            size: e.transferSize, encoded: e.encodedBodySize, decoded: e.decodedBodySize,
          })),
        })).catch(() => ({}))),
      })));
    }
    if (run.renderer === 'WebGPU') {
      assert.ok(run.staticSurfaces.every(type => type === 'Float16Array' || type === 'Float32Array'),
        'WebGPU must retain float storage for the kit’s normals, colours and face coordinates');
    }
    const peak = (f) => Math.round(Math.max(0, ...memory.filter(s => s.heap).map(f)) / 1048576);
    console.log(kind, { renderer: run.renderer, phases: run.phases, jsMiB: peak(s => s.heap.usedSize),
      backingMiB: peak(s => s.heap.backingStorageSize), rendererRssMiB: peak(s => s.rss.renderer ?? 0), gpuRssMiB: peak(s => s.rss.GPU ?? s.rss.gpu ?? 0) });
  }
  assert.deepEqual(errors, []);
} finally {
  writeFileSync(output, JSON.stringify(result));
  await browser.close();
}
