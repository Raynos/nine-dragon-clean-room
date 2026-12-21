// Records "Don't go up there" in the real Dragon Gate Square (square.ts) as a clip with its voices, or stills of it.
//   node tools/hero/square-clip.mjs <tag> [width] [height] [seconds,seconds,...]
// The page plays the scene on the game's own scene player and stands still until asked. This steps it one frame at a
// time (30 a second of the scene, however long a frame takes to draw) and photographs the page, so a frame is what the
// game shows, subtitles and all. ffmpeg then lays the game's voice takes (voices) over them at the times the scene
// gave. Everything lands in ~/.cache/nine-dragon-hero/<tag>/, outside the repo. The rain under the voices is made here.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const [tag = 'square', w = '1280', h = '720', at = ''] = process.argv.slice(2), fps = 30;
const here = import.meta.dirname, dir = resolve(homedir(), '.cache/nine-dragon-hero', tag), voices = resolve(here, '../../voices');
mkdirSync(dir, { recursive: true });
const env = { ...process.env, AGENT_BROWSER_SESSION: 'nine-dragon-hero', AGENT_BROWSER_SCREENSHOT_FORMAT: 'jpeg', AGENT_BROWSER_SCREENSHOT_QUALITY: '93' };
const ab = (...args) => execFileSync('agent-browser', args, { env, encoding: 'utf8', timeout: 120000 }).trim();
const js = (code) => ab('eval', code);
ab('set', 'viewport', w, h);
ab('open', `http://127.0.0.1:47342/square.html?cap=1&fps=${fps}&mute=1&tier=desktop`);
const t0 = Date.now();
for (;;) {
  await new Promise((r) => setTimeout(r, 1500));
  let done = 'false';
  try { done = js('String(window.__square ? window.__square.state.done : "loading")'); } catch { /* page still loading */ }
  if (done.includes('true')) break;
  if (done.includes('error') || Date.now() - t0 > 300000) { console.error('capture failed:', done); console.error(ab('errors')); process.exit(1); }
}
if (at) {
  for (const t of at.split(',')) { js(`window.__square.seek(${Number(t)})`); const f = resolve(dir, `at-${Number(t).toFixed(2)}-${w}x${h}.jpg`); ab('screenshot', f); console.log(f); }
  console.log(js('JSON.stringify(window.__square.info())'));
  process.exit(0);
}
let n = 0;
for (let more = true; more; n++) {
  ab('screenshot', resolve(dir, `f-${String(n).padStart(4, '0')}.jpg`));
  more = js('window.__square.next()').includes('true');
  if (n % 100 === 0) console.log(`frame ${n}`);
}
const { length, cues } = JSON.parse(JSON.parse(js('JSON.stringify(window.__square.state)')));
console.log(js('JSON.stringify(window.__square.info())'));
const errs = ab('errors');
if (errs) console.log('page errors:', errs);

const all = readdirSync(voices), file = (key) => resolve(voices, all.find((f) => f.startsWith(key + '.') && f.endsWith('.m4a')));
const args = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', resolve(dir, 'f-%04d.jpg')];
for (const c of cues) args.push('-i', file(c.key));
args.push('-f', 'lavfi', '-t', String(length), '-i', 'anoisesrc=color=pink:amplitude=0.5:sample_rate=44100:seed=7');
const mix = cues.map((c, i) => `[${i + 1}:a]adelay=${Math.round(c.at * 1000)}:all=1,volume=1.5[v${i}]`);
mix.push(`[${cues.length + 1}:a]highpass=f=500,lowpass=f=5000,volume=0.05[rain]`);
mix.push(`${cues.map((_c, i) => `[v${i}]`).join('')}[rain]amix=inputs=${cues.length + 1}:normalize=0:duration=longest,alimiter=limit=0.8:level=false[a]`);
const out = resolve(dir, `dont-go-up-there-square-${w}x${h}.mp4`);
args.push('-filter_complex', mix.join(';'), '-map', '0:v', '-map', '[a]', '-t', String(length), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-preset', 'slow', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', out);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
const seen = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-vf', 'blackdetect=d=0.05:pix_th=0.06', '-an', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/black_start:\S+ black_end:\S+/g);
console.log(seen ? 'BLACK FRAMES: ' + seen.join('; ') : 'no black frames');
console.log(`${n} frames`);
console.log(out);
