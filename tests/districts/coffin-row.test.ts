// Coffin Row (D8): the boards over the joints of its roads, and the homes of the climb where the city has room for them.
import { expect, it } from 'vitest';
import { HOMES } from '../../src/districts/coffin-row/climb';
import { boards, DEEP, HIGH, LOW, onPlate } from '../../src/districts/coffin-row/roads';
import { homeAt, REMARKS, Remarks } from '../../src/districts/coffin-row/remarks';
import { RACKS } from '../../src/districts/coffin-row/racks';
import { counters, STALLS } from '../../src/districts/coffin-row/stalls';
import { card } from '../../src/districts/coffin-row/card';
import { ACROSS, BEDS, BOARD, BOXES, ROWS } from '../../src/districts/coffin-row/letters';
import { guards, railLines, railSolids } from '../../src/districts/coffin-row/way';
import { into, LOWER, on, out, UPPER } from '../../src/districts/coffin-row/where';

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
it('each home has its say when he comes into it, never the same twice running, and the way through them is found', () => {
  expect(homeAt(.4, .1, 2)).toBe(0); expect(homeAt(.5, 2.75, 2)).toBe(1); expect(homeAt(0, 5.35, 5)).toBe(2); expect(homeAt(.4, .1, 4.4)).toBeNull(); expect(homeAt(0, 8.6, 4)).toBeNull();
  const says = new Remarks(4), heard: string[] = []; for (let round = 0; round < 3; round++) { for (const home of [0, 1, 2]) for (let t = 0; t < 240; t++) { const text = says.at(home, 1 / 60); if (text) heard.push(text); } says.left(); }
  expect(heard).toHaveLength(9); expect(new Set(heard).size).toBe(9); for (const all of REMARKS) for (const text of all) expect(text.length).toBeLessThan(45);
});
it('a counter stands in a free gap between two racks, and nobody who serves there stands in one', () => {
  for (const { id, road, z, wide } of STALLS) { const y = on(road, z, 0).y; for (const r of RACKS) if (Math.abs(r.y - y) < 1.5) expect(Math.abs(r.z - z) - r.wide / 2 - wide / 2, `${id} beside the rack at ${r.z}`).toBeGreaterThan(-.02); for (const n of [id, `${id}-keeper`]) expect(card.spots[n], n).toBeDefined(); }
});
it('every bed has its letterbox on the landing, in a gap between two racks, and the four rows stand where the postman stops', () => {
  expect(BOXES).toBe(306); expect(BOXES - BEDS, 'the top line').toBe(ACROSS);
  for (const r of RACKS) if (Math.abs(r.y - UPPER) < 1.5) expect(Math.abs(r.z - BOARD.z) - r.wide / 2, `rack at ${r.z}`).toBeGreaterThan(1.44);
  ROWS.forEach(({ road, z }, i) => { const s = card.spots[`letterbox-${i + 1}`]!; expect(Math.hypot(s.at.x - on(road, z, 2.16).x, s.at.z - z)).toBeLessThan(1.1); });
});
it('each road is shut at both ends over its whole width, and so are the stairs in the rock', () => {
  expect(card.ways).toHaveLength(9); for (const [road, z] of [['low', -123.9], ['high', -123.9], ['low', -50.5], ['high', -50.5]] as const) for (const away of [-2.3, 2.3]) {
    const p = on(road, z, away); expect(card.ways!.some((w) => Math.abs(w.at.y - p.y) < .1 && Math.hypot(w.at.x - p.x, w.at.z - p.z) <= w.wide / 2 + .05), `${road} ${z} ${away}`).toBe(true);
  }
});
it('the railing runs along each road without a hole but the climb\'s, corners too, and leaves a way past every counter', () => {
  const lines = railLines(); for (const road of [LOW, HIGH]) {
    const own = lines.filter(([a]) => Math.abs(a[1] - road[0]![2]) < 1), holes = own.slice(1).map(([a], i) => Math.hypot(a[0] - own[i]![1][0], a[2] - own[i]![1][2])).filter((d) => d > .02);
    expect(holes.map((d) => +d.toFixed(1))).toEqual(road === HIGH ? [1.8] : []); expect(own[0]![0][2]).toBeLessThan(-124); expect(own.at(-1)![1][2]).toBeGreaterThan(-50);
  }
  // (his body is 0.7 m wide; the narrowest place is at the noodles, 0.94 m, and he walked it both ways in the city's own solids)
  for (const c of counters()) { const yaw = 2 * Math.atan2(c.rot!.y, c.rot!.w); let free = 9;
    for (const [a, b] of lines) if (Math.abs(a[1] - c.y) < 2) for (let k = 0; k <= 40; k++) { const dx = a[0] + (b[0] - a[0]) * k / 40 - c.x, dz = a[2] + (b[2] - a[2]) * k / 40 - c.z, u = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) - c.hx, v = Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) - c.hz; free = Math.min(free, Math.hypot(Math.max(0, u), Math.max(0, v))); }
    expect(free, `counter at ${c.z.toFixed(1)}`).toBeGreaterThan(.9); }
});
it('an unseen edge stands over every piece of railing, its drop to the gorge, and none cuts the climb', () => {
  const all = guards(); expect(all).toHaveLength(railSolids().length); for (const g of all) { expect(g.edge).toBe(-1); if (g.y < 155 && Math.abs(g.z + 91.65) < 3) expect(g.y + g.hy).toBeLessThan(LOWER + 2.65); }
});
