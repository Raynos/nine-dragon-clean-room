// The yard where the cut kites come down by fingers on an upright phone: from the ball court to the bridge's head, over the long bridge to the platform, and back to the yard. (By keys: kite-fall.)
export const touch = true, save = 'after-mission-6', as = { level: 17, coins: 300 }, size = { width: 390, height: 844 }, sets = [['src/districts/kite-fall/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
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
const Y = 330.1, WAY = [[181.4, -69], [183.6, -62], [189.6, -56.4], [196.6, -50], [200.9, -44], [201, -37], [201.6, -31], [202.9, -24], [203, -19], [204.6, -14], [207.6, -8], [209.4, 0], [213.6, 8.4], [215.7, 16.6], [216.6, 20.4], [218, 24.4], [219.6, 29], [220, 35]];
const span = (s) => [218.6 - .767 * s, 37.5 + .641 * s], BRIDGE = [span(3), span(12), span(22), span(32), span(41), span(48), [174.6, 70.6], [171.8, 68.4]];
export default [
  ['there', 260, async (w) => {
    await w.arrives('goodnight-bridge/stop'); await w.put([184.6, Y, -76.6], w.SOUTH, 9000); await way(w, 'by the thumb from the ball court through the yard', [[181.3, -73.9, .5], ...WAY.slice(0, 14)], Y);
  }],
  ['bridge', 260, async (w) => { await w.put([219.4, Y, 36.8], w.WEST, 1500); await way(w, 'over the long bridge to the platform', BRIDGE, Y); await way(w, 'and back over it', [...BRIDGE].reverse(), Y); }],
];
