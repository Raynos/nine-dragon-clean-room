// Prepare this walk in a disposable copy. Run one or more consecutive
// missions from a normal handoff without loading a manufactured save.
// NINE_SAVE=run-1/m6.json NINE_EVIDENCE=run-7 node tools/walk.mjs earned site
// NINE_TO defaults to the next mission. For M20 also set WAY=cut|turn|hand.
import { readFileSync } from 'node:fs';
import { HANDS_OF } from '../chain/missions.mjs';
import { journey } from '../v3/journey.mjs';
import { continuation, init } from '../v3/journey-resume.mjs';

export const brings = Array.from({ length: 20 }, (_, i) => HANDS_OF['m' + (i + 1)][0]);
export const size = { width: 1440, height: 900 };
export const url = '';
const { NINE_SAVE, NINE_EVIDENCE, NINE_TO, WAY } = process.env;
const previous = NINE_SAVE && continuation(JSON.parse(readFileSync(NINE_SAVE, 'utf8')));
export const first = previous && init(previous.kept);

async function next(w) {
  if (!previous || !NINE_EVIDENCE) throw Error('Specify NINE_SAVE and a fresh NINE_EVIDENCE folder');
  const through = Number(NINE_TO ?? previous.n + 1);
  await journey(w, brings, { previous, through, way: through === 20 ? WAY : undefined });
}

export default [['Continue the earned campaign', 7200, next]];
