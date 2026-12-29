// node tools/v3/journey-line.mjs fresh-run earned-7 earned-8 ...
// The first segment starts empty. Each subsequent page reopens the exact
// saved strings written by the previous one. A joined line can still contain
// defeats and retries. Report these even when the character reached the end.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { continuation, inspectRecord } from './journey-resume.mjs';

export function line(parts) {
  return joinPages(parts);
}

// --interruptions is a failure report. Include the frames and losses
// from a stopped page only when the next page uses its exact handoff.
export function interruptions(parts) {
  const stops = [], transitions = [];
  const result = joinPages(parts, stops, transitions);
  return { ...result, stops, transitions, reachedEnding: result.complete,
    complete: !stops.length && !transitions.length && result.complete };
}

function joinPages(parts, stops, transitions) {
  let prior, through = 0, frames = 0, chosen;
  const losses = [], falls = [], lost = [], pages = [];
  if (!parts.length) throw Error('Missing initial page');
  for (const { run, continued, handoffs } of parts) {
    const after = run.after ?? 0;
    if (after !== through || !isDeepStrictEqual(continued, prior))
      throw Error('Different save at join after M' + through);
    if (!(run.frame > 0) || !(run.through > through) || handoffs.length !== run.reached - through)
      throw Error('An unfinished segment after M' + through);
    if (run.through !== run.reached) {
      if (!stops || !prior || !Number.isInteger(run.reached) || !Number.isInteger(run.through) ||
          run.reached >= run.through || run.through > 20 || pages.length + 1 === parts.length ||
          run.saved.some(id => /^m\d+$/.test(id) && Number(id.slice(1)) > run.reached))
        throw Error('An unfinished segment after M' + through);
      stops.push({ page: pages.length + 1, after, requested: run.through, reached: run.reached, frames: run.frame });
    }
    for (const file of handoffs) {
      const interior = transitions && through + 1 < run.reached;
      const { n, expected, active } = interior ? inspectRecord(file) : continuation(file);
      if (n !== through + 1 || !run.saved.includes('m' + n) || !(file.player.played > (prior?.player.played ?? 0)))
        throw Error('Wrong handoff after M' + through);
      if (active) transitions.push({ page: pages.length + 1, mission: n, beat: active });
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
  const failed = process.argv[2] === '--interruptions';
  const result = (failed ? interruptions : line)(process.argv.slice(failed ? 3 : 2).map(read));
  console.log(JSON.stringify(result, null, 2));
  if (!result.complete || result.falls.length || result.lost.length || result.losses.length) process.exitCode = 1;
}
