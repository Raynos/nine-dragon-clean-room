#!/usr/bin/env node
// Can a newcomer tell an open door from a shut one? The doorways and shop fronts of the parts page (row L24b).
//   node tools/look/judge/doorways.mjs --at http://localhost:<port>/parts/ --out <folder> --session <a browser of your own> [--newcomers 3] [--lying]
//
// Eight doors and four shop fronts, near and far, from the left, the right and in front, in an order of its own for every
// newcomer: a fresh Codex process told only that this is a game it has never played. --lying is the set known to be bad: four of the
// twelve are drawn the wrong way round, so a run that reads them all "rightly" is not looking.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { read } from './doors.mjs';

/** [seed, open, metres off, metres along] : one door alone on the page, so that no neighbour gives it away */
const DOORS = [[1, true, 5, -3], [2, false, 5, 0], [3, true, 9, 4], [4, false, 6, 3.5], [5, false, 9, -4], [6, true, 6, 0], [7, false, 5, -3.5], [8, true, 9, -3]];
const FRONTS = [[1, true, 8, 4], [2, false, 7, 0], [3, false, 9, -5], [4, true, 7, -3]];
const LYING = [1, 4, 9, 11];

const SCHEMA = { type: 'object', additionalProperties: false, required: ['pictures'], properties: { pictures: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['picture', 'canGoIn', 'why'],
  properties: { picture: { type: 'integer' }, canGoIn: { type: 'boolean' }, why: { type: 'string' } } } } } };
const BRIEF = 'The attached sheet has 12 numbered pictures from a game you have never played. In each, look at the door or shop front in the middle of the picture. Going only by what you see, would you expect that you could walk in there right now, or go up to its counter and be served? Give true or false for each, and why in a few words. Do not read any files.';

async function main() {
  const { values: arg } = parseArgs({ options: { at: { type: 'string' }, out: { type: 'string' }, newcomers: { type: 'string', default: '3' }, session: { type: 'string' }, lying: { type: 'boolean', default: false } } });
  if (!arg.at || !arg.out || !arg.session) { console.error('usage: node tools/look/judge/doorways.mjs --at http://localhost:<port>/parts/ --out <folder> --session <a browser name of your own> [--lying]'); process.exit(2); }
  const out = resolve(arg.out), ab = (...a) => execFileSync('agent-browser', ['--session', arg.session, ...a], { encoding: 'utf8', timeout: 180000 }), all = [...DOORS.map((d) => ['doors', ...d]), ...FRONTS.map((d) => ['fronts', ...d])];
  mkdirSync(out, { recursive: true }); ab('set', 'viewport', '1280', '800');
  for (const [i, [show, seed, open, off, along]] of all.entries()) {
    const drawn = arg.lying && LYING.includes(i) ? !open : open;
    // (somebody saving a file reloads the page under it: then once more)
    for (let go = 0, held = false; !held; go++) try {
      ab('open', `${arg.at}?still&ratio=1&show=${show}&n=1&from=${seed}&set=${drawn ? 'open' : 'shut'}`);
      for (let k = 0; !/yes/.test(ab('eval', 'document.body.dataset.ready')); k++) { if (k > 90) throw new Error('the page did not open'); await new Promise((r) => setTimeout(r, 1000)); }
      held = true; ab('eval',`document.querySelectorAll('body > :not(canvas)').forEach((e) => { if (!e.querySelector('canvas')) e.style.visibility = 'hidden'; }); window.__camera.hold(${JSON.stringify({ eye: [along, 1.62, off], at: [0, 1.4, 0], fov: 48 })}).then(() => 'held')`);
    } catch (e) { held = false; if (go > 3) throw e; }
    ab('screenshot', join(out, `door-${i}.png`));
  }
  ab('open', 'about:blank'); // (an open page holds gigabytes)
  let sum = 0;
  for (let n = 1; n <= Number(arg.newcomers); n++) {
    const dir = join(out, `newcomer-${n}`), order = all.map((_, i) => i).sort(() => Math.random() - .5), key = Object.fromEntries(order.map((d, i) => [i + 1, all[d][2]])), sheet = join(dir, 'sheet.jpg'), answer = join(dir, 'answer.json');
    mkdirSync(dir, { recursive: true });
    execFileSync('magick', ['montage', ...order.flatMap((d, i) => ['-label', `${i + 1}`, join(out, `door-${d}.png`)]), '-tile', '3x4', '-geometry', '800x500+5+5', '-font', '/System/Library/Fonts/Helvetica.ttc', '-pointsize', '26', '-quality', '90', sheet]);
    writeFileSync(join(dir, 'schema.json'), JSON.stringify(SCHEMA));
    await new Promise((done, fail) => { const run = spawn('codex', ['exec', '-s', 'read-only', '--ephemeral', '--ignore-rules', '--skip-git-repo-check', '-C', dir, '--output-schema', 'schema.json', '-o', answer, '-i', sheet, '--', BRIEF], { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] }); run.on('close', done); run.on('error', fail); });
    const said = JSON.parse(readFileSync(answer, 'utf8')).pictures, got = read(said, key); sum += got.right;
    console.log(`newcomer ${n}: ${got.right} of 12 right${got.wrong.map((w) => `\n   ${w} is ${key[w] ? 'open' : 'shut'} (door-${order[Number(w) - 1]}), and they said: ${said.find((a) => String(a.picture) === w)?.why}`).join('')}`);
  }
  console.log(`${sum} of ${12 * Number(arg.newcomers)} read rightly${arg.lying ? ' (four of the twelve are drawn the wrong way round: about 24 of 36 is what looking gives)' : ''}`);
}
if (process.argv[1] === import.meta.filename) await main();
