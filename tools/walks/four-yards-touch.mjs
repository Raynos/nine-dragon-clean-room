// The four small yards by fingers on an upright phone: in at the way in by the thumb on the stick, and each one's job done, taken and handed over by a tap on the word that the screen shows.
// (Their walks by keys: painters-yard, ice-yard, sign-yard, bell-round.)
export const touch = true, save = 'after-mission-6', as = { level: 16, coins: 60 }, size = { width: 390, height: 844 };
export const reads = [['src/districts/bell-round/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const STICK = [86, 640], S = 0, E = Math.PI / 2;
/** where a word stands on the screen: the middle of the smallest thing that says it */
const word = (w, says) => w.p.evaluate((says) => { const all = [...document.querySelectorAll('body *')].filter((e) => (e.textContent ?? '').trim().includes(says)).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height && r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight).sort((a, b) => a.width * a.height - b.width * b.height)[0]; return all ? [all.x + all.width / 2, all.y + all.height / 2] : null; }, says);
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
  yard('painters', 'low-road-east/stop', 64.1, [119.6, 38.6], S, [[113.6, 33], [109, 31], [105, 25.6], [100.4, 20], [96.2, 14.2]], 'Take the pot of red', [[88, 20.8], [81.9, 20.6]], 'Give her the red'),
  yard('ice', 'low-road-east/stop', 64.1, [46.6, 91], S, [[46.6, 95], [42, 101]], 'Take the block of ice', [[49.4, 102], [50.4, 110], [48, 118], [49.4, 127], [55, 133.6], [61.4, 137.6], [66.6, 141], [68.6, 147], [72.5, 152.2]], 'Give him the ice'),
  yard('signs', 'drowned-market/stop', 64.1, [176, 187], S, [[176, 195], [172.8, 199.3]], 'Take the red tube', [[177.6, 200.2], [181.4, 205]], 'Give him the tube'),
  yard('bells', 'kite-roofs/stop', 395.1, [203, -133], E, [[205.6, -133], [209, -134.6], [208.8, -145], [210.5, -150.5], [210.9, -156.4]], 'Take the bar of tin', [[213.5, -158.8], [218, -160.9], [226, -161.4], [230.6, -161.8], [231.6, -156.4], [241, -155.6], [248.6, -153.4], [247.6, -141], [243, -138], [240.5, -134], [239, -118.5], [234, -114.8], [231.6, -112], [232.6, -110.2]], 'Give him the tin'),
];
