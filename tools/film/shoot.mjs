// Films a scene in grey, frame by frame, however slow the machine is: every frame is a sixtieth of a second.
//   node tools/film/shoot.mjs c02 --out <folder> [--w 1280 --h 720] [--press 1.2] [--skip 4] [--more 2] [--port 47487]
// Writes <scene>-<w>x<h>.mp4 with its sound, and <...>-sheet.jpg, a sheet of stills. The page is pages/film/,
// or another that has the same window.film: --page clash.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { createServer } from 'vite';

const text = (value) => ({ type: 'string', ...(value === undefined ? {} : { default: value }) });
const { positionals: [scene], values: v } = parseArgs({
  allowPositionals: true,
  options: { out: text(), w: text('1280'), h: text('720'), press: text(), skip: text(), more: text('1.5'), port: text('47487'), session: text('nine-dragon-film'), name: text(), every: text('0.5'), page: text('film') },
});
if (!scene || !v.out) throw new Error('say which scene, and --out <folder>');
mkdirSync(v.out, { recursive: true });
const name = v.name ?? `${scene}-${v.w}x${v.h}`;
const film = join(v.out, `${name}.mp4`), silent = join(v.out, `${name}.silent.mp4`), wave = join(v.out, `${name}.wav`);
const encoder = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });

let frames = 0, finish;
const done = new Promise((resolve, reject) => {
  finish = resolve;
  setTimeout(() => reject(new Error('no film after nine minutes')), 540_000).unref();
});
async function read(request) {
  const parts = [];
  for await (const part of request) parts.push(part);
  return Buffer.concat(parts);
}
async function receive(request, answer) {
  const body = await read(request), what = request.url.slice(1);
  if (what === 'frame') {
    frames++;
    if (!encoder.stdin.write(body)) await new Promise((resolve) => encoder.stdin.once('drain', resolve));
  } else if (what === 'wave') writeFileSync(wave, body);
  else finish(JSON.parse(body.toString()));
  answer.end('ok');
}
const server = await createServer({
  configFile: 'vite.pages.config.ts', logLevel: 'error',
  server: { port: Number(v.port), strictPort: true, host: '127.0.0.1', hmr: false, watch: null },
  plugins: [{ name: 'frames', configureServer(s) { s.middlewares.use('/__film', receive); } }],
});
await server.listen();
// (never waited for in one go: the page it opens is served from this very process)
const browser = (...args) => promisify(execFile)('agent-browser', ['--session', v.session, ...args], { timeout: 90_000 });

/** runs in the page. What it draws over the picture (names, buttons, black) is painted in, for a film of the canvas alone */
async function shoot({ w, h, skip, more }) {
  const send = (what, body) => fetch('/__film/' + what, { method: 'POST', body });
  try {
    while (!document.body.dataset.ready) await new Promise((resolve) => setTimeout(resolve, 50));
    if (document.body.dataset.ready !== '1') throw new Error(document.body.dataset.ready);
    const { film: f } = window, gl = document.getElementById('gl'), sheet = document.createElement('canvas');
    sheet.width = w; sheet.height = h;
    const x = sheet.getContext('2d'), cost = [], calls = [];
    let began = -1, over = -1, n = 0, skipped = false;
    while (n++ < 60 * 45) {
      const from = performance.now(), t = f.frame();
      cost.push(performance.now() - from); calls.push(f.draws());
      x.drawImage(gl, 0, 0, w, h);
      f.paint(x);
      await send('frame', await new Promise((resolve) => sheet.toBlob(resolve, 'image/jpeg', 0.93)));
      if (f.scenes.main && began < 0) began = t;
      if (skip >= 0 && began >= 0 && !skipped && t - began >= skip) { skipped = true; f.scenes.stop('skip'); }
      if (began >= 0 && !f.scenes.main && over < 0) over = t;
      if (over >= 0 && t - over > more) break;
    }
    await send('wave', await f.wave());
    cost.sort((a, b) => a - b); calls.sort((a, b) => a - b);
    const at = (list, share) => list[Math.min(list.length - 1, Math.floor(list.length * share))];
    await send('done', JSON.stringify({ began, over, frames: n, last: f.scenes.last, told: f.game.told, cpu50: at(cost, 0.5), cpu95: at(cost, 0.95), draws: at(calls, 0.5), most: at(calls, 1), marks: f.marks.map((m) => [m.id, Number(m.t.toFixed(2))]) }));
  } catch (error) { await send('done', JSON.stringify({ error: String(error.stack || error) })); }
}

try {
  const query = new URLSearchParams({ film: '1', scene, w: v.w, h: v.h, ...(v.press ? { press: v.press } : {}) });
  await browser('set', 'viewport', v.w, v.h);
  await browser('open', `http://127.0.0.1:${v.port}/${v.page}/?${query}`);
  const told = JSON.stringify({ w: Number(v.w), h: Number(v.h), skip: Number(v.skip ?? -1), more: Number(v.more) });
  await browser('eval', `void (${shoot})(${told}); 'filming'`);
  const said = await done;
  console.log(JSON.stringify(said));
  encoder.stdin.end();
  await new Promise((resolve) => encoder.on('close', resolve));
  if (said.error) process.exitCode = 1;
  else {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', wave, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', film]);
    const tall = Number(v.h) > Number(v.w), filter = `fps=1/${v.every},scale=${tall ? 240 : 400}:-1,tile=${tall ? '8x3' : '5x6'}`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, said.began - 0.1)), '-i', silent, '-vf', filter, '-frames:v', '1', '-q:v', '3', join(v.out, `${name}-sheet.jpg`)]);
    console.log(film, frames, 'frames');
  }
} finally { await server.close(); }
process.exit();
