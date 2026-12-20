// Record the production mixer in isolation and verify the game's page-life audio.
// PLAYWRIGHT_MODULE=/path/to/playwright node v2/tools/bench-audio.mjs <url> <output-prefix> [--phone]
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [, , base, out] = process.argv;
if (!base || !out) throw Error('Expected a production URL and output prefix');
const phone = process.argv.includes('--phone');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--mute-audio'] });
const context = await browser.newContext({ viewport: phone ? { width: 402, height: 874 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone });
const page = await context.newPage();
const parts = [], errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.exposeFunction('audibleChunk', data => parts.push(Buffer.from(data, 'base64')));
const url = new URL(base);
for (const [key, value] of Object.entries({ city: 1, stack: 1, dev: 0, go: 1, tier: phone ? 'phone' : 'desktop',
  ...(phone ? { touch: 1, gl: 1 } : {}) })) url.searchParams.set(key, value);

function meter(file, stages) {
  const rate = 48000;
  const decode = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(rate), 'pipe:1'],
    { maxBuffer: 32 * 1024 * 1024 });
  if (decode.error || decode.status !== 0) throw Error(String(decode.error ?? decode.stderr));
  const pcm = decode.stdout, count = pcm.length / 8;
  let peak = 0;
  for (let i = 0; i < pcm.length; i += 4) peak = Math.max(peak, Math.abs(pcm.readFloatLE(i)));
  const db = x => Number((20 * Math.log10(Math.max(x, 1e-8))).toFixed(1));
  const windows = Object.fromEntries(stages.map(stage => {
    const warning = stage.id.startsWith('warning-');
    const start = Math.floor((stage.at + (warning ? .36 : .25)) * rate);
    const end = Math.min(count, Math.floor((stage.at + (warning ? .83 : stage.seconds - .10)) * rate));
    if (end <= start) throw Error(`No audio samples for ${stage.id}`);
    let left = 0, right = 0;
    for (let i = start; i < end; i++) {
      left += pcm.readFloatLE(i * 8) ** 2;
      right += pcm.readFloatLE(i * 8 + 4) ** 2;
    }
    return [stage.id, [db(Math.sqrt(left / (end - start))), db(Math.sqrt(right / (end - start)))]];
  }));
  const [left, oppositeRight] = windows['warning-left'], [oppositeLeft, right] = windows['warning-right'];
  const audible = stages.filter(s => s.id !== 'master-muted').every(s => Math.max(...windows[s.id]) > -45);
  const muted = Math.max(...windows['master-muted']) < Math.max(...windows.story) - 25;
  return { windows, peakDbfs: db(peak), seconds: count / rate, pass: audible && muted && left - oppositeRight > 6 && right - oppositeLeft > 6 };
}

try {
  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .1, undefined, { timeout: 90_000 });
  const before = await page.evaluate(() => window.__city.play.s.sound.audio.stats().state);
  const clips = ['you.whole-day.1', 'mei.lap-first.1', 'street-square-before-0.1'];
  await page.evaluate(({ phone, clips }) => {
    const sound = window.__city.play.s.sound, player = sound.audio;
    const Engine = player.constructor, audio = new Engine(phone ? 'phone' : 'desktop');
    const b = window.soundAudit = { clips, audio, player, stages: [], errors: [] };
    const button = document.createElement('button');
    button.textContent = 'Start audio probe';
    button.style.cssText = 'position:fixed;top:20px;left:20px;z-index:100000';
    button.onclick = async e => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest, ...args) {
        if (dest === this.context.destination && this instanceof DynamicsCompressorNode) {
          b.sink = this.context.createMediaStreamDestination();
          connect.call(this, b.sink);
        }
        return connect.call(this, dest, ...args);
      };
      try {
        b.trusted = e.isTrusted;
        const t = performance.now();
        await audio.unlock();
        b.unlockMs = performance.now() - t;
        sound.shelf.want(clips, 'mix-audit');
        b.ready = true;
      } catch (e) { b.errors.push(String(e)); }
      finally { AudioNode.prototype.connect = connect; button.remove(); }
    };
    document.body.appendChild(button);
  }, { phone, clips });
  const button = page.getByRole('button', { name: 'Start audio probe' });
  if (phone) await button.tap();
  else await button.click();
  await page.waitForFunction(() => window.soundAudit?.ready &&
    window.soundAudit.clips.every(id => !!window.__city.play.s.sound.shelf.get(id)?.buf), undefined, { timeout: 15_000 });
  await page.evaluate(() => {
    const b = window.soundAudit, shelf = window.__city.play.s.sound.shelf;
    const { audio } = b, ctx = audio.ctx;
    const [story, side, street] = b.clips.map(id => shelf.get(id).buf);
    b.durations = [story.duration, side.duration, street.duration];
    const none = { master: 1, music: 0, ambience: 0, sfx: 0, speech: 0 };
    const stations = ['dragon-gate-square', 'through-tower-station', 'west-market', 'eighteen-steps', 'taiping-ward', 'dragon-vein'];
    const stages = [
      { id: 'story', seconds: 2.4, levels: { speech: 1 }, voices: true },
      { id: 'master-muted', seconds: 1.0, levels: { master: 0, sfx: 1, speech: 1 }, voices: true, warning: -1 },
      { id: 'warning-left', seconds: 1.1, levels: { sfx: 1 }, warning: -1 },
      { id: 'warning-right', seconds: 1.1, levels: { sfx: 1 }, warning: 1 },
      { id: 'combat-music', seconds: 2.0, levels: { music: 1 }, mood: 'combat' },
      ...stations.map(id => ({ id, seconds: 1.5, levels: { ambience: 1 }, bed: id })),
      { id: 'simultaneous', seconds: 3.1, levels: { music: .55, ambience: .6, sfx: .9, speech: 1 },
        mood: 'combat', bed: 'eighteen-steps', voices: true, overlap: true, warning: 1 },
      { id: 'side-voice', seconds: 2.0, levels: { speech: 1 }, voices: true, side: true },
    ];
    const mimeType = ['audio/webm;codecs=opus', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported(x));
    const recorder = new MediaRecorder(b.sink.stream, { mimeType, audioBitsPerSecond: 192000 });
    let sends = Promise.resolve();
    recorder.ondataavailable = ({ data }) => {
      sends = sends.then(async () => {
        const bytes = new Uint8Array(await data.arrayBuffer());
        let string = '';
        for (let i = 0; i < bytes.length; i += 8192) string += String.fromCharCode(...bytes.subarray(i, i + 8192));
        await window.audibleChunk(btoa(string));
      });
    };
    recorder.onstop = () => sends.then(() => { b.done = true; });
    recorder.onerror = e => b.errors.push(e.error?.message ?? 'recording failed');
    b.mime = recorder.mimeType;
    audio.setListener({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 });
    const start = ctx.currentTime;
    recorder.start(300);
    let began = start, index = -1, warning = false, hit = false;
    const frame = () => {
      const now = ctx.currentTime;
      if (index < 0 || now >= began + stages[index].seconds) {
        if (++index === stages.length) { recorder.stop(); return; }
        began = now; warning = hit = false;
        const stage = stages[index];
        b.stages.push({ id: stage.id, at: now - start, seconds: stage.seconds });
        audio.setVolumes({ ...none, ...stage.levels });
        audio.setAmbience(stage.bed ?? null);
        audio.setMood(stage.mood ?? 'silence');
        audio.setIntensity(.8);
      }
      const s = stages[index], t = now - began, list = [];
      if (s.voices) list.push({ key: s.id, buf: s.side ? side : story, at: null, t, main: true });
      if (s.overlap && t >= .35) list.push({ key: 'street', buf: street, at: { x: -3, y: 0, z: -1 }, t: t - .35, main: false });
      audio.speech(list);
      if (s.overlap) b.peakSpeech = Math.max(b.peakSpeech ?? 0, audio.stats().speech);
      if (s.warning && t > .35 && !warning) {
        warning = true;
        audio.play('tell_shot', { pos: { x: s.warning * 5, y: 0, z: 4 }, spread: 0 });
      }
      if (s.overlap && t > .65 && !hit) {
        hit = true;
        audio.play('enemy_shot', { pos: { x: 4, y: 0, z: 5 } });
        audio.play('jian_hit', { pos: { x: -1, y: 0, z: -2 } });
      }
      audio.update(1 / 60);
      requestAnimationFrame(frame);
    };
    frame();
  });
  await page.waitForFunction(() => window.soundAudit?.done, undefined, { polling: 400, timeout: 45_000 });
  const active = await page.evaluate(() => ({ visibility: document.visibilityState, audio: window.soundAudit.player.stats().state }));
  const report = await page.evaluate(() => {
    const { audio, player, sink, clips, trusted, unlockMs, durations, mime, stages, peakSpeech, errors } = window.soundAudit;
    return { trusted, unlockMs, mime, sampleRate: audio.ctx.sampleRate, clips, durations, stages, peakSpeech, errors,
      track: sink.stream.getAudioTracks()[0].getSettings(), state: player.stats().state };
  });
  const recording = Buffer.concat(parts);
  const audioFile = out + (report.mime.startsWith('audio/mp4') ? '.m4a' : '.webm');
  writeFileSync(audioFile, recording);
  const measured = meter(audioFile, report.stages);
  // A real navigation hides the document even when headless Chrome leaves
  // other tabs visible. Preserve the events across a full reload as well.
  const auditKey = '__stackAudioLife';
  await page.evaluate(key => {
    const events = [];
    const note = e => {
      events.push({ type: e.type, hidden: document.hidden, trusted: e.isTrusted,
        suspended: window.soundAudit.player.userSuspended, state: window.soundAudit.player.stats().state });
      sessionStorage.setItem(key, JSON.stringify(events));
    };
    document.addEventListener('visibilitychange', note);
    window.addEventListener('pagehide', note);
  }, auditKey);
  const away = new URL('/__silent-audio-probe', url);
  await page.route(away.href, route => route.fulfill({ body: '<title>Audio audit background</title>', contentType: 'text/html' }));
  await page.goto(away.href);
  const lifecycle = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key) ?? '[]'), auditKey);
  const hidden = lifecycle.some(e => e.type === 'visibilitychange' && e.hidden && e.trusted && e.suspended);
  await page.goBack({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(() => window.__city?.play?.game?.time > .1, undefined, { timeout: 90_000 });
  const cached = await page.evaluate(() => !!window.soundAudit);
  if (!cached) {
    await page.evaluate(() => {
      const button = document.createElement('button');
      button.textContent = 'Resume audio probe';
      button.style.cssText = 'position:fixed;top:20px;left:20px;z-index:100000';
      document.body.appendChild(button);
    });
    const resume = page.getByRole('button', { name: 'Resume audio probe' });
    if (phone) await resume.tap();
    else await resume.click();
  }
  const resumed = await page.waitForFunction(() => !document.hidden && window.__city.play.s.sound.audio.stats().state === 'running',
    undefined, { timeout: 3000 }).then(() => true, () => false);
  writeFileSync(out + '.json', JSON.stringify({ ...report, measured, before, active, hidden, resumed, cached, lifecycle,
    bytes: recording.length, errors: [...errors, ...report.errors] }, null, 2));
  console.info({ trusted: report.trusted, unlockMs: report.unlockMs, peakSpeech: report.peakSpeech, active, hidden, resumed, cached, bytes: recording.length });
  if (before !== 'locked' || !report.trusted || report.peakSpeech !== 2 || !recording.length || errors.length || report.errors.length ||
      !hidden || !resumed || !measured.pass) process.exitCode = 1;
} finally { await browser.close(); }
