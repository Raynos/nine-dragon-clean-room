// Measure the same unskipped production opening with or without canvas capture.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-opening.mjs <url> <result.json> [--phone] [--record] [--profile] [--boot]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [, , base, file] = process.argv;
if (!base || !file) throw Error('Expected a production URL and result file');
const phone = process.argv.includes('--phone'), record = process.argv.includes('--record'), profile = process.argv.includes('--profile');
const boot = process.argv.includes('--boot'), resume = process.env.OPENING_SAVE;
if (boot && record) throw Error('The direct control probe does not record video');
const seconds = Number(process.env.OPENING_SECONDS ?? 38);
if (!Number.isFinite(seconds) || seconds < 10) throw Error('Opening sample must last at least 10 seconds');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
] });
const viewport = phone ? { width: 402, height: 874 } : { width: 1920, height: 1080 };
const page = await browser.newPage({ viewport, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone });
const session = await page.context().newCDPSession(page);
const errors = [];
const chunks = [];
page.on('pageerror', error => errors.push(error.message));
await page.exposeFunction('openingChunk', (part) => chunks.push(Buffer.from(part, 'base64')));
try {
  await page.addInitScript((save) => {
    if (save) localStorage.setItem('nine-dragon.v2.dead-drop', save);
    const b = window.openingBench = { ready: 0, play: 0, frames: [], tasks: [], chunks: [], pipes: [] };
    document.addEventListener('nine-dragon:ready', () => { b.ready = performance.now(); });
    document.addEventListener('nine-dragon:play', () => { b.play = performance.now(); });
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) b.tasks.push([e.startTime, e.duration]);
    }).observe({ entryTypes: ['longtask'] });
    const con = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination && this instanceof DynamicsCompressorNode) {
        const sink = this.context.createMediaStreamDestination();
        window.openingAudio = { sink, ctx: this.context };
        return con.call(this, sink);
      }
      return con.call(this, dest, ...args);
    };
    for (const name of ['createRenderPipeline', 'createRenderPipelineAsync']) {
      const proto = window.GPUDevice?.prototype, make = proto?.[name];
      if (make) proto[name] = function (spec) {
        const t = performance.now(), result = make.call(this, spec);
        b.pipes.push([t, performance.now() - t, spec.label ?? '']);
        return result;
      };
    }
    const gl = WebGL2RenderingContext.prototype, link = gl.linkProgram;
    gl.linkProgram = function (program) {
      const t = performance.now(), result = link.call(this, program);
      b.pipes.push([t, performance.now() - t, 'WebGL2 program']);
      return result;
    };
  }, boot && resume ? readFileSync(resume, 'utf8') : null);
  if (profile) { await session.send('Profiler.enable'); await session.send('Profiler.setSamplingInterval', { interval: 500 }); await session.send('Profiler.start'); }
  const url = new URL(base);
  for (const [key, value] of Object.entries({ city: 1, stack: 1, dev: 0, ...(!boot ? { bot: 1, go: 1 } : {}), tier: phone ? 'phone' : 'desktop',
    ...(phone ? { touch: 1, gl: 1 } : { ratio: 1 }) })) url.searchParams.set(key, value);
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  if (boot) await page.getByRole('button', { name: resume ? /^Continue/ : /^New game/ }).click({ timeout: 90_000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .1, undefined, { timeout: 90_000 });
  await page.evaluate(async (record) => {
    const city = window.__city, b = window.openingBench, { game } = city.play, audio = city.play.s.sound.audio;
    audio.setMuted(false);
    await audio.unlock();
    await audio.ctx.resume();
    const draw = city.view.draw.bind(city.view);
    city.view.draw = (...args) => {
      const ms = performance.now(), result = draw(...args);
      b.frames.push([game.time, ms, performance.now() - ms, window.openingAudio.ctx.currentTime,
        Number(game.framed), game.box?.now?.id ?? game.saying?.id ?? '', game.hero.pos.x, game.hero.pos.z]);
      return result;
    };
    b.backend = city.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU';
    if (!record) return;
    const track = document.getElementById('gl').captureStream(30).getVideoTracks()[0];
    const stream = new MediaStream([track, ...window.openingAudio.sink.stream.getAudioTracks()]);
    const mimeType = ['video/mp4;codecs=avc1.4D4028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2',
      'video/mp4', 'video/webm;codecs=vp9,opus'].find(mime => MediaRecorder.isTypeSupported(mime));
    const recorder = window.openingRecorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 192000, videoBitsPerSecond: 12000000 });
    let queue = Promise.resolve();
    recorder.ondataavailable = ({ data }) => {
      b.chunks.push([performance.now(), data.size, window.openingAudio.ctx.currentTime]);
      queue = queue.then(async () => {
        const bytes = new Uint8Array(await data.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        await window.openingChunk(btoa(binary));
      });
    };
    window.openingDone = new Promise(resolve => { recorder.onstop = () => queue.then(resolve); });
    b.recording = { codec: recorder.mimeType, start: performance.now(), audio: audio.ctx.currentTime };
    recorder.start(640);
  }, record);
  if (boot) {
    if (!resume) {
      const skip = page.locator('#scene .skip');
      await skip.waitFor({ state: 'visible' });
      if (phone) {
        const { x, y, width, height } = await skip.boundingBox();
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }] });
      } else await page.keyboard.down('Enter');
      await page.waitForFunction(() => !window.__city.play.game.framed);
      if (phone) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await page.keyboard.up('Enter');
    }
    await page.waitForFunction(() => window.__city.hero.grounded);
    const at = await page.evaluate(() => window.__city.hero.pos);
    if (phone) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y: 680 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 80, y: 625 }] });
    } else await page.keyboard.down('KeyW');
    await page.waitForFunction(p => Math.hypot(window.__city.hero.pos.x - p.x, window.__city.hero.pos.z - p.z) >= .7, at, { timeout: 7000 });
    if (phone) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.keyboard.up('KeyW');
  } else await page.waitForFunction(seconds => window.__city.play.game.time >= seconds, seconds, { polling: 400, timeout: (seconds + 30) * 1000 });
  const result = await page.evaluate(() => {
    const b = window.openingBench, last = performance.now(), { play } = window.__city;
    const control = b.frames.find(f => f[4] === 0), movement = control && b.frames.find(f => f[1] >= control[1] &&
      !f[4] && Math.hypot(f[6] - control[6], f[7] - control[7]) >= .7);
    return { ...b, last, resources: performance.getEntriesByType('resource').map(e => [new URL(e.name).pathname, e.startTime, e.duration, e.transferSize]),
      firstMove: movement?.[1], stageTimes: window.__placed?.times, drawSize: [document.getElementById('gl').width, document.getElementById('gl').height],
      state: { time: play.game.time, framed: play.game.framed } };
  });
  if (profile) writeFileSync(file + '.cpuprofile', JSON.stringify((await session.send('Profiler.stop')).profile));
  if (record) {
    await page.evaluate(async () => { window.openingRecorder.stop(); await window.openingDone; });
    writeFileSync(file + (result.recording.codec.startsWith('video/mp4') ? '.mp4' : '.webm'), Buffer.concat(chunks));
  }
  writeFileSync(file, JSON.stringify({ profile: phone ? 'phone' : 'desktop', errors, ...result }));
  const gaps = result.frames.slice(1).map((f, i) => [f[0], f[1] - result.frames[i][1]])
    .filter(([, gap]) => gap > 50);
  console.info({ backend: result.backend, record, ready: Math.round(result.ready), ...(boot ? { control: Math.round(result.last) } : {}),
    frames: result.frames.length, gaps });
  if (errors.length) process.exitCode = 1;
} finally { await browser.close(); }
