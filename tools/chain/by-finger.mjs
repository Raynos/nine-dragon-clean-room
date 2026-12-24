// A whole mission on an upright phone, from the save the clean run left after the one before it (tools/chain/kept): tools/walks/the-chain.mjs, whose every press is a finger on the page, on the ways too.
//   export const { save, url, brings, touch, size, parts } = await onGlass('m3');   export default parts;
// It needs a build with the hands in it, as walk.yml makes one: node tools/walk-there.mjs mission-3-touch
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { UPRIGHT, byFinger } from '../zone/by-finger.mjs';

export async function onGlass(id, size = UPRIGHT) {
  process.env.MISSION = id; process.env.COMMIT ||= 'this one';
  // (only for whoever plays it: a list of all walks must write nothing)
  if (/walk[\w-]*\.mjs$/.test(process.argv[1] ?? '')) copyFileSync(join(import.meta.dirname, `kept/m${Number(id.slice(1)) - 1}.json`), join(import.meta.dirname, '../saves/left.json'));
  const { save, url, brings, default: parts } = await import('../walks/the-chain.mjs');
  return { save, url, brings, touch: true, size, parts: byFinger(parts, { gentle: true }) };
}
