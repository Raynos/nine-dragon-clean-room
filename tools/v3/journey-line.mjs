// node tools/v3/journey-line.mjs fresh-run earned-7 earned-8 ...
// The first segment starts empty. Each subsequent page reopens the exact
// saved strings written by the previous one. A joined line can still contain
// defeats and retries. Report these even when the character reached the end.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { continuation } from './journey-resume.mjs';

export function line(parts) {
  let prior, through = 0, frames = 0, chosen;
  const losses = [], falls = [], lost = [], pages = [];
  if (!parts.length) throw Error('Missing initial page');
  for (const { run, continued, handoffs } of parts) {
    const after = run.after ?? 0;
    if (after !== through || !isDeepStrictEqual(continued, prior))
      throw Error('Different save at join after M' + through);
    if (run.through !== run.reached || !(run.frame > 0) || !(run.through > through) ||
        handoffs.length !== run.through - through) throw Error('An unfinished segment after M' + through);
    for (const file of handoffs) {
      const { n, expected } = continuation(file);
      if (n !== through + 1 || !run.saved.includes('m' + n) || !(file.player.played > (prior?.player.played ?? 0)))
        throw Error('Wrong handoff after M' + through);
      through = n;
      prior = file;
      if (n === 20) {
        chosen = expected.chose['m20.zhen'];
        if (!['cut', 'turn', 'hand'].includes(chosen) || run.chosen !== chosen || run.way !== chosen)
          throw Error('Final choice disagrees with saved journal');
      }
    }
    frames += run.frame;
    pages.push({ after, through, frames: run.frame, ...prior.player });
    for (const e of run.events) {
      if (e.down || e.dead) losses.push({ after, ...e });
      if (e.cause === 'lost') lost.push({ after, ...e });
    }
    for (const e of run.falls) if (e.how !== 'scene') falls.push({ after, ...e });
  }
  return { through, complete: through === 20, chosen, frames, pages, losses, lost, falls };
}

function read(folder) {
  const get = name => JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8'));
  const run = get('journey'), continued = run.after ? get('continued') : undefined;
  const handoffs = [];
  for (let n = (run.after ?? 0) + 1; n <= run.reached; n++) handoffs.push(get('m' + n));
  return { run, continued, handoffs };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = line(process.argv.slice(2).map(read));
  console.log(JSON.stringify(result, null, 2));
  if (!result.complete || result.falls.length || result.lost.length || result.losses.length) process.exitCode = 1;
}
