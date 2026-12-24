// The Foundry workers' homes by fingers on an upright phone: from the lift's foot between the canteen's tables, down the lane and over the square to the iron gate, back by the lane behind, and a shift
// that changes round him. (By keys: foundry-homes.)
export const touch = true, save = 'after-mission-6', as = { level: 12, coins: 300 }, size = { width: 390, height: 844 };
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
const Y = 64;
export default [
  ['there', 200, async (w) => {
    if (!(await w.arrives('foundry-homes/stop'))) return; await w.put([-171.4, Y, 95.4], 0, 1500);
    if (!(await way(w, 'by the thumb from the lift\'s foot past the canteen', [[-171.4, 98.6, .5], [-170.6, 101.4, .5], [-165.6, 104.6], [-164, 116], [-164, 126], [-164.8, 139.6]], Y))) return;
    await way(w, 'down the lane and over the square to the gate', [[-169.8, 146.6], [-170, 156], [-160, 156.7], [-150, 157], [-143, 156.9], [-137.6, 158.6], [-131.2, 161.2], [-129.2, 164.4]], Y);
  }],
  ['back', 160, async (w) => { await w.put([-129.2, Y, 164.4], Math.PI, 1200); await way(w, 'and back by the lane behind to the tables', [[-131, 169.6], [-143, 170.3], [-155, 170.2], [-164.6, 169.6], [-166.2, 162.4], [-168.6, 157], [-170, 147]], Y); }],
  ['shift', 200, async (w) => { await w.put([-150, Y, 156.9], Math.PI / 2, 1000); await w.wait(75_000); const v = await w.is(); w.check('the shift has gone round him', Math.abs(v.y - Y) < .8 && Math.hypot(v.x + 150, v.z - 156.9) < 1.5 && v.hp > 0, w.text(v)); await way(w, 'and he walks on', [[-160, 156.7], [-169.6, 156.6]], Y); }],
];
