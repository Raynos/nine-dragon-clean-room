// The wheel makers' street by fingers on an upright phone: from the great wheel's planks up the street to the last stair and back, and down to the lower walk. (By keys: wheel-makers.)
import { DOWN, IN, UP } from './wheel-makers.mjs';
export const touch = true, save = 'after-mission-6', as = { level: 18, coins: 300 }, size = { width: 390, height: 844 };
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
async function way(w, what, line) {
  for (const [i, [x, z, y, near = .7]] of line.entries()) { const v = await goes(w, x, z, near); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > .8) return w.check(`${what}: corner ${i + 1} of ${line.length}`, false, `meant ${x}, ${y}, ${z}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
}
export default [
  ['through', 260, async (w) => { if (!(await w.arrives('hanging-village/stop'))) return; await w.put([-189.6, 400.11, -88.8], Math.PI / 2, 2500); if (await way(w, 'by the thumb over the planks into the street and to the last stair', [...IN, ...UP])) await way(w, 'and all the way back', [...IN, ...UP].reverse()); }],
  ['lower', 200, async (w) => { await w.put([-184.4, 400.13, -117], Math.PI, 1500); if (await way(w, 'down the stair to the lower walk and to its end', DOWN)) await way(w, 'and up again', [...DOWN].reverse()); }],
];
