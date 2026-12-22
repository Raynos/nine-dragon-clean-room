#!/usr/bin/env node
// Can a newcomer tell an open door from a shut one? (rows L24a and L24b)
//   node tools/look/judge/doors.mjs --at http://localhost:<port>/look/ --out <folder> [--newcomers 3]
//
// Photographs twelve doors and shop fronts of the test lane, near and far, from the left, the right and in front, in an
// order of its own for every newcomer. Each newcomer is a fresh Codex process that is told nothing about how the doors
// are made, only that this is a game it has never played.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const BAY = 4.4, HALF = 4.1;
/** [side of the lane, bay, open?, how far the eye stands off, how far along] */
const DOORS = [['l', 1, true, 5.5, -3.4], ['l', 8, true, 6, 4.2], ['r', 17, true, 6, 0], ['r', 6, true, 5.5, 5], ['l', 5, false, 5.5, 0], ['r', 21, false, 6, 4], ['r', 12, false, 6, -4], ['l', 16, false, 5.5, -3],
  ['l', 2, true, 6, 3], ['r', 20, true, 6, -5], ['l', 3, false, 6, 3.5], ['r', 19, false, 6, -4]];

/** Where to stand and look so that a door is in the middle of the picture. */
export function view([side, bay, , off, along]) {
  const front = [2, 3, 20, 19].includes(bay), local = (bay + .5) * BAY - (front ? 0 : .7);
  const z = side === 'l' ? 4 - local : 4 - 23 * BAY + local, x = side === 'l' ? -HALF : HALF, eye = [side === 'l' ? x + off : x - off, 1.62, z + along];
  return { eye, yaw: Math.atan2(eye[0] - x, eye[2] - z) * 180 / Math.PI, pitch: 0, fov: 48 };
}
/** How many of the twelve a newcomer read rightly, and which not. */
export function read(answers, key) {
  const wrong = Object.entries(key).filter(([n, open]) => answers.find((a) => String(a.picture) === n)?.canGoIn !== open).map(([n]) => n);
  return { right: Object.keys(key).length - wrong.length, wrong };
}

const SCHEMA = { type: 'object', additionalProperties: false, required: ['pictures'], properties: { pictures: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['picture', 'canGoIn', 'why'],
  properties: { picture: { type: 'integer' }, canGoIn: { type: 'boolean' }, why: { type: 'string' } } } } } };

async function main() {
  const { values: arg } = parseArgs({ options: { at: { type: 'string' }, out: { type: 'string' }, newcomers: { type: 'string', default: '3' }, session: { type: 'string' } } });
  if (!arg.at || !arg.out || !arg.session) { console.error('usage: node tools/look/judge/doors.mjs --at http://localhost:<port>/look/ --out <folder> --session <a browser name of your own>'); process.exit(2); }
  const out = resolve(arg.out), ab = (...a) => execFileSync('agent-browser', ['--session', arg.session, ...a], { encoding: 'utf8', timeout: 180000 });
  mkdirSync(out, { recursive: true });
  ab('set', 'viewport', '1280', '800'); ab('open', `${arg.at}?still&ratio=1&place=lane`);
  for (let i = 0; !/yes/.test(ab('eval', 'document.body.dataset.ready')); i++) { if (i > 90) throw new Error('the test ground did not open'); await new Promise((r) => setTimeout(r, 1000)); }
  DOORS.forEach((d, i) => { ab('eval', `window.__camera.hold(${JSON.stringify(view(d))}).then(() => 'held')`); ab('screenshot', join(out, `door-${i}.png`)); });
  ab('close'); // (an open page holds gigabytes)
  let all = 0;
  for (let n = 1; n <= Number(arg.newcomers); n++) {
    const dir = join(out, `newcomer-${n}`), order = DOORS.map((_, i) => i).sort(() => Math.random() - .5), key = Object.fromEntries(order.map((d, i) => [i + 1, DOORS[d][2]])), sheet = join(dir, 'sheet.jpg'), answer = join(dir, 'answer.json');
    mkdirSync(dir, { recursive: true });
    execFileSync('magick', ['montage', ...order.flatMap((d, i) => ['-label', `${i + 1}`, join(out, `door-${d}.png`)]), '-tile', '3x4', '-geometry', '800x500+5+5', '-font', '/System/Library/Fonts/Helvetica.ttc', '-pointsize', '26', '-quality', '90', sheet]);
    writeFileSync(join(dir, 'schema.json'), JSON.stringify(SCHEMA)); writeFileSync(join(dir, 'key.json'), JSON.stringify(key));
    const brief = 'The attached sheet has 12 numbered pictures from a game you have never played. In each, look at the door or shop front in the middle of the picture. Going only by what you see, would you expect that you could walk in there right now, or go up to its counter and be served? Give true or false for each, and why in at most 10 words. Answer only with the JSON asked for. Look at the picture only: run no commands.';
    await new Promise((done) => { const run = spawn('codex', ['exec', '-s', 'read-only', '--ephemeral', '--ignore-rules', '--skip-git-repo-check', '-C', dir, '--output-schema', 'schema.json', '-o', answer, '-i', sheet, '--', brief], { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] }); run.on('close', done); run.on('error', done); });
    const said = JSON.parse(readFileSync(answer, 'utf8')).pictures, got = read(said, key); all += got.right;
    console.log(`newcomer ${n}: ${got.right} of 12 right${got.wrong.map((w) => `\n   ${w} is ${key[w] ? 'open' : 'shut'} (door-${order[Number(w) - 1]}), and they said: ${said.find((a) => String(a.picture) === w)?.why}`).join('')}`);
  }
  console.log(`${all} of ${12 * Number(arg.newcomers)} read rightly`);
}
if (process.argv[1] === import.meta.filename) await main();
