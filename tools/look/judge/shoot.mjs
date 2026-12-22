#!/usr/bin/env node
// Photographs the nine fixed cameras, and random frames beside them (row L1).
//   node tools/look/judge/shoot.mjs --out <folder> [--url http://127.0.0.1:47391/] [--where today|city] [--only 01,02] [--random 5 --seed 7]
//
// `today` is the old game (?stack=1). `city` is the new page: it must offer window.__camera.hold({ eye, yaw, pitch, fov })
// and window.__camera.go(place), which answers when the streets round a place are loaded. Frames are the page's own
// pixels with the readings hidden, 1920 x 1200, nothing retouched. Needs a dev server and agent-browser.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { BANDS, faults, read, say } from './bands.mjs';

const { values: arg } = parseArgs({ strict: process.argv[1] === import.meta.filename, options: { out: { type: 'string' }, url: { type: 'string', default: 'http://127.0.0.1:47391/' }, where: { type: 'string', default: 'today' },
  only: { type: 'string' }, random: { type: 'string', default: '0' }, seed: { type: 'string', default: '1' }, session: { type: 'string', default: 'nine-dragon-look' } } });
const asked = process.argv[1] === import.meta.filename;
if (asked && !arg.out) { console.error('usage: node tools/look/judge/shoot.mjs --out <folder>'); process.exit(2); }
const sheet = JSON.parse(readFileSync(join(import.meta.dirname, 'pictures.json'), 'utf8')), [w, h] = sheet.size;
if (asked) mkdirSync(arg.out, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ab = (...a) => execFileSync('agent-browser', a, { env: { ...process.env, AGENT_BROWSER_SESSION: arg.session }, encoding: 'utf8', timeout: 240_000 }).trim();
const run = (js) => { const line = ab('eval', js).split('\n').pop(); try { const once = JSON.parse(line); try { return JSON.parse(once); } catch { return once; } } catch { return line; } };

/** The same random frames for the same seed, wherever they are taken. */
export function randomFrames(places, count, seed) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  return Array.from({ length: count }, (_, n) => { const stand = places[Math.floor(next() * places.length)];
    return { id: `random-${seed}-${n + 1}`, hour: 'night', camera: { stand, eye: [stand[0], stand[1] + 1.65, stand[2]], yaw: Math.round(next() * 360 - 180), pitch: Math.round(next() * 24 - 6), fov: 65 } }; });
}

const today = {
  open: async () => {
    const url = new URL(arg.url);
    for (const [k, v] of Object.entries({ stack: 1, go: 1, tier: 'desktop', mute: 1, intro: 0, quest: 'forty-thousand' })) url.searchParams.set(k, v);
    ab('open', url.href);
    for (let i = 0; ; i++) { if (run('!!(window.__city && __city.play && __city.play.game.time > .3)') === true) break; if (i > 100) throw new Error('the game did not start'); await wait(2000); }
    run(`(() => { const c = document.createElement('style'); c.textContent = 'body *:not(#gl):not(:has(#gl)) { visibility: hidden !important }'; document.head.append(c);
      __city.play.tick = () => { __city.rides.still(); __city.place.phys.step(); }; return 1; })()`);
  },
  go: async ([x, y, z]) => { run(`(__city.hero.teleport({ x: ${x}, y: ${y}, z: ${z} }, 0), 1)`); await wait(5000); },
  hold: ({ eye: [x, y, z], yaw, pitch, fov }) => run(`(() => { const held = { eye: { x: ${x}, y: ${y}, z: ${z} }, look: { yaw: ${yaw * Math.PI / 180}, pitch: ${pitch * Math.PI / 180} }, roll: 0, fov: ${fov}, heroShown: false };
    __city.play.eye = () => held; return 1; })()`),
};
const city = {
  open: async () => { ab('open', arg.url); for (let i = 0; ; i++) { if (run('!!window.__camera') === true) break; if (i > 60) throw new Error('the page offers no window.__camera'); await wait(1000); } },
  go: async (place) => { run(`(async () => { await __camera.go(${JSON.stringify(place)}); return 1; })()`); },
  hold: (camera) => run(`(__camera.hold(${JSON.stringify(camera)}), 1)`),
};

if (asked) {
  const page = { today, city }[arg.where];
  const only = arg.only?.split(',');
  const list = [...sheet.pictures.filter((p) => !only || only.includes(p.id)).map((p) => ({ id: p.id, hour: p.hour, camera: p[arg.where] })),
    ...(Number(arg.random) ? randomFrames(sheet.random[arg.where] ?? [], Number(arg.random), Number(arg.seed)) : [])];
  const ready = list.filter((p) => p.camera);
  for (const p of list) if (!p.camera) console.log(`${p.id}: no camera in ${arg.where} yet`);
  ab('--webgpu', 'set', 'viewport', String(w), String(h), '1');
  await page.open();
  const frames = [];
  let stood = '';
  for (const { id, hour, camera } of ready) {
    if (String(camera.stand) !== stood) { await page.go(camera.stand); stood = String(camera.stand); }
    page.hold(camera);
    await wait(2500);
    const file = join(arg.out, `${id}.png`);
    ab('screenshot', file);
    const shares = read(file), wrong = faults(shares, hour);
    frames.push({ id, hour, ...shares, inBand: !wrong.length });
    console.log(`${id.padEnd(12)} ${say(shares)}: ${wrong.length ? wrong.join('; ') : 'in the band'}`);
  }
  writeFileSync(join(arg.out, 'frames.json'), JSON.stringify({ where: arg.where, bands: BANDS, frames }, null, 1));
}
