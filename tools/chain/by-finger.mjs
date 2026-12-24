// A whole mission on an upright phone, from the save the clean run left after the one before it (tools/chain/kept): tools/walks/the-chain.mjs, whose every press is a finger on the page, on the ways too.
//   export const { save, url, brings, touch, size, parts } = await onGlass('m3');   export default parts;
// It needs a build with the hands in it, as walk.yml makes one: node tools/walk-there.mjs mission-3-touch
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { UPRIGHT, byFinger } from '../zone/by-finger.mjs';

/** `from`: opened in that beat of it (src/zone/stories/from.ts), for a mission too long for one machine */
export async function onGlass(id, size = UPRIGHT, from = null) {
  process.env.MISSION = id; process.env.COMMIT ||= 'this one';
  // (only for whoever plays it: a list of all walks must write nothing)
  if (/walk[\w-]*\.mjs$/.test(process.argv[1] ?? '')) copyFileSync(/* (what the clean run left, or while it hasn't come so far a made one) */ ['kept', 'made'].map((x) => join(import.meta.dirname, `${x}/m${Number(id.slice(1)) - 1}.json`)).find(existsSync), join(import.meta.dirname, '../saves/left.json'));
  const { save, url: whole, brings, default: parts } = await import('../walks/the-chain.mjs'), url = from ? `${whole}&from=${from}` : whole;
  const all = byFinger(parts, { gentle: true }), [name, secs, play] = all.at(-1);
  // (played here with pictures, tools/walk.mjs has none: one every six seconds, whatever is done just then)
  all[all.length - 1] = [name, secs, async (w) => {
    let was = Date.now(), n = 0; const wait = w.wait, seen = w.shot && Object.create(w, { wait: { value: async (ms) => { if (Date.now() - was > 6000) { was = Date.now(); await w.shot(`${id} ${++n}`); } await wait(ms); } } });
    await play(seen ?? w); const missed = await w.p.evaluate(() => window.missedByFinger ?? {}); /* (one press may come a moment after its button has gone, as a person's does: more than three of a kind are a button nobody can press) */ w.check('the presses of the beats find their places on the glass', Object.values(missed).every((x) => x <= 3), `${JSON.stringify(missed)} ${await w.p.evaluate(() => (window.missedAt ?? []).slice(0, 12).join('; ')).catch(() => '')}`);
  }];
  return { save, url, brings, touch: true, size, parts: all };
}
