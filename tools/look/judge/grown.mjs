#!/usr/bin/env node
// Which of two pictures looks more like a photograph? Fresh judges for leaves, cloth and rock (row L12).
//   node tools/look/judge/grown.mjs --pictures <folder> --about "<what is seen>" --out <folder> [--a new] [--b today] [--judges 3]
//
// The folder holds <thing>.<side>.png with the sides new, today and bad. `bad` is the same view with something known to be poor in
// it. A judge sees numbered pairs, left and right in an order of that judge's own, and is not told what either side is. Up to three
// pairs hold the bad one: a judge who prefers it even once is thrown out and replaced. The judges are Codex processes, not people.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { choices } from './prefer.mjs';

const { values: arg } = parseArgs({ options: { pictures: { type: 'string' }, about: { type: 'string' }, out: { type: 'string' }, a: { type: 'string', default: 'new' }, b: { type: 'string', default: 'today' }, judges: { type: 'string', default: '3' } } });
if (!arg.pictures || !arg.out || !arg.about) { console.error('usage: node tools/look/judge/grown.mjs --pictures <folder> --about "<what is seen>" --out <folder>'); process.exit(2); }
const shuffled = (list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const folder = resolve(arg.pictures), out = resolve(arg.out), files = readdirSync(folder), has = (thing, side) => files.includes(`${thing}.${side}.png`);
const things = [...new Set(files.map((f) => f.match(/^(.+)\.[a-z]+\.png$/)?.[1]).filter(Boolean))].filter((t) => has(t, arg.a) && has(t, arg.b)), traps = things.filter((t) => has(t, 'bad'));
if (!things.length || !traps.length) { console.error(`${folder} needs <thing>.${arg.a}.png, <thing>.${arg.b}.png and at least one <thing>.bad.png`); process.exit(2); }
const SCHEMA = { type: 'object', additionalProperties: false, required: ['pairs'], properties: { pairs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['pair', 'better', 'why'],
  properties: { pair: { type: 'integer' }, better: { type: 'string', enum: ['left', 'right'] }, why: { type: 'string' } } } } } };
const judges = [], refused = [];
for (let n = 1; judges.length < Number(arg.judges); n++) {
  if (refused.length > 4) throw new Error(`Five judges were refused: ${refused.join('; ')}`);
  const dir = join(out, `judge-${n}`), key = {}, sheets = [], answer = join(dir, 'answer.json'); mkdirSync(dir, { recursive: true }); rmSync(answer, { force: true }); // (never an answer from an earlier run)
  // (`flat` is what prefer.mjs calls the picture that nobody may prefer)
  const pairs = shuffled([...things.map((thing) => ({ thing, sides: [arg.a, arg.b] })), ...shuffled(traps).slice(0, 3).map((thing) => ({ thing, sides: [arg.a, 'flat'] }))]);
  pairs.forEach((p, i) => { const [left, right] = shuffled(p.sides); key[i + 1] = { thing: p.thing, left, right }; });
  for (const [number, p] of Object.entries(key)) { const file = join(dir, `pair-${number}.jpg`); execFileSync('magick', [...['left', 'right'].flatMap((w) => ['(', join(folder, `${p.thing}.${p[w] === 'flat' ? 'bad' : p[w]}.png`), '-resize', '900x', ')']), '+append', '-quality', '90', file]); sheets.push(file); }
  writeFileSync(join(dir, 'schema.json'), JSON.stringify(SCHEMA));
  const brief = `You judge pictures for a photoreal game. You did not make any of this. Attached are ${sheets.length} pictures, pair 1 to pair ${sheets.length} in order. Each shows one view twice, side by side: left and right. The buildings are plain stand-ins and the same on both sides: ignore them.
Look only at this: ${arg.about}. For every pair, say on which side it looks more like a photograph of the real thing: its shape, thickness, colour, variety and how light falls on it and comes through it. If both are weak, still choose the better. Under "why", at most 14 words, naming what decided it.
Answer only with the JSON asked for. Look at the pictures only: run no commands.`;
  console.log(`judge ${n} looks at ${pairs.length} pairs`);
  let said = ''; await new Promise((done) => { const run = spawn('codex', ['exec', '-s', 'read-only', '--ephemeral', '--ignore-rules', '--skip-git-repo-check', '-C', dir, '--output-schema', join(dir, 'schema.json'), '-o', answer, ...sheets.flatMap((s) => ['-i', s]), '--', brief], { stdio: ['ignore', 'pipe', 'pipe'] }); for (const pipe of [run.stdout, run.stderr]) pipe.on('data', (d) => { said = (said + d).slice(-1500); }); run.on('close', done); run.on('error', (e) => { said += e.message; done(); }); });
  let answers = []; try { answers = JSON.parse(readFileSync(answer, 'utf8')).pairs; } catch { throw new Error(`judge ${n} gave no answer at all, which says nothing about the pictures. Codex said: ${said}`); }
  const read = choices(answers, key); if (read.refused) { refused.push(read.refused); console.log(`  judge ${n} is not used: ${read.refused}`); continue; }
  judges.push({ ...read, why: Object.fromEntries(Object.entries(key).filter(([, p]) => p.left !== 'flat' && p.right !== 'flat').map(([number, p]) => [p.thing, answers.find((a) => String(a.pair) === number).why])) });
}
const votes = Object.fromEntries(things.map((t) => [t, judges.filter((j) => j.chosen[t] === arg.a).length]));
writeFileSync(join(out, 'votes.json'), JSON.stringify({ about: arg.about, for: arg.a, against: arg.b, judges: judges.length, votes, refused, why: judges.map((j) => j.why) }, null, 1));
for (const t of things) { console.log(`${t.padEnd(12)} ${votes[t]} of ${judges.length} prefer ${arg.a}`); for (const j of judges) console.log(`    ${j.chosen[t]}: ${j.why[t]}`); }
