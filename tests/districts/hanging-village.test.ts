// The Hanging Village's first street: the way along the row stays free, its people and irons stand right, and it stays within what a district may cost.
import { expect, test } from 'vitest';
import { SHEDS, WALLS, YARD } from '../../src/districts/hanging-village/across';
import { BELOW, BOARDS } from '../../src/districts/hanging-village/below';
import { card } from '../../src/districts/hanging-village/card';
import { hooks } from '../../src/districts/hanging-village/hooks';
import { load, shapes, solids } from '../../src/districts/hanging-village/look';
import { people } from '../../src/districts/hanging-village/people';
import { HOUSES, PLATES, floorOf } from '../../src/districts/hanging-village/where';

type Span = readonly [number, number];
const houseAt = (row: number, z: number, more = 0) => HOUSES.find((h) => h.row === row && Math.abs(z - h.z) < h.wide / 2 + more);
/** the room to walk at that place along a row: from the wall of a house, or the planks' back, to the front edge */
function strips(row: number, z: number): Span[] {
  const h = houseAt(row, z), out: Span[] = h ? [[h.x + 1.21, h.x + 2.75]] : [];
  for (const p of PLATES) if (p.row === row && z >= p.from && z <= p.to) out.push([p.front - p.deep, p.front]);
  return out;
}
function free(row: number, x: number, z: number): boolean {
  const wall = houseAt(row, z, .2); return strips(row, z).some(([back, front]) => x > back + .3 && x < front - .3) && (!wall || x > wall.x + 1.51);
}
const rowAt = (y: number): number => Math.round((y - floorOf(0)) / 6.25);

test('it costs no more than 230,000 triangles in all (63,000 of them the houses across the gap), 90,000 in one mesh, and 40 lamps', async () => {
  const { hung, ...each } = shapes(), n = Object.values(each).map((s) => s.triangles), { lamps } = await load();
  console.log(Object.keys(each).map((k, i) => `${k} ${n[i]}`).join(', '), 'triangles', lamps?.length, 'lamps', each.low.panes.length + each.high.panes.length, 'panes');
  expect(Math.max(...n)).toBeLessThan(90000); expect(n.reduce((a, b) => a + b) + hung.reduce((a, { shape }) => a + shape.triangles, 0)).toBeLessThan(230000); expect(lamps!.length).toBeLessThanOrEqual(40);
});
test('nobody is stopped on the planks by the ropes, and no spot stands in them', () => {
  for (const { x, y, z, hx, hy, hz } of solids()) {
    for (const p of PLATES) if (floorOf(p.row) < y + hy && floorOf(p.row) + 1.8 > y - hy && p.to > z - hz && p.from < z + hz) expect(x - hx).toBeGreaterThan(p.front - .35);
    for (const [name, { at }] of Object.entries(card.spots!)) expect(Math.abs(at.x - x) < hx + .4 && at.y < y + hy && at.y + 1.8 > y - hy && Math.abs(at.z - z) < hz + .4, name).toBe(false);
  }
});
test('every row is one way: from a house to the next no gap is wider than a step', () => {
  for (const row of [0, 1, 2]) {
    const parts = [...HOUSES.filter((h) => h.row === row).map((h): Span => [h.z - h.wide / 2, h.z + h.wide / 2]), ...PLATES.filter((p) => p.row === row).map((p): Span => [p.from, p.to])].sort((a, b) => a[0] - b[0]);
    // (the upper rows begin at the stair's landing, which ends at z -123.08)
    let end = row ? -123.08 : parts[0]![1];
    for (const [a, b] of parts) { expect(a - end, `row ${row}, from ${end.toFixed(2)} to ${a.toFixed(2)}`).toBeLessThan(.35); end = Math.max(end, b); }
  }
});
test('people stand on floors with room round them, and the one who carries gets past everybody', () => {
  for (const { id, at } of people.stands) expect(free(rowAt(at.y), at.x, at.z), id).toBe(true);
  for (const { id, along } of people.rounds) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) {
    const a = along[i]!, b = along[i + 1]!, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; expect(free(0, x, z), `${id} at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true);
    for (const p of people.stands) if (rowAt(p.at.y) === 0) expect(Math.hypot(p.at.x - x, p.at.z - z), `${id} past ${p.id}`).toBeGreaterThan(.6);
  }
});
test('every iron hangs out over its edge and puts him down on boards, with room to stand; no two of one floor are nearer than 6.5 m', () => {
  for (const { id, at: [x, y, z], floor, in: far = 0 } of hooks) {
    const to = x - far; expect(y - floor, id).toBeGreaterThan(1.3);
    if (floor === BELOW) { const b = BOARDS.find((q) => z >= q.from && z <= q.to)!; expect(x > b.front - b.deep && x < b.front, id).toBe(true); expect(to > b.front - b.deep + .42 && to < b.front - .42, id).toBe(true); }
    else { const row = rowAt(floor); expect(x, id).toBeGreaterThan(Math.max(...strips(row, z).map(([, f]) => f)) + .3); expect(free(row, to, z), id).toBe(true); }
    for (const o of hooks) if (o.id !== id && o.floor === floor) expect(Math.abs(o.at[2] - z), `${id}, ${o.id}`).toBeGreaterThan(6.5);
  }
});
test('the fronts across the gap stand before the city\'s houses, in a row, and nobody walks into them', () => {
  const row = WALLS.filter((w) => Math.abs(w.right[0] - w.left[0]) < 1); expect(row.length).toBe(10);
  for (const [i, w] of row.entries()) { expect(w.right[1], `wall ${i}`).toBeGreaterThan(w.left[1] + 6); if (i) expect(w.left[1] - row[i - 1]!.right[1], `gap before ${i}`).toBeLessThan(2.4); for (const { at } of Object.values(card.spots!)) if (at.z > w.left[1] && at.z < w.right[1]) expect(w.left[0] - at.x, `wall ${i}`).toBeGreaterThan(5); }
  for (const d of SHEDS) for (const { at } of Object.values(card.spots!)) if (at.y < YARD + d.high) expect(Math.hypot(at.x - d.x, at.z - d.z)).toBeGreaterThan(3);
});
