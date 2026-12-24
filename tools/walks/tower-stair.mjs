// The stair from the Night Market's square up to the walk round the New Tower, by real keys: up all four flights and out on to the walk, down again on to the square, and on each terrace once.
const UP = [[62, 226, 78.6], [66, 226, 80.6], [66, 232, 93], [66, 238, 106.4], [66, 244, 119.8], [66, 250, 134.2], [72.4, 250, 134]], DOWN = [[66, 250, 134.2], [66, 244, 119.8], [66, 238, 106.4], [66, 232, 93], [66, 226, 80.6], [62, 226, 78.6], [54, 226, 78.6]];
const goes = async (w, x, z, near = .6, secs = 14) => {
  const looks = (v) => w.p.evaluate((yaw) => { window.one.game.cam.yaw = yaw; }, Math.atan2(v.x - x, v.z - z)); let v = await w.is(); await looks(v); await w.p.keyboard.down('KeyW');
  for (const end = Date.now() + secs * 1000; Date.now() < end && Math.hypot(x - v.x, z - v.z) > near;) { await w.wait(40); v = await w.is(); await looks(v); } await w.p.keyboard.up('KeyW'); await w.wait(100); v = await w.is(); return Math.hypot(x - v.x, z - v.z);
};
const along = async (w, what, corners) => { for (const [i, [x, y, z]] of corners.entries()) { const far = await goes(w, x, z), v = await w.is(); if (far > 1.6 || Math.abs(v.y - y) > 1.2) return w.check(what, false, `stuck before corner ${i} (${x}, ${y}, ${z}): ${w.text(v)}`); } return w.check(what, true, w.text(await w.is())); };
export const save = 'after-mission-6', as = { level: 6, coins: 200 };
/** the one word that opens the stair and both railings */ export const reads = [['src/districts/tower-stair/stands.ts', 'STANDS = false', 'STANDS = true']];
export default [
  ['arrive', 150, (w) => w.arrives('night-market/stop')],
  ['up', 120, async (w) => { await w.put([54, 226.1, 78.6], w.EAST, 5000); await along(w, 'from the square up the four flights, and out on to the walk round the tower', UP); }],
  ['down', 120, async (w) => { await along(w, 'down again on to the square', DOWN); }],
  ['the terraces', 150, async (w) => { await along(w, 'the tea house', [[62, 226, 78.6], [66, 226, 80.6], [66, 232, 93], [61, 232, 92.6], [66, 232, 93]]); await along(w, 'the kite maker', [[66, 238, 106.4], [71, 238, 106], [74, 238, 103.4], [71, 238, 106], [66, 238, 106.4]]); }],
  ['gang', 130, (w) => w.gang('tower-stair.toll', [61.4, 244.1, 119.4], -Math.PI / 2, { men: 3 })],
];
