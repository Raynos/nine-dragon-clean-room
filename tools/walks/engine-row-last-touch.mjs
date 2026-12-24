// The last street under the tower by fingers on an upright phone: over the rock, through the gap in the board wall, up to the north end and back out. (By keys: engine-row-last.)
export const opens = ['engine-row-last'];
export const touch = true, save = 'after-mission-6', as = { level: 20, coins: 300 }, size = { width: 390, height: 844 };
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
const Y = 400.08, WAY = [[-196, -161.8], [-188.6, -163.6], [-186.5, -164.6, .4], [-186.5, -167.6, .4], [-186.7, -174], [-187.15, -181], [-187.7, -187], [-188.2, -191.7], [-188, -196.2]];
export default [['street', 260, async (w) => { if (!(await w.arrives('last-stair/shelf'))) return; await w.wait(2500); await way(w, 'by the thumb over the rock and up the whole street', [[-203, -166], ...WAY], Y); await way(w, 'and back out on to the rock', [...WAY].reverse(), Y); }]];
