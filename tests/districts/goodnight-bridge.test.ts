// Goodnight Bridge: no edge without a railing or a net, the way through is free, a fall through an opening ends in the net, and it costs what it may.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/goodnight-bridge/card';
import { PLAN } from '../../src/districts/goodnight-bridge/plan';
import { byHand, solidsOf } from '../../src/districts/goodnight-bridge/shapes';
import { BAYS, DECK, GATE, HATCHES, HOMES, MID, NET, NETS, STAIR, STALL, TO, WARDS } from '../../src/districts/goodnight-bridge/where';
import { streetLook } from '../../src/look/street/look';
import { faults } from '../../src/look/street/plan';

type Flat = ReturnType<typeof solidsOf>[number];
/** the city's own houses, which stay solid under ours */
const CITY: Flat[] = [...HOMES.map((h) => ({ x: (h.x0 + h.x1) / 2, y: 341, z: MID + h.side * 6.4, hx: (h.x1 - h.x0) / 2, hy: 3.25, hz: 3.15 })), ...[-1, 1].map((k) => ({ x: GATE.x, y: 341, z: MID + k * 6.4, hx: 4.8, hy: 3.25, hz: 3.05 })), ...BAYS.map(({ x, side }) => ({ x, y: 339.5, z: MID + side * 6.15, hx: STALL.half, hy: 1.75, hz: 2.3 }))];
const gap = (b: Flat, x: number, y: number, z: number): number => { if (y + 1.8 < b.y - b.hy || y > b.y + b.hy) return 99; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw ?? 0), s = Math.sin(b.yaw ?? 0); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz)); };
const all = [...solidsOf(), ...CITY], clear = (x: number, y: number, z: number): number => Math.min(...all.map((b) => gap(b, x, y, z)));

test('the plan has no faults', () => { expect(faults(PLAN)).toEqual([]); });
test('nobody walks off the deck: at every edge a house, a railing, the way to the White Wards, or an opening with the net under it', () => {
  for (const side of [-1, 1] as const) for (let x = GATE.x - 4.7; x <= TO - .4; x += .1) {
    let q = 3; while (q < 10 && clear(x, DECK + .3, MID + side * q) > .02) q += .04; if (q < 10) continue;
    const free = side < 0 && Math.abs(x - WARDS.x) < WARDS.half + .1, hatch = HATCHES.some((h) => h.side === side && Math.abs(h.x - x) < .75) && NETS.some((n) => n.side === side && x > n.x0 && x < n.x1);
    expect(free || hatch, `${x.toFixed(1)} on side ${side}`).toBe(true);
  }
});
test('whoever steps through an opening goes down by steps he can climb again, into a net with a rim and two ends', () => {
  for (const { side, x } of HATCHES) { const floor = (q: number): number => Math.max(-9, ...all.filter((b) => gap({ ...b, y: 0, hy: 99 }, x, 0, MID + side * q) === 0 && b.y + b.hy < DECK + .1).map((b) => b.y + b.hy - DECK)); let was = 0; for (let q = 10.2; q < NET.out - .1; q += .05) { const y = floor(q); expect(Math.abs(y - was), `${x}, ${q.toFixed(2)} m out`).toBeLessThan(.5); was = y; } expect(clear(x, DECK - NET.down, MID + side * (NET.out + .1))).toBe(0); }
});
test('the way through is free, 1.4 m to each side: down the middle, and past the studio stair on the side of the square', () => {
  const by = (x: number): number => (x > STAIR.x0 - 2.6 && x < STAIR.x1 + 1.5 ? 1.8 : 0); for (let x = -66; x <= TO; x += .2) expect(clear(x, DECK, MID + by(x)), `middle, ${x.toFixed(1)}`).toBeGreaterThan(1.4);
  for (const side of [-1, 1]) for (let x = -33; x <= 33; x += .2) expect(clear(x, DECK, MID + side * 9.05), `walk ${side}, ${x.toFixed(1)}`).toBeGreaterThan(.38);
});
test('the studio is shut: whoever looks for the foot of its stair finds it boarded, too high to climb', () => { for (let x = -40.4; x < -35.1; x += .3) for (let z = -64.4; z < -61.2; z += .3) expect(clear(x, DECK, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(0); expect(STAIR.top - DECK).toBeGreaterThan(3.2); });
test('nobody is put into something solid at a named place', () => { for (const [name, { at }] of Object.entries(card.spots)) expect(clear(at.x, at.y, at.z), name).toBeGreaterThan(.4); });
test('it costs no more than it may', () => {
  const { look, lamps } = streetLook(PLAN, byHand), all = [...Object.values(look.shapes), look.green, look.cloth, look.awnings, look.goods].reduce((n, s) => n + (s?.triangles ?? 0), 0);
  console.log('triangles', all, 'walls', look.shapes[PLAN.id]!.triangles, 'lamps', lamps.length, 'panes', look.shapes[PLAN.id]!.panes.length); expect(all).toBeLessThan(620_000); expect(lamps.length).toBeLessThan(220);
}, 60_000);
