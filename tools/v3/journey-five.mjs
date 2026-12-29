// node tools/v3/journey-five.mjs run-1 run-2 run-3 run-4 run-5
// The fall limit belongs to the entire set. Keep any defeat visible even if
// the ordinary in-game retry later earned the next handoff.
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { record } from './journey-save.mjs';

const handoffs = ['m1', 'm2-king', 'm2', 'm3', 'm4', 'm5', 'm6-one-stair', 'm6'];

export function cohort(runs) {
  if (runs.length !== 5) throw Error('Need five walks');
  const review = [];
  const notes = runs.map((r, i) => {
    if (runs.slice(0, i).some(old => isDeepStrictEqual(r, old))) throw Error('Duplicate walk ' + (i + 1));
    if ((r.after ?? 0) !== 0 || r.through !== 6 || r.reached !== 6 || r.left !== null ||
        !isDeepStrictEqual(r.saved, handoffs) || !r.frame || !r.counts.KeyW || !r.counts.KeyE)
      throw Error('Incomplete M1–6 walk ' + (i + 1));
    const losses = r.events.filter(e => e.down || e.dead);
    const lost = r.events.filter(e => e.cause === 'lost');
    const falls = r.falls.filter(e => e.how === 'fell').length;
    if (losses.length || lost.length || r.falls.some(e => e.how !== 'scene')) review.push(i + 1);
    return {
      run: i + 1, frames: r.frame, falls, detector: r.falls, losses, lost,
      keys: Object.keys(r.counts).sort(), peak: Math.max(...Object.values(r.peaks).map(e => e.total)),
    };
  });
  const falls = notes.reduce((n, run) => n + run.falls, 0);
  return { falls, withinLimit: falls <= 1, losses: notes.reduce((n, r) => n + r.losses.length, 0),
    lost: notes.reduce((n, r) => n + r.lost.length, 0), review, notes };
}

function read(folder) {
  const get = name => JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'));
  let previous = 0;
  for (const name of handoffs) {
    const expected = get(name);
    const got = record(expected.kept, Number(name[1]), name.includes('-') ? name.slice(3) : undefined);
    if (!got || !isDeepStrictEqual(got, expected) || !(got.player.played > previous))
      throw Error('Broken handoff ' + join(folder, name));
    previous = got.player.played;
  }
  return get('journey');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const roots = process.argv.slice(2).map(path => realpathSync(path));
  if (roots.length !== 5 || new Set(roots).size !== 5) throw Error('Use five separate folders');
  const answer = cohort(roots.map(read));
  console.log(JSON.stringify(answer, null, 2));
  if (!answer.withinLimit || answer.review.length) process.exitCode = 1;
}
