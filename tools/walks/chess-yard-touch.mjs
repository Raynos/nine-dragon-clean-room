// The chess yard by the thumb on an upright phone: in from the painters' yard, under the lanterns and round the board, to the stone tables, up the lane as far as the gang leaves him, and back. (By keys: chess-yard.)
export const touch = true, save = 'after-mission-6', as = { level: 16, coins: 60 }, size = { width: 390, height: 844 }, opens = ['chess-yard'];
const STICK = [86, 640], N = Math.PI, Y = 64.1;
/** by the thumb to a place; the lens turns as the other thumb would drag it. False if he stood still on the way */
async function goes(w, x, z, near = .7, secs = 16) {
  const end = Date.now() + secs * 1000; let v = await w.is(), down = false;
  while (Date.now() < end && Math.hypot(v.x - x, v.z - z) > near) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-.35, Math.min(.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 50 * Math.sin(off), STICK[1] - 50 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); return Math.hypot(v.x - x, v.z - z) <= near + .3;
}
async function way(w, what, y, corners) {
  for (const [i, [x, z]] of corners.entries()) if (!(await goes(w, x, z))) { const v = await w.is(); return w.check(what, false, `corner ${i + 1} of ${corners.length}, meant ${x}, ${z}; ${w.text(v)}`); }
  const v = await w.is(); return w.check(what, Math.abs(v.y - y) < .6 && v.hp > 0, w.text(v));
}
export default [
  ['board', 240, async (w) => {
    if (!(await w.arrives('low-road-east/stop'))) return; await w.put([87, Y, 6], N, 1500);
    await way(w, 'from the painters over the board, along its river and round it', Y, [[86.6, -.8], [86.2, -5], [82, -9.6], [77, -9.6], [76.4, -14.6], [84.6, -15.4], [86, -11], [88.4, -4]]);
    await way(w, 'past the mender to the stone tables and round them', Y, [[84.6, -15.4], [78, -14.6], [71.5, -15.4], [62.6, -17], [60.4, -16.4], [60.6, -13], [56, -13.2]]);
    await way(w, 'and back to the painters', Y, [[60.6, -13], [62.6, -17], [71.5, -15.4], [78, -14.6], [84.6, -15.4], [86, -11], [86.2, -5], [87, 4]]);
  }],
  ['lane', 120, async (w) => { await w.arrives('low-road-east/stop'); await w.put([62.6, Y, -17], N, 1500); await way(w, 'up the lane to where the copper cutters can be seen', Y, [[62.6, -24.6], [62.8, -30]]); await way(w, 'and back', Y, [[62.6, -24.6], [62.6, -17]]); }],
];
