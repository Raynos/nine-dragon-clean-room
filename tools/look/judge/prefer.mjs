#!/usr/bin/env node
// Which of two pictures looks more real? Three fresh judges, for the surfaces of row L2.
//   node tools/look/judge/prefer.mjs --pictures <folder> --a new --b today --out <folder> [--judges 3]
//
// The folder holds <thing>.<metres>.<side>.png. A judge sees numbered pairs, left and right in an order of that judge's
// own, and is not told what either side is. Among them are four pairs with a wall of one flat colour in it. A judge who
// prefers a flat wall even once is thrown out and replaced.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

/** From one judge's answers and key (`{ '7': { thing, left, right } }`): the side chosen for each thing, or why not used. */
export function choices(answers, key) {
  const out = {};
  for (const [number, pair] of Object.entries(key)) {
    const said = answers.find((a) => String(a.pair) === number)?.better;
    if (said !== 'left' && said !== 'right') return { refused: `no answer for pair ${number}` };
    if (pair[said] === 'flat') return { refused: `preferred a wall of one flat colour in pair ${number}` };
    if (pair.left !== 'flat' && pair.right !== 'flat') out[pair.thing] = pair[said];
  }
  return { chosen: out };
}

const shuffled = (list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const SCHEMA = { type: 'object', additionalProperties: false, required: ['pairs'], properties: { pairs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['pair', 'better', 'why'],
  properties: { pair: { type: 'integer' }, better: { type: 'string', enum: ['left', 'right'] }, why: { type: 'string' } } } } } };

async function main() {
  const { values: arg } = parseArgs({ options: { pictures: { type: 'string' }, a: { type: 'string', default: 'new' }, b: { type: 'string', default: 'today' }, out: { type: 'string' }, judges: { type: 'string', default: '3' } } });
  if (!arg.pictures || !arg.out) { console.error('usage: node tools/look/judge/prefer.mjs --pictures <folder> --out <folder>'); process.exit(2); }
  const folder = resolve(arg.pictures), files = readdirSync(folder), sets = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../src/look/scans/sets.json'), 'utf8')).sets;
  const things = [...new Set(files.map((f) => f.match(/^(.+)\.(new|today)\.png$/)?.[1]).filter(Boolean))].filter((t) => [arg.a, arg.b].every((s) => files.includes(`${t}.${s}.png`)));
  const kind = (thing) => { const s = sets.find((q) => q.id === thing.split('.')[0]); return s ? `${s.kind} (${s.note.toLowerCase()})` : thing; };
  const flat = join(resolve(arg.out), 'flat.png'), judges = [], refused = [];
  mkdirSync(resolve(arg.out), { recursive: true });
  execFileSync('magick', ['-size', '1200x750', 'gradient:#6a6258-#3c3833', flat]);
  for (let n = 1; judges.length < Number(arg.judges); n++) {
    if (refused.length > 4) throw new Error(`Five judges were refused: ${refused.join('; ')}`);
    const dir = resolve(arg.out, `judge-${n}`), key = {}, sheets = [];
    mkdirSync(dir, { recursive: true });
    const pairs = shuffled([...things.map((thing) => ({ thing, sides: [arg.a, arg.b] })), ...shuffled(things).slice(0, 4).map((thing) => ({ thing, sides: [arg.a, 'flat'] }))]);
    pairs.forEach((p, i) => { const [left, right] = shuffled(p.sides); key[i + 1] = { thing: p.thing, left, right }; });
    for (let s = 0; s * 6 < pairs.length; s++) {
      const rows = Object.entries(key).slice(s * 6, s * 6 + 6), file = join(dir, `sheet-${s + 1}.jpg`), of = (thing, side) => side === 'flat' ? flat : join(folder, `${thing}.${side}.png`);
      execFileSync('magick', ['montage', ...rows.flatMap(([number, p]) => ['left', 'right'].flatMap((w) => ['-label', `${number} ${w}`, of(p.thing, p[w])])), '-tile', '4x3', '-geometry', '640x400+5+5', '-font', '/System/Library/Fonts/Helvetica.ttc', '-pointsize', '26', '-quality', '90', file]);
      sheets.push(file);
    }
    writeFileSync(join(dir, 'schema.json'), JSON.stringify(SCHEMA));
    const brief = `You judge materials for a photoreal night-time game set in an old, wet, crowded city. You did not make any of this.
Attached are ${sheets.length} sheets with ${pairs.length} numbered pairs. Each pair shows the same wall or floor under the same lamps, made in two ways, marked left and right.
For every pair, say which one looks more like a photograph of the real material named below: its texture, wear, relief and how light falls on it. If both are weak, still choose the better. Under "why", at most 10 words.
${Object.entries(key).map(([number, p]) => `${number}: ${kind(p.thing)}, seen from ${p.thing.split('.')[1]} m`).join('\n')}
Answer only with the JSON asked for. Look at the pictures only: run no commands.`;
    const answer = join(dir, 'answer.json');
    console.log(`judge ${n} looks at ${pairs.length} pairs`);
    await new Promise((done) => { const run = spawn('codex', ['exec', '-s', 'read-only', '--ephemeral', '--ignore-rules', '--skip-git-repo-check', '-C', dir, '--output-schema', 'schema.json', '-o', answer, ...sheets.flatMap((f) => ['-i', f]), '--', brief], { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] }); run.on('close', done); run.on('error', done); });
    let answers = [];
    try { answers = JSON.parse(readFileSync(answer, 'utf8')).pairs; } catch { /* no answer: refused below */ }
    writeFileSync(join(resolve(arg.out), `key-${n}.json`), JSON.stringify(key));
    const read = choices(answers, key);
    if (read.refused) { refused.push(read.refused); console.log(`  judge ${n} is not used: ${read.refused}`); continue; }
    judges.push({ ...read, why: Object.fromEntries(Object.entries(key).filter(([, p]) => p.left !== 'flat' && p.right !== 'flat').map(([number, p]) => [p.thing, answers.find((a) => String(a.pair) === number).why])) });
  }
  const votes = Object.fromEntries(things.map((t) => [t, judges.filter((j) => j.chosen[t] === arg.a).length]));
  writeFileSync(join(arg.out, 'votes.json'), JSON.stringify({ for: arg.a, against: arg.b, judges: judges.length, votes, refused, why: judges.map((j) => j.why) }, null, 1));
  for (const t of things) console.log(`${t.padEnd(24)} ${votes[t]} of ${judges.length} prefer ${arg.a}${votes[t] < judges.length ? `   <- ${judges.filter((j) => j.chosen[t] !== arg.a).map((j) => j.why[t]).join(' | ')}` : ''}`);
  console.log(`${things.filter((t) => votes[t] === judges.length).length} of ${things.length} are preferred by all ${judges.length}`);
}
if (process.argv[1] === import.meta.filename) await main();
