// Coffin Row (D8): the boards over the joints of its roads, and the homes of the climb where the city has room for them.
import { expect, it } from 'vitest';
import { HOMES } from '../../src/districts/coffin-row/climb';
import { boards, DEEP, HIGH, LOW, onPlate } from '../../src/districts/coffin-row/roads';
import { into, LOWER, out, UPPER } from '../../src/districts/coffin-row/where';

it('no joint between two plates of a road is open, and no step in it is higher than 16 cm', () => {
  const all = boards();
  for (const road of [LOW, HIGH]) for (const [i, b] of road.slice(1).entries()) {
    const a = road[i]!, from = onPlate(a, a[3] / 2 - .1), to = onPlate(b, .1 - b[3] / 2);
    for (let k = 0; k <= 40; k++) for (const side of [-1.2, 0, 1.2]) {
      const p = [0, 1, 2].map((n) => from[n]! + (to[n]! - from[n]!) * k / 40), t = a[4] * Math.PI / 180, x = p[0]! - side * Math.sin(t), z = p[2]! - side * Math.cos(t);
      const under = all.filter((q) => { const r = q.turn * Math.PI / 180, dx = x - q.at[0], dz = z - q.at[2]; return Math.abs(q.at[1] - a[2]) < 1 && Math.abs(dx * Math.cos(r) - dz * Math.sin(r)) <= q.long / 2 + .01 && Math.abs(dx * Math.sin(r) + dz * Math.cos(r)) <= DEEP / 2; });
      if (k > 3 && k < 37) expect(under.length, `plate ${i}, ${k}, ${side}`).toBeGreaterThan(0);
    }
    const tops = [a[2], ...all.filter((q) => Math.hypot(q.at[0] - to[0], q.at[2] - to[2]) < 1.6 && Math.abs(q.at[1] - a[2]) < 1).map((q) => q.at[1]), b[2]].sort((u, v) => u - v);
    tops.forEach((y, n) => { if (n) expect(y - tops[n - 1]!, `plate ${i}`).toBeLessThan(.16); });
  }
});
it('the bay lies between the two roads, and a place goes to the city and back', () => {
  expect(UPPER - LOWER).toBeCloseTo(8.54); const p = into(out(1.2, 3.4, 5.6)); expect([p.x, p.y, p.z].map((v) => +v.toFixed(6))).toEqual([1.2, 3.4, 5.6]);
  // the gorge is in the east, the way up through the homes ends under the upper road's outer edge
  expect(out(0, 0, 5).x).toBeGreaterThan(out(0, 0, 0).x); expect(HOMES[2]!.box.z[1]).toBeGreaterThan(4.6);
});
