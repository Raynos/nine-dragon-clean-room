#!/usr/bin/env node
// The look loop's capture for the proof page (after wildshard's look-loop.md): re-shoot the
// fixed cameras of cameras.json, exactly, every round, and lay out the round's sheets.
//
//   node tools/look/capture.mjs --tag=r3 [--only=hero] [--clip] [--dated] [--grade=b] [--url=http://127.0.0.1:47341]
//
// Needs the dev server (vite --config tools/look/vite.config.ts) and agent-browser. One browser
// session, nine-dragon-look. Frames are the page's own canvas pixels with tier, backend, draws
// and triangles printed on them; nothing is retouched. Writes into tools/look/shots/:
//   <tag>-hero-d.jpg, <tag>-hero-p.jpg     the two mockup cameras, desktop and phone tier
//   <tag>-up.jpg                           straight up from the square at the gap overhead
//   <tag>-board.jpg                        target over capture for both
//   <tag>-stand.jpg, <tag>-focus.jpg       the two domes, nine cameras each
//   <tag>-orbit.jpg                        the twelve-step walk round the square
//   <tag>-numbers.json                     draws, triangles, programs, GPU ms per tier
//   ~/.cache/nine-dragon-look/clips/<tag>.mp4 (with --clip)   eight seconds through the square in the rain;
//                                          the run fails if any frame is near black
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([a-z-]+)(?:=(.*))?$/u.exec(a); if (!m) throw new Error(`bad argument ${a}`); return [m[1], m[2] ?? true]; }));
const TAG = String(args.tag ?? 'r0');
const URL_ = String(args.url ?? 'http://127.0.0.1:47341');
const CACHE = process.env.LOOK_CACHE ?? resolve(homedir(), '.cache', 'nine-dragon-look');
const FRAMES = process.env.LOOK_FRAMES ?? join(CACHE, 'frames');
const CLIPS = join(CACHE, 'clips');
const SHOTS = join(here, 'shots');
const only = args.only ? String(args.only).split(',') : null;
const extra = args.grade ? `&grade=${args.grade}` : '';
const env = { ...process.env, AGENT_BROWSER_SESSION: 'nine-dragon-look' };
mkdirSync(FRAMES, { recursive: true });
mkdirSync(SHOTS, { recursive: true });
mkdirSync(CLIPS, { recursive: true });

const ab = (...a) => execFileSync('agent-browser', a, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 600000 }).trim();
const ev = (js) => { const out = ab('eval', js); const line = out.split('\n').pop(); try { return JSON.parse(JSON.parse(line)); } catch { try { return JSON.parse(line); } catch { return line; } } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function load(tier, w, h, dpr) {
  ab('--webgpu', 'set', 'viewport', String(w), String(h), '1');
  ab('open', `${URL_}/?tier=${tier}&still=1&dpr=${dpr}${extra}`);
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    if (ev('JSON.stringify(!!(window.__look && window.__look.ready))') === true) return;
  }
  throw new Error(`page not ready (${tier}); console: ${ab('errors')}`);
}

const numbers = {};
const want = (g) => !only || only.includes(g);

// ---- desktop tier: hero, both domes, the orbit ----
await load('desktop', 1440, 900, 1);
numbers.desktop = ev(`(async()=>{ __look.pose('hero'); return JSON.stringify(await __look.measure(60)); })()`);
if (want('hero')) ev(`(async()=>{ __look.pose('hero'); await __look.shot('${TAG}-hero-d.jpg'); __look.pose('up'); await __look.shot('${TAG}-up.jpg'); return '1'; })()`);
for (const g of ['stand', 'focus', 'orbit']) if (want(g)) ev(`(async()=>JSON.stringify(await __look.shootSet('${TAG}', '${g}')))()`);
if (args.clip) {
  ab('set', 'viewport', '1280', '720', '1');
  await sleep(600);
  const keys = JSON.parse(readFileSync(join(here, 'cameras.json'), 'utf8')).clip;
  for (const f of readdirSync(FRAMES)) if (f.startsWith(`${TAG}-clip-`)) rmSync(join(FRAMES, f));
  const n = ev(`(async()=>JSON.stringify(await __look.clip('${TAG}-clip', ${JSON.stringify(keys)}, 8, 30)))()`);
  // no frame may be near black: a recorder that reads the canvas after it is presented gets cleared frames
  const dark = execFileSync('python3', ['-I', '-c', `
import sys, glob
from PIL import Image, ImageStat
bad = [f for f in sorted(glob.glob(sys.argv[1])) if sum(ImageStat.Stat(Image.open(f).convert('L').resize((64, 36))).mean) < 6]
print(len(bad))`, join(FRAMES, `${TAG}-clip-*.jpg`)], { encoding: 'utf8' }).trim();
  if (dark !== '0') throw new Error(`clip ${TAG}: ${dark} of ${n} frames are near black; not encoding`);
  const mp4 = join(CLIPS, `${TAG}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(FRAMES, `${TAG}-clip-%04d.jpg`), '-frames:v', String(n),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '23', '-maxrate', '5M', '-bufsize', '10M', '-movflags', '+faststart', '-an', mp4]);
  const probe = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${mp4}" -vf blackdetect=d=0:pix_th=0.06 -an -f null - 2>&1 | grep -c black_start || true`], { encoding: 'utf8' }).trim();
  if (probe !== '0') throw new Error(`clip ${TAG}: blackdetect found ${probe} black runs in ${mp4}`);
  console.log(`clip ${mp4}: ${n} frames, none black`);
}

// ---- phone tier: the portrait mockup's camera, the desktop one, and the four eye-level views at P ----
if (want('hero') || want('phone')) {
  await load('phone', 402, 874, 2);
  numbers.phone = ev(`(async()=>{ __look.pose('hero-p'); return JSON.stringify(await __look.measure(60)); })()`);
  ev(`(async()=>{ __look.pose('hero-p'); await __look.shot('${TAG}-hero-p.jpg'); for (const id of ['hero','a1-front','a2-left','a3-right','a4-back']) { __look.pose(id); await __look.shot('${TAG}-p-'+id+'.jpg', {dir:'frames'}); } return '1'; })()`);
}
writeFileSync(join(SHOTS, `${TAG}-numbers.json`), JSON.stringify(numbers, null, 1));

// ---- sheets and the board ----
execFileSync('python3', ['-I', join(here, 'board.py'), TAG, FRAMES, SHOTS, resolve(here, '..', '..', 'docs', 'mockups'), args.dated ? 'dated' : ''], { stdio: 'inherit' });
const d = numbers.desktop, p = numbers.phone;
console.log(`${TAG}: desktop ${d?.draws} draws ${(d?.tris / 1e6).toFixed(2)}M tris ${d?.gpuMs} ms GPU ${d?.programs} programs` + (p ? ` | phone ${p.draws} draws ${(p.tris / 1e6).toFixed(2)}M tris ${p.gpuMs} ms GPU ${p.programs} programs` : ''));
