#!/usr/bin/env node
// Three fresh judges score frames against the approved pictures (row L1).
//   node tools/look/judge/ask.mjs --set today=<folder> [--set new=<folder>] --out <folder> [--judges 3]
//
// Each judge is a new Codex process that sees only sheets: the approved picture, and under it the frames, lettered in an
// order of that judge's own, with one frame of the rejected grey city hidden among them. Nobody is told which is which.
// Each of a picture's five things gets 0 to 4 (missing, wrong, plainly a game, same at a glance, same): 20 is full marks.
// A judge who gives the rejected frames more than a quarter of the marks is thrown out and replaced.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

export const TOO_KIND = 5; // of 20

/** From one judge's marks and that judge's key: each set's marks out of 20 for each picture, or why the judge is not used. */
export function open(marks, key) {
  const by = {};
  for (const { picture, frame, marks: five } of marks) {
    const set = key[picture]?.[frame];
    if (!set || five.length !== 5 || five.some((m) => !Number.isInteger(m) || m < 0 || m > 4)) return { refused: `marks that make no sense for ${picture} ${frame}` };
    (by[set] ??= {})[picture] = five;
  }
  for (const [picture, letters] of Object.entries(key)) for (const set of Object.values(letters)) if (!by[set]?.[picture]) return { refused: `no marks for ${picture}` };
  const total = (five) => five.reduce((a, b) => a + b, 0), bad = Object.values(by.bad).map(total), mean = bad.reduce((a, b) => a + b, 0) / bad.length;
  if (mean > TOO_KIND) return { refused: `gave the rejected city ${mean.toFixed(1)} of 20` };
  return { by, bad: mean };
}

/** The middle judge's total for every set and picture. */
export function middle(judges, set, picture) {
  const totals = judges.map((j) => j.by[set][picture].reduce((a, b) => a + b, 0)).sort((a, b) => a - b);
  return totals[Math.floor(totals.length / 2)];
}

const SCHEMA = { type: 'object', additionalProperties: false, required: ['frames'], properties: { frames: { type: 'array', items: { type: 'object', additionalProperties: false,
  required: ['picture', 'frame', 'marks', 'worst'], properties: { picture: { type: 'string' }, frame: { type: 'string' }, marks: { type: 'array', items: { type: 'integer' } }, worst: { type: 'string' } } } } } };

const brief = (pictures) => `You are a strict art director for a photoreal film-like game. You did not make any of this work.
Attached are ${pictures.length} sheets, in this order: ${pictures.map((p) => p.id).join(', ')}. On each sheet the big picture at the top is the approved TARGET. The lettered frames under it are screenshots that try to reach it.
For every lettered frame on every sheet, give five marks, one for each of that sheet's five things, in the order listed:
0 = missing, 1 = there but wrong, 2 = there but plainly a video game, 3 = the same at a glance, 4 = the same.
Judge how close the frame comes to the target on that thing, in shape, material and light. Do not reward effort. Untextured or cartoon-like work gets 0 or 1. Different frames may show different places: judge what is on screen.
Under "worst", say in at most 15 words what gives the frame away most.
${pictures.map((p) => `Sheet ${p.id}: ${p.things.map((t, i) => `(${i + 1}) ${t}`).join('; ')}`).join('\n')}
Answer only with the JSON asked for. Look at the pictures only: run no commands.`;

function shuffled(list) { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }

async function main() {
  const { values: arg } = parseArgs({ options: { set: { type: 'string', multiple: true, default: [] }, out: { type: 'string' }, judges: { type: 'string', default: '3' }, model: { type: 'string' } } });
  if (!arg.set.length || !arg.out) { console.error('usage: node tools/look/judge/ask.mjs --set name=<folder> --out <folder>'); process.exit(2); }
  const root = resolve(import.meta.dirname, '../../..'), sheet = JSON.parse(readFileSync(join(import.meta.dirname, 'pictures.json'), 'utf8'));
  const sets = Object.fromEntries(arg.set.map((s) => { const i = s.indexOf('='); return [s.slice(0, i), resolve(s.slice(i + 1))]; }));
  if (sets.bad) throw new Error('"bad" is the name of the rejected frames');
  const find = (folder, id) => ['png', 'jpg'].map((e) => join(folder, `${id}.${e}`)).find(existsSync);
  const pictures = sheet.pictures.filter((p) => Object.values(sets).every((folder) => find(folder, p.id)));
  if (!pictures.length) throw new Error('no picture has a frame in every set');
  const judges = [], refused = [];
  for (let n = 1; judges.length < Number(arg.judges); n++) {
    if (refused.length > 4) throw new Error(`Five judges were refused: ${refused.join('; ')}`);
    const dir = resolve(arg.out, `judge-${n}`), key = {};
    mkdirSync(dir, { recursive: true });
    for (const p of pictures) {
      const names = shuffled(['bad', ...Object.keys(sets)]);
      key[p.id] = Object.fromEntries(names.map((name, i) => ['KMPRTW'[i], name]));
      const frames = names.map((name) => name === 'bad' ? join(root, sheet.badFolder, p.bad) : find(sets[name], p.id));
      const cell = Math.floor(1600 / names.length);
      execFileSync('magick', ['(', join(root, sheet.folder, p.file), '-resize', '1600x', ')',
        '(', ...frames.flatMap((f, i) => ['(', f, '-resize', `${cell}x${Math.round(cell * 0.625)}^`, '-gravity', 'center', '-extent', `${cell}x${Math.round(cell * 0.625)}`,
          '-gravity', 'NorthWest', '-fill', 'white', '-undercolor', 'black', '-font', '/System/Library/Fonts/Helvetica.ttc', '-pointsize', '34', '-annotate', '+8+8', ` ${'KMPRTW'[i]} `, ')']), '+append', ')',
        '-append', '-strip', '-quality', '88', join(dir, `${p.id}.jpg`)]);
    }
    writeFileSync(join(dir, 'schema.json'), JSON.stringify(SCHEMA));
    const answer = join(dir, 'answer.json');
    console.log(`judge ${n} looks at ${pictures.length} sheets`);
    await new Promise((done) => { const run = spawn('codex', ['exec', '-s', 'read-only', '--ephemeral', '--ignore-rules', '--skip-git-repo-check', '-C', dir, ...(arg.model ? ['-m', arg.model] : []),
      '--output-schema', 'schema.json', '-o', answer, ...pictures.flatMap((p) => ['-i', join(dir, `${p.id}.jpg`)]), '--', brief(pictures)], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] }); run.on('close', done); run.on('error', done); });
    let marks = [];
    try { marks = JSON.parse(readFileSync(answer, 'utf8')).frames; } catch { /* no answer: refused below */ }
    writeFileSync(join(resolve(arg.out), `key-${n}.json`), JSON.stringify(key));
    const read = open(marks, key);
    if (read.refused) { refused.push(read.refused); console.log(`  judge ${n} is not used: ${read.refused}`); continue; }
    judges.push({ ...read, n, worst: marks.map((m) => ({ set: key[m.picture][m.frame], picture: m.picture, worst: m.worst })) });
    console.log(`  judge ${n} gave the rejected city ${read.bad.toFixed(1)} of 20`);
  }
  const score = Object.fromEntries(Object.keys(sets).map((set) => [set, Object.fromEntries(pictures.map((p) => [p.id, middle(judges, set, p.id)]))]));
  writeFileSync(join(arg.out, 'scores.json'), JSON.stringify({ score, judges, refused }, null, 1));
  console.log(`\npicture  ${Object.keys(sets).map((s) => s.padStart(8)).join('')}   promised   (middle of ${judges.length} judges, out of 20)`);
  for (const p of pictures) console.log(`${p.id.padEnd(9)}${Object.keys(sets).map((s) => String(score[s][p.id]).padStart(8)).join('')}   ${String(p.promise).padStart(8)}`);
  for (const s of Object.keys(sets)) { const all = Object.values(score[s]); console.log(`${s}: ${(all.reduce((a, b) => a + b, 0) / all.length / 20 * 100).toFixed(0)}% of its pictures`); }
}
if (process.argv[1] === import.meta.filename) await main();
