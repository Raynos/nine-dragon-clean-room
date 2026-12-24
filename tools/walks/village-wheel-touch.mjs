// The Hanging Village's great wheel by fingers on an upright phone: along the first row to the basket, up to the lip, over the planks and back down. (By keys: village-wheel.)
export const touch = true, save = 'after-mission-6', as = { level: 14, coins: 300 }, size = { width: 390, height: 844 }, sets = [['src/districts/village-wheel/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const STICK = [86, 640];
/** by the thumb to a place; the lens turns as the other thumb would drag it. `leaves`: the thumb lets go as soon as this is so */
async function goes(w, x, z, near = .5, secs = 14, leaves = () => false) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near && !leaves(v)) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
async function way(w, what, line, Y) {
  for (const [i, [x, z, near = .7]] of line.entries()) { const v = await goes(w, x, z, near); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - Y) > .8) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x}, ${Y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
const LOW = 333.47, HIGH = 400.11, ROW = [[-174.6, -122], [-174.4, -116], [-174.4, -110], [-174.9, -104], [-175.3, -98.6, .5], [-176.7, -94, .5], [-177.4, -91, .4]], LIP = [[-177.6, -91, .4], [-181.4, -90.2], [-184.6, -89.2], [-189.6, -88.8]];
/** he waits for the basket, steps in, and it goes with his thumb off the glass */
async function rides(w, up) {
  await w.wait(9000); await goes(w, -174.3, -91, .4, 8); const v = await w.until((q) => (up ? q.y > HIGH - .3 : q.y < LOW + .5), 60); await w.wait(1400); return w.check(up ? 'the basket takes him up' : 'the basket takes him down', Math.abs(v.y - (up ? HIGH : LOW)) < .6, w.text(v));
}
export default [
  ['up', 260, async (w) => { if (!(await w.arrives('hanging-village/stop'))) return; if (await way(w, 'by the thumb along the first row to its end', ROW, LOW) && await rides(w, true)) await way(w, 'and out over the planks', LIP, HIGH); }],
  ['down', 220, async (w) => { await w.put([-189.6, HIGH, -88.8], Math.PI / 2, 1200); if (await way(w, 'back to the basket', [...LIP].reverse(), HIGH) && await rides(w, false)) await way(w, 'and along the row', [...ROW].reverse(), LOW); }],
];
