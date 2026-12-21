#!/usr/bin/env node
// Writes a place's fixed pictures, 1600x1000, nothing on the screen but the place:
//   node tools/city/shots.mjs [--place=taiping-ward] [--only=03,10] [--out=<dir>] [--url=http://localhost:47329/]
// Needs the dev server and agent-browser. The default folder is docs/mockups/slice/<place>/grey.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([a-z]+)=(.*)$/u.exec(a); if (!m) throw new Error(`bad argument ${a}`); return [m[1], m[2]]; }));
const place = args.place ?? 'taiping-ward', url = args.url ?? 'http://localhost:47329/', out = args.out ?? fileURLToPath(new URL(`../../docs/mockups/slice/${place}/grey/`, import.meta.url));
const ab = (...a) => execFileSync('agent-browser', ['--session', 'nine-dragon-city', ...a], { encoding: 'utf8', timeout: 120000 }).trim();
const ev = (js) => { const line = ab('eval', js).split('\n').pop(); try { return JSON.parse(JSON.parse(line)); } catch { try { return JSON.parse(line); } catch { return line; } } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(out, { recursive: true });
const { SHOTS } = await import(new URL(`../../src/places/${place}/cameras.ts`, import.meta.url));
ab('set', 'viewport', '1600', '1000', '1');
let dark = null;
for (const [id, shot] of Object.entries(SHOTS)) {
  if (args.only && !args.only.split(',').some((k) => id.startsWith(k))) continue;
  // the lamps are gathered at the start, so only a change of light needs a new page
  if (dark !== !!shot.dark) { ab('open', `${url}?place=${place}&shot=${id}&mute=1&tier=desktop`); dark = !!shot.dark; } else ev(`(__place.pose('${id}'), 1)`);
  const from = Date.now();
  for (let n = 0; ; n = ev('window.__place ? __place.frames : 0')) { if (n > 5) break; if (Date.now() - from > 60000) throw new Error(`${id}: no picture; ${ab('errors')}`); await sleep(300); }
  await sleep(500);
  ab('screenshot', `${out}/${id}.png`);
  console.log(id, ev('__place.draws()'));
}
