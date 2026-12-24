// The two streets that got something to look up at, by the thumb on an upright phone: round the mast full of keys in Shutter Street and through under them, down to the anchor and the sea; and the low road's
// eastern half, between the pillars where what was found hangs, into each of its three bays, and under the net. (By keys: shutter-street, low-road-east. The gangs of both are fought there, not here.)
export const touch = true, save = 'after-mission-6', as = { level: 16, coins: 60 }, size = { width: 390, height: 844 }, opens = ['shutter-street'];
const STICK = [86, 640], S = 0, E = Math.PI / 2, HIGH = 250.12, LOW = 64.1;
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
  ['keys', 200, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return; await w.put([1, HIGH, 153.5], S, 1500);
    await way(w, 'out of the passage and once round the mast, under the keys', HIGH, [[1, 163], [3.6, 172.6], [4.4, 176], [3.4, 179.4], [-1.2, 179.4], [-2.6, 176], [-.6, 172.4], [3.4, 172.6], [4.5, 178]]);
    await way(w, 'past the capstan on the one side, and back on the other', HIGH, [[4.5, 186], [4.4, 193], [1, 197], [-2.6, 193], [-2.6, 186], [-2.8, 172], [1, 164]]);
  }],
  ['anchor', 120, async (w) => { await w.arrives('dragon-gate/stop'); await w.put([1, HIGH, 226], S, 1500); await way(w, 'round the anchor to the railing over the sea', HIGH, [[-2.8, 230], [-2.8, 238], [-.8, 241], [-.8, 245.4], [1, 247.8], [2.8, 245.4], [2.8, 241], [4.6, 237], [4.6, 230], [1, 226]]); }],
  ['found', 240, async (w) => {
    await w.arrives('low-road-east/stop'); await w.put([-41, LOW, 87.8], E, 1500);
    await way(w, 'between the pillars, and into each bay up to its shelves', LOW, [[-30, 88.8], [-19, 88.8], [-14.1, 90.2], [-14.1, 94.4], [-14.1, 90.2], [-6, 89.6], [-4.2, 90.6], [-4.2, 94.4], [-4.2, 90.6], [4, 90], [4.4, 92.4], [4.4, 94.4], [4.4, 91], [8.4, 88.8]]);
    await way(w, 'round the bend and along the houses to the net', LOW, [[12.6, 88.4], [14.4, 82], [20, 80.8], [31, 82.4], [43, 82.8]]);
  }],
];
