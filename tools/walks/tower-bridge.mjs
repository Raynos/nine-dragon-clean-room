// The lamp bridge by keys: out of the spiral's lowest door, over the gorge under the roofed middle to the coffin makers' street, and back; and the widow's lamp. (W11)
export const save = 'square', as = { level: 6, coins: 0 }, opens = ['ring-foot', 'tower-bridge', 'coffin-wall'];
const RAD = Math.PI / 180, BAY = -131;
/** a place on it: src/districts/white-wards/where.ts, `on` */
const on = (x, z, up = .1) => { const a = (BAY * 15 + 7.5) * RAD, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.04 + 23 / 24 * (BAY + 1) + up, -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const OUT = (270 - (BAY * 15 + 7.5) + 180) * RAD, here = (w) => w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; });
async function goes(w, what, way) {
  for (const [x, y, z] of way) { await w.e.walk(x, z, .7, 16, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > 1) { w.check(what, false, `on the way to ${[x, y, z].map((v) => v.toFixed(1))}: ${JSON.stringify(q)}`); return false; } }
  w.check(what, true, JSON.stringify(await here(w))); return true;
}
export default [
  ['over', 200, async (w) => {
    if (!(await w.arrives('ring-foot/stop'))) return; await w.put(on(-1.6, 2.5), OUT, 2500);
    if (!(await goes(w, 'out at the lowest door and over to the makers\' street', [on(0, -1.2), on(0, -8), on(-.9, -14), on(-.9, -24), on(0, -30), on(0, -43), on(-.6, -50), on(-.4, -58), on(0, -62), on(0, -67)]))) return;
    await goes(w, 'and back into the tower', [on(0, -62), on(-.4, -50), on(0, -36), on(-.9, -22), on(-.9, -14), on(0, -8), on(0, -1.2), on(-1.4, 2.4)]);
  }],
];
