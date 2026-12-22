#!/usr/bin/env node
// Photographs the test ground of pages/look and reads the brightness of every frame (row L3).
//   node tools/look/judge/stand.mjs --at http://localhost:<port>/look/ --out <folder> --session <a name of your own> [--random 8] [--seed 3] [--with "&without=grade"]
//
// It takes the fixed cameras, then `random` places in the lane at eye height, looking any way along it, so that a grade
// tuned to its own cameras is found out.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { faults, read, say } from './bands.mjs';

/** Eye-level places in the lane: x across, z along, looking up or down it, never into a wall closer than a step. */
export function places(seed, count) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: count }, () => ({ eye: [(r() - .5) * 5, 1.62, 1 - r() * 58], yaw: (r() < .7 ? 0 : 180) + (r() - .5) * 90, pitch: r() * 22 - 4, fov: 62 }));
}

/** Under a dry awning in the deep street, looking up past its edge: cloth, lamps and black all in one frame. */
export const AWNING = { eye: [4.9, 1.65, -4.1], yaw: 54, pitch: 14, fov: 78 };

async function main() {
  const { values: arg } = parseArgs({ options: { at: { type: 'string' }, out: { type: 'string' }, random: { type: 'string', default: '8' }, seed: { type: 'string', default: '3' }, with: { type: 'string', default: '' }, hour: { type: 'string', default: 'deep' }, session: { type: 'string' } } });
  if (!arg.at || !arg.out || !arg.session) { console.error('usage: node tools/look/judge/stand.mjs --at http://localhost:<port>/look/ --out <folder> --session <a browser name of your own>'); process.exit(2); }
  const out = resolve(arg.out), ab = (...a) => execFileSync('agent-browser', ['--session', arg.session, ...a], { encoding: 'utf8', timeout: 180000 }), pause = (ms) => new Promise((r) => setTimeout(r, ms));
  mkdirSync(out, { recursive: true });
  ab('set', 'viewport', '1920', '1200');
  const open = async (query) => { ab('open', `${arg.at}?still&ratio=1${query}${arg.with}`); for (let i = 0; !/yes/.test(ab('eval', 'document.body.dataset.ready')); i++) { if (i > 90) throw new Error('the test ground did not open'); await pause(1000); } };
  const files = [], shoot = (name, how) => { ab('eval', `window.__camera.${how}.then(() => 'held')`); files.push(join(out, `${name}.png`)); ab('screenshot', files.at(-1)); };
  await open('&place=tower'); shoot('tower', "go('tower')");
  await open('&place=gorge'); shoot('gorge', "go('gorge')");
  shoot('awning', `hold(${JSON.stringify(AWNING)})`);
  await open('&place=lane');
  for (const name of JSON.parse(JSON.parse(ab('eval', 'JSON.stringify(window.__camera.spots)')))) if (name !== 'tower' && name !== 'gorge') shoot(name, `go('${name}')`);
  places(Number(arg.seed), Number(arg.random)).forEach((p, i) => shoot(`random-${i + 1}`, `hold(${JSON.stringify(p)})`));
  ab('close'); // (an open page holds gigabytes)
  let bad = 0;
  for (const f of files) { const s = await read(f), wrong = faults(s, arg.hour); if (wrong.length) bad++; console.log(`${f.split('/').pop().padEnd(16)}${say(s)}: ${wrong.length ? `NO. ${wrong.join('; ')}` : 'yes'}`); }
  console.log(`${files.length - bad} of ${files.length} frames are in the ${arg.hour} band`);
}
if (process.argv[1] === import.meta.filename) await main();
