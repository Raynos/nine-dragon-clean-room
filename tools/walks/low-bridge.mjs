// The low bridge by keys: from the temple stair down its steps, through the arcade, over the bridge into the main tower and round its ring; up the city's stair past two rings to The Well's landing, and
// all of it back; the men who break the wheels; the tea.
/** (as long as it is shut: one word opens the card, the gap in the temple stair's railing and The Well's landing) */ export const sets = [['src/districts/low-bridge/where.ts', 'STANDS: boolean = false', 'STANDS: boolean = true']];
const Y = 160.05, RAD = Math.PI / 180, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** the tower's middle, degrees round it, metres from it */ const ring = (deg, r, y, near) => [2 + Math.sin(deg * RAD) * r, y, 4 + Math.cos(deg * RAD) * r, ...(near ? [near] : [])];
/** the arcade's own measures */ const arcade = (x, z, y = Y) => { const t = -31.26 * RAD; return [-106.28 + Math.cos(t) * x + Math.sin(t) * z, y, -26.13 - Math.sin(t) * x + Math.cos(t) * z, .6]; };
const go = async (w, what, way, tall = 1.2) => {
  for (const [i, [x, y, z, near = .8]] of way.entries()) { await heals(w); await w.e.walk(x, z, near, 16, { flat: true }); const v = await w.is(); if (Math.hypot(v.x - x, v.z - z) > near + .8 || Math.abs(v.y - y) > tall) return w.check(`${what}: corner ${i + 1} of ${way.length}`, false, `meant ${[x, y, z].map((n) => n.toFixed(1))}; is ${w.text(v)}`); }
  return w.check(what, true, w.text(await w.is()));
};
const back = (way) => way.slice(0, -1).reverse();
const ACROSS = [[-101.6, 162.5, -32.4], arcade(-.4, -2.6, 162.5), arcade(-.4, 3.2), arcade(-.8, 9), arcade(-.8, 17), [-113.8, Y, -7.4], [-95, Y, -.8], [-72, Y, -.8], [-50, Y, -.8], ring(-97, 40, Y), ...[[-98, 36.9], [-117.6, 36.9], [-125, 35.3], [-131.3, 36.9], [-135, 36.9], [-141, 35.3], [-148, 36.2], [-153.5, 36.9], [-172, 36.9]].map(([d, r]) => ring(d, r, Y))];
/** a flight of the city's stair from landing to landing, round the tower */ const flight = (from, to, low, high) => { const n = Math.round(Math.abs(to - from) / 5.6); return Array.from({ length: n + 1 }, (_, i) => ring(from + (to - from) * i / n, 31.6, low + (high - low) * i / n, .7)); };
const UP = [ring(-196, 36.9, Y), ring(-206, 36.9, Y), ring(-212.6, 35, Y), ...flight(146.6, 90, 160.2, 178), ring(88, 34.4, 178), ring(86.6, 36.9, 178), ring(73, 36.9, 178), ring(59, 36.9, 178), ring(57, 34.2, 178), ...flight(56.6, 2, 178.2, 196), ring(-1.4, 34.4, 196), ring(-3.4, 36.9, 196), ring(-16, 36.9, 196), ring(-31, 36.9, 196), ring(-33, 34.2, 196), ...flight(-33.6, -88, 196.2, 211), ring(-88.4, 35.4, 211)];
export default [
  ['bridge', 240, async (w) => { if (!(await w.arrives('low-bridge/stop'))) return; await w.put(ACROSS[0].slice(0, 3), 180 * RAD, 3000); if (await go(w, 'from the temple stair over the bridge and round the ring', ACROSS)) await go(w, 'and back to the temple stair', back(ACROSS)); }],
  ['gang', 200, async (w) => { const at = ring(-184, 36.9, Y); await w.put(at, 76 * RAD, 2500); await w.until((q) => q.men, 95, 'low-bridge.breakers'); await w.gang('low-bridge.breakers', at, 76 * RAD, { pays: false }); }],
  ['stair', 300, async (w) => { await w.put(ring(-190, 36.9, Y), -100 * RAD, 2500); if (await go(w, 'up the stair to The Well', UP, 1.8)) await go(w, 'and down again to the ring', back(UP), 1.8); }],
  ['shop', 60, async (w) => { await w.put([-119.39, Y, -9.61], -28.44 * RAD, 3000); const v = await w.is(); w.check('the tea counter has something to sell', !!v.use, w.text(v)); }],
];
