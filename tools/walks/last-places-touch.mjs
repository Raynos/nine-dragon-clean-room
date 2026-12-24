// The washing-up under the Night Market and the rain garden by fingers on an upright phone: in by the thumb on the stick, and each one's job done, taken and handed over by a tap on the word that the screen shows.
// (Their walks by keys: under-market, rain-garden. The four small yards: four-yards-touch.)
export const touch = true, save = 'after-mission-6', as = { level: 16, coins: 60 }, size = { width: 390, height: 844 };
export const opens = ['under-market', 'rain-garden'], reads = [['src/districts/under-market/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true'], ['src/districts/rain-garden/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const STICK = [86, 640], S = 0, E = Math.PI / 2;
/** the box with these words, if nothing lies over it: its middle (as in rooms-seven.mjs) */
const word = (w, says) => w.p.evaluate((says) => { for (const e of document.querySelectorAll('.hint-box')) { const r = e.getBoundingClientRect(); if (!r.width || !e.textContent.includes(says)) continue; const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (top && (top === e || e.contains(top))) return [x, y]; } return null; }, says);
/** by the thumb to a place; the lens turns as the other thumb would drag it */
async function goes(w, x, z, near = .6, secs = 16) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
async function taps(w, says) { const v = await w.until((q) => (q.use ?? '').includes(says), 3), at = await word(w, says); if (w.check(`the screen says: ${says}`, (v.use ?? '').includes(says) && !!at, w.text(v))) { await w.tap(...at, 80); await w.wait(1800); } }
const yard = (id, stop, y, from, faces, take, takes, way, give) => [id, 240, async (w) => {
  if (!(await w.arrives(stop))) return; const had = await paid(w); await w.put([from[0], y, from[1]], faces, 1500);
  for (const [x, z] of take) await goes(w, x, z, .5); await taps(w, takes); for (const [x, z] of way.slice(0, -1)) await goes(w, x, z, .8); await goes(w, ...way.at(-1), .4); await taps(w, give); w.check('that is paid', (await paid(w)) > had, w.text(await w.is()));
}];
export default [
  yard('bowls', 'the-well/stop', 178.1, [12.6, 88.6], -E, [[10.6, 89.2], [6, 90.4], [-1, 90.4], [-7, 90], [-10.6, 90.1], [-16, 90.6], [-22, 91.6], [-22.8, 96], [-23.2, 101.6], [-23.2, 105.2], [-22.6, 109.3]], 'Take the pile of bowls', [[-22.5, 117.6], [-21, 122.3], [-16.4, 122.3], [-12.2, 121.4], [-11.2, 118.5]], 'Hand him the bowls'),
  yard('ladle', 'tea-terraces/stop', 395.15, [226.6, -58], S, [[228.6, -44.5], [230.7, -36], [232.2, -30], [233.6, -23], [233.4, -16], [234.7, -9.2], [235.6, -3.6], [239.2, .9]], 'Take the ladle', [[235.6, -3.6], [234.7, -9.2], [235.5, -12.9]], 'Ladle out some water'),
];
