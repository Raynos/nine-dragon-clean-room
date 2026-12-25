// The Hanging Village's first street: the way along the row stays free, its people and irons stand right, and it stays within what a district may cost.
import { expect, test } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { SHEDS, WALLS, YARD } from '../../src/districts/hanging-village/across';
import { BELOW, BOARDS } from '../../src/districts/hanging-village/below';
import { card } from '../../src/districts/hanging-village/card';
import { hooks } from '../../src/districts/hanging-village/hooks';
import { load } from '../../src/districts/hanging-village/look';
import { shapes, solids } from '../../src/districts/hanging-village/shapes';
import { people } from '../../src/districts/hanging-village/people';
import { HANGING_VILLAGE } from '../../src/look/catalogue/hanging-village';
import { KITCHENS, PUTS } from '../../src/districts/hanging-village/things';
import { ON_ROOFS } from '../../src/districts/hanging-village/tops';
import { roofLid } from '../../src/districts/hanging-village/houses';
import { SECOND, STAIR, TERRACES, before } from '../../src/districts/hanging-village/second';
import { HOUSES, PATH, PLATES, floorOf, topOf } from '../../src/districts/hanging-village/where';
import { BEDS, NEAR, bedAt, rockAt, rockSolids } from '../../src/districts/hanging-village/rock';
import { KITCHEN, MENDER, stallSolids } from '../../src/districts/hanging-village/stall';
import { LINE_RACE } from '../../src/districts/hanging-village/line';
import { finds, trouble, zone } from '../../src/districts/hanging-village/zone';
import { eliteOf } from '../../src/zone/grounds';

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
/** the second street's house whose gallery he stands on */
const galleryAt = (y: number, z: number, more = 0) => SECOND.find((h) => Math.abs(topOf(h) - y) < .3 && Math.abs(z - h.z) < h.wide / 2 + more);
const stands = (x: number, y: number, z: number): boolean => { const h = galleryAt(y, z); return h ? x > h.x + 1.5 && x < h.x + 3.15 - .3 : free(rowAt(y), x, z); };
/** the second street's terraces, the end of its stair, and the planks at the head of the village's own: what lies there is off every way */
const beside = (x: number, y: number, z: number): boolean => TERRACES.some((t) => Math.abs(t.y - y) < .1 && z > t.from - .1 && z < t.to - .3 && x < t.front - .35 && x > t.front - t.deep + .3) || STAIR.landings.some((l) => Math.abs(l.y - y) < .1 && Math.abs(l.x - x) < l.deep / 2 - .3 && Math.abs(l.z - z) < .5);
const rowAt = (y: number): number => Math.round((y - floorOf(0)) / 6.25);

test('it costs no more than 386,000 triangles in all, 110,000 in one mesh, and 48 lamps (3.8 to 4.8 ms a picture with the first street alone, on 2026-12-22)', async () => {
  const { shapes: walls, lens: _, ...rest } = shapes({ phone: false }).look, n = [...Object.values(walls), ...Object.values(rest)].map((s) => (s as { triangles: number }).triangles), { lamps, look } = await load();
  console.log([...Object.keys(walls), ...Object.keys(rest)].map((k, i) => `${k} ${n[i]}`).join(', '), 'triangles', lamps?.length, 'lamps', Object.values(walls).reduce((s, w) => s + w.panes.length, 0), 'panes');
  expect(Math.max(...n)).toBeLessThan(110000); expect(n.reduce((a, b) => a + b) + look!.movers!.reduce((a, { shape }) => a + shape.triangles, 0)).toBeLessThan(386000); expect(lamps!.length).toBeLessThanOrEqual(48);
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
type Hours = readonly [number, number] | undefined;
const there = (h: Hours, t: number): boolean => !h || (h[0] < h[1] ? t >= h[0] && t < h[1] : t >= h[0] || t < h[1]);
/** whether two of them are ever there at the same hour */
const meet = (a: Hours, b: Hours): boolean => Array.from({ length: 48 }, (_, i) => i / 2).some((t) => there(a, t) && there(b, t));
test('people stand on floors with room round them, and whoever walks a row gets past everybody', () => {
  for (const { id, at } of people.stands) expect(stands(at.x, at.y - .03, at.z), id).toBe(true);
  for (const { id, along, hours } of people.rounds) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) {
    const a = along[i]!, b = along[i + 1]!, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, row = rowAt(a.y); expect(free(row, x, z), `${id} at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true);
    for (const p of people.stands) if (rowAt(p.at.y) === row && p.at.z > -133 && meet(p.hours, hours)) expect(Math.hypot(p.at.x - x, p.at.z - z), `${id} past ${p.id}`).toBeGreaterThan(row ? .45 : .6);
  }
});
test('three of them have a whole day: at every hour each is there, and only once', () => {
  const all = [...people.stands, ...people.rounds]; for (const name of ['Bird seller', 'Fish cook', 'Lamplighter']) for (let t = 0; t < 24; t += .5) expect(all.filter((p) => p.name === name && there(p.hours, t)).length, `${name} at ${t}`).toBe(1);
});
test('the race up the rows: every hoop stands where he can stand, and it keeps clear of every gang\'s men', () => {
  const { course: { start, gates }, stands: high } = LINE_RACE, men = zone.camps.flatMap((c) => c.bands.flatMap((b) => b.map((f) => f.at)));
  // (one hoop stands on a landing of the stair, beside the rows)
  for (const { x, y, z } of [{ ...start, y: start.y - .05 }, ...gates.map((g) => ({ ...g.at, y: g.at.y - high }))]) { expect(stands(x, y, z) || (Math.abs(z + 123.83) < .75 && x > -178.3 && x < -174), `${x.toFixed(2)} ${z}`).toBe(true); for (const m of men) if (Math.abs(m.y - y) < 2) expect(Math.hypot(m.x - x, m.z - z)).toBeGreaterThan(9.5); }
});
test('every iron hangs out over its edge and puts him down on boards, with room to stand; no two of one floor are nearer than 6.5 m', () => {
  for (const { id, at: [x, y, z], floor, in: far = 0 } of hooks) {
    const to = x - far; expect(y - floor, id).toBeGreaterThan(1.3);
    if (floor === BELOW) { const b = BOARDS.find((q) => z >= q.from && z <= q.to)!; expect(x > b.front - b.deep && x < b.front, id).toBe(true); expect(to > b.front - b.deep + .42 && to < b.front - .42, id).toBe(true); }
    else if (galleryAt(floor, z)) { const h = galleryAt(floor, z)!; expect(x, id).toBeGreaterThan(h.x + 3.15 + .3); expect(stands(to, floor, z), id).toBe(true); }
    else { const row = rowAt(floor); expect(x, id).toBeGreaterThan(Math.max(...strips(row, z).map(([, f]) => f)) + .3); expect(free(row, to, z), id).toBe(true); }
    for (const o of hooks) if (o.id !== id && o.floor === floor) expect(Math.abs(o.at[2] - z), `${id}, ${o.id}`).toBeGreaterThan(6.5);
  }
});
test('the fronts across the gap stand before the city\'s houses, in a row, and nobody walks into them', () => {
  const row = WALLS.filter((w) => Math.abs(w.right[0] - w.left[0]) < 1); expect(row.length).toBe(10);
  for (const [i, w] of row.entries()) { expect(w.right[1], `wall ${i}`).toBeGreaterThan(w.left[1] + 6); if (i) expect(w.left[1] - row[i - 1]!.right[1], `gap before ${i}`).toBeLessThan(2.4); for (const { at } of Object.values(card.spots!)) if (at.z > w.left[1] && at.z < w.right[1]) expect(w.left[0] - at.x, `wall ${i}`).toBeGreaterThan(5); }
  for (const d of SHEDS) for (const { at } of Object.values(card.spots!)) if (at.y < YARD + d.high) expect(Math.hypot(at.x - d.x, at.z - d.z)).toBeGreaterThan(3);
});
test('the art set\'s things cost no more than 43,000 triangles all near, one stands in nobody\'s way, and nothing hangs over the boards', () => {
  const fine = PUTS.reduce((n, [, name]) => n + (HANGING_VILLAGE[name] as unknown as { near: { triangles: number }[] }).near.at(-1)!.triangles, 0), flat = ON_ROOFS.reduce((n, [name]) => n + (HANGING_VILLAGE[name] as unknown as { near: { triangles: number }[] }).near[0]!.triangles, 0); console.log('things', fine, 'near,', flat, 'flat on the roofs'); expect(fine + flat).toBeLessThan(43000);
  for (const [, name, [x, y, z], turn] of PUTS) {
    const [wide, tall, deep] = HANGING_VILLAGE[name].size as [number, number, number], a = turn * Math.PI / 180, hx = (Math.abs(Math.cos(a)) * wide + Math.abs(Math.sin(a)) * deep) / 2, hz = (Math.abs(Math.sin(a)) * wide + Math.abs(Math.cos(a)) * deep) / 2, clear = (px: number, pz: number): number => Math.hypot(Math.max(0, Math.abs(px - x) - hx), Math.max(0, Math.abs(pz - z) - hz));
    if (Math.abs(y - floorOf(0)) < .5 && y > floorOf(0)) for (const { id, along } of people.rounds) if (rowAt(along[0]!.y) === 0) for (let i = 0; i + 1 < along.length; i++) for (let t = 0; t <= 1; t += .05) { const p = along[i]!, q = along[i + 1]!; expect(clear(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t), `${id} past ${name}`).toBeGreaterThan(.18); }
    /* (what hangs higher than he is tall is in nobody's way) */ if (y < floorOf(0) && y > BELOW && y - tall < BELOW + 1.85) for (const b of BOARDS) expect(x + hx > b.front - b.deep && x - hx < b.front && z + hz > b.from && z - hz < b.to, `${name} at ${z}`).toBe(false);
    for (const [id, { at }] of Object.entries(card.spots!)) if (Math.abs(at.y - y) < 1.8) expect(clear(at.x, at.z), `${id}, ${name}`).toBeGreaterThan(.3);
  }
});
test('the second street: its galleries join, its stair leads on to them, and its kitchens leave the way free', () => {
  for (const k of [0, 1, 2, 3, 5]) { const row = SECOND.filter((h) => h.row === k).sort((a, b) => a.z - b.z); expect(row.length).toBe(3); for (let i = 1; i < 3; i++) expect(row[i]!.z - row[i]!.wide / 2 - row[i - 1]!.z - row[i - 1]!.wide / 2).toBeLessThan(.35); }
  for (const [i, { y, z }] of STAIR.landings.entries()) if (i % 2) { const h = SECOND.find((q) => q.id === `b0h${(i - 1) / 2}`)!; expect(Math.abs(topOf(h) - y), h.id).toBeLessThan(.15); expect(h.z - h.wide / 2 - z - .75, h.id).toBeLessThan(.35); }
  const each = KITCHENS.map(([, name, [x, y, z], turn]) => { const [wide, high, deep] = HANGING_VILLAGE[name].size as [number, number, number], a = turn * Math.PI / 180; return { name, x, y, z, high, hx: (Math.abs(Math.cos(a)) * wide + Math.abs(Math.sin(a)) * deep) / 2, hz: (Math.abs(Math.sin(a)) * wide + Math.abs(Math.cos(a)) * deep) / 2 }; });
  const hangs = ['dried-fish-bar', 'food-safe', 'hand-winch', 'carry-basket'];
  for (const q of each) {
    const h = SECOND.find((o) => Math.abs(o.z - q.z) < o.wide / 2 && q.y > topOf(o) - .6 && q.y < topOf(o) + 3)!; expect(h, q.name).toBeTruthy();
    // what stands there stands by the wall; what hangs there hangs over his head or under the floor
    if (!hangs.includes(q.name)) expect(h.x + 3.15 - (q.x + q.hx), `${q.name} at ${h.id}`).toBeGreaterThan(.95); else if (q.y > topOf(h)) expect(q.y - q.high - topOf(h), `${q.name} at ${h.id}`).toBeGreaterThan(1.85);
    for (const p of people.stands) if (Math.abs(p.at.y - topOf(h)) < .3 && !hangs.includes(q.name)) expect(Math.hypot(Math.max(0, Math.abs(p.at.x - q.x) - q.hx), Math.max(0, Math.abs(p.at.z - q.z) - q.hz)), `${p.id}, ${q.name}`).toBeGreaterThan(.12);
  }
  expect(before(SECOND[0]!, 1, 2)[1]).toBeCloseTo(331.28, 2);
});
test('both gangs stand on their row\'s floor with room round each man, away from the stop, the kitchen and the lad who runs; every contract can be done', () => {
  for (const c of zone.camps) for (const b of c.bands) {
    expect(b.some(eliteOf), c.name).toBe(!!c.hard); for (const { at, own } of b) {
      expect(own, c.name).toBeTruthy(); expect(stands(at.x, at.y - .05, at.z), `${c.name} ${at.x} ${at.z}`).toBe(true); for (const k of ['x', 'y', 'z'] as const) expect(at[k] > c.box.min[k] && at[k] < c.box.max[k], `${c.name} ${k}`).toBe(true);
      for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1); for (const p of people.stands) if (Math.abs(p.at.y - at.y) < 1) expect(Math.hypot(p.at.x - at.x, p.at.z - at.z), p.id).toBeGreaterThan(9);
    }
    for (const k of ['stop', 'rise', 'noodles']) { const { at } = card.spots[k]!; expect(at.y > c.box.min.y && at.y < c.box.max.y && Math.abs(at.z - c.mark.z) < 14, `${k}, ${c.name}`).toBe(false); }
  }
  for (const j of zone.jobs) expect(j.deed === 'thief' || !!j.work || zone.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
});
test('the lad runs in the middle of the way all along the row', () => {
  const { x, z, yaw } = trouble.from!, [a, b] = trouble.ends; for (let l = a; l <= b; l += .2) { const px = x + .4 * Math.cos(yaw) + l * Math.sin(yaw), pz = z - .4 * Math.sin(yaw) + l * Math.cos(yaw); expect(free(0, px, pz), `${px.toFixed(2)} ${pz.toFixed(2)}`).toBe(true); for (const p of people.stands) if (Math.abs(p.at.y - floorOf(0)) < 1) expect(Math.hypot(p.at.x - px, p.at.z - pz), p.id).toBeGreaterThan(.4); }
});
test('what is hidden lies on boards, and the kitchen leaves the stair free', () => {
  for (const { id, on } of finds.hidden) { const { x, y, z } = on!.at, f = y - .05; expect(f === BELOW ? BOARDS.some((b) => z > b.from + .3 && z < b.to - .3 && x < b.front - .25 && x > b.front - b.deep + .25) : free(rowAt(f), x, z) || beside(x, f, z), id).toBe(true); }
  // the mender's bench stands as the kitchen does, a floor higher; he has room before it, and a walker room between it and the rail
  const [stall, bench] = stallSolids(); expect(MENDER.y).toBeCloseTo(floorOf(2) + .03, 5); for (const name of ['bench', 'bench-keeper']) { const { at } = card.spots[name]!; expect(Math.abs(at.x - bench!.x) - bench!.hx, name).toBeGreaterThan(.3); expect(free(2, at.x, at.z), name).toBe(true); } expect(PLATES.find((p) => p.row === 2)!.front - .12 - bench!.x - bench!.hx).toBeGreaterThan(.85);
  expect(stall!.z - stall!.hz).toBeGreaterThan(-122.7); for (const name of ['noodles', 'noodles-keeper']) { const { at } = card.spots[name]!; expect(Math.abs(at.x - stall!.x) - stall!.hx, name).toBeGreaterThan(.3); expect(free(1, at.x, at.z), name).toBe(true); }
  expect(KITCHEN.y).toBeCloseTo(floorOf(1) + .03, 5);
});
test('the path comes down from the first street on to the second\'s lowest terrace, and from there it is level to every house and to the stair', () => {
  const { x: [, x], z: [z0, z1], n, rise, first, wide } = PATH, [low] = TERRACES, k = (low!.y - first) / rise, z = z0 + (z1 - z0) * k / (n - 1); expect(z > low!.from + 1.2 && z < low!.to, `${z}`).toBe(true); expect(x + wide / 2 < low!.front && x - wide / 2 > low!.front - low!.deep - .1).toBe(true);
  for (const { from, front, y } of TERRACES) { const h = SECOND.filter((q) => Math.abs(topOf(q) - y) < .05).sort((a, b) => b.z - a.z)[0]!; expect(from - h.z - h.wide / 2, h.id).toBeLessThan(.1); expect(Math.abs(h.x + h.edge! - front), h.id).toBeLessThan(.2); }
});
test('the painted rock stands before the city\'s floors, and nobody stands in it; it is solid, and leaves every way free', () => {
  const men = zone.camps.flatMap((c) => c.bands.flatMap((b) => b.map((f, i): [string, { x: number; y: number; z: number }] => [`${c.name} ${i}`, f.at]))), all = [...men, ...finds.hidden.map((f) => [f.id, f.on!.at] as const), ...people.stands.map((p) => [p.id, p.at] as const), ...Object.entries(card.spots!).map(([k, s]) => [k, s.at] as const)];
  for (const [name, { x, y, z }] of all) if (z > -131.5) expect(x - Math.max(...[.2, 1, 1.7].map((u) => rockAt(y + u, z))) - NEAR, name).toBeGreaterThan(.25);
  for (const { x, y, z, hx, hy, hz } of rockSolids()) for (const [name, a] of all) if (Math.abs(a.z - z) < hz + .3 && a.y < y + hy && a.y + 1.7 > y - hy) expect(a.x - x - hx, name).toBeGreaterThan(.32);
});
test('the lens keeps under the roofs: over each gallery a lid follows the sheets, high enough for whoever stands there', () => {
  for (const h of [...HOUSES, ...SECOND]) { const l = roofLid(h), t = h.turn * Math.PI / 180, n = [2 * (l.rot!.x * l.rot!.y - l.rot!.w * l.rot!.z), 1 - 2 * (l.rot!.x ** 2 + l.rot!.z ** 2), 2 * (l.rot!.y * l.rot!.z + l.rot!.w * l.rot!.x)] as const;
    // over the middle of the way, a step before the wall, and at the eaves
    const over = (out: number): number => { const dx = h.x + Math.sin(t) * out - l.x, dz = h.z + Math.cos(t) * out - l.z; return l.y - (n[0] * dx + n[2] * dz) / n[1] - topOf(h); };
    expect(over(1.3), h.id).toBeGreaterThan(over(2.6) + .3); expect(over(2.6), h.id).toBeGreaterThan(2.4); }
});
test('the patrol walks its whole way on the fourth floor, over boards, past nobody, and over seven metres from the thieves', () => {
  const c = zone.camps.find((q) => q.walks)!, { by } = c.walks!; for (const f of c.bands.flat()) for (let k = 0; k <= 1; k += .02) {
    const x = f.at.x + by.x * k, y = f.at.y - .05, z = f.at.z + by.z * k; expect(stands(x, y, z) || beside(x, y, z), `${x.toFixed(2)} ${z.toFixed(2)}`).toBe(true); expect(z > c.box.min.z && z < c.box.max.z).toBe(true);
    for (const p of people.stands) if (Math.abs(p.at.y - y) < 1.5) expect(Math.hypot(p.at.x - x, p.at.z - z), p.id).toBeGreaterThan(2); for (const o of zone.camps) if (o !== c) expect(Math.hypot(o.mark.x - x, o.mark.y - y, o.mark.z - z), o.name).toBeGreaterThan(7);
  }
});
test('the broken stone beside the arrival stays out of the way, and sinks into the coarse face at its edges', () => {
  const { y: [y0, y1], z: [z0, z1] } = BEDS; for (let y = y0; y <= y1; y += .05) for (let z = z0; z <= z1; z += .05) expect(bedAt(y, z)).toBeLessThan(z < -131.4 ? .14 : NEAR);
  for (let z = z0; z <= z1; z += .1) expect(bedAt(y1, z)).toBeLessThan(0); for (let y = y0; y <= y1; y += .1) for (const z of [z0, z1]) expect(bedAt(y, z)).toBeLessThan(0);
});
// (from the ledge with the steel door one comes round the end of its rail and has to turn sharply on to the stair. Whoever ran on fell 24 m: mission 16, 24 December 2026)
test('nobody runs out over the topmost landing beside the stair, and the stair itself is free', async () => {
  const top = STAIR.landings[STAIR.open]!, flight = STAIR.flights[STAIR.open]!, boards = { x: top.x, y: top.y - .1, z: top.z, hx: top.deep / 2, hy: .1, hz: .75, tone: 'floor' as const }, place = new Place(await Physics.create(), { solids: [boards, ...shapes({ phone: false }).ground.solids], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries();
  /** he runs from the gap in the rail towards the flights' side, a little aslant as well */ const runs = (x: number, aside: number): number => { const h = new Climber(place, { x, y: top.y + .05, z: top.z - .1 }, 0), pad = new CodePad(); h.roams = true; for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; const look = { yaw: Math.atan2(aside, 1) + Math.PI, pitch: 0 }; pad.world(aside / Math.hypot(aside, 1), 1 / Math.hypot(aside, 1), look); h.tick(pad, look); place.phys.step(); } return h.pos.y; };
  for (const x of [-178.9, -178.4, -177.9, -177.3, -176.9, -176.5, -176.1]) for (const aside of [-.4, 0]) expect(runs(x, aside), `from ${x}, aslant ${aside}`).toBeGreaterThan(top.y - .1);
  expect(runs(flight.x, 0)).toBeLessThan(top.y - .5);
}, 60_000);
// (after the fight with the rope thieves he ran on to the south, over the corner that no rail closed, and fell 14 m: mission 16, 25 December 2026)
test('nobody runs out over the corner at the second row\'s south end, and the way past it stays free', async () => {
  const y = floorOf(1), board = (x0: number, x1: number, z0: number, z1: number) => ({ x: (x0 + x1) / 2, y: y - .15, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: .15, hz: (z1 - z0) / 2, tone: 'floor' as const });
  const place = new Place(await Physics.create(), { solids: [board(-180.17, -175.77, -98, -93.57), board(-182.5, -177, -94.8, -86), /* (the city's own rail along the boards' outer side) */ { x: -175.72, y: y + .55, z: -95.8, hx: .05, hy: .55, hz: 2.2, tone: 'wall' as const }, ...shapes({ phone: false }).ground.solids], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); place.phys.step(); place.phys.refreshQueries();
  const runs = (x: number, z: number, aside: number): { y: number; z: number } => { const h = new Climber(place, { x, y: y + .05, z }, 0), pad = new CodePad(), l = Math.hypot(aside, 1); h.roams = true; for (let t = 0; t < 1.5; t += M.tick) { pad.now += M.tick; const look = { yaw: Math.atan2(aside, 1) + Math.PI, pitch: 0 }; pad.world(aside / l, 1 / l, look); h.tick(pad, look); place.phys.step(); } return h.pos; };
  for (const [x, z] of [[-176.3, -95.6], [-177.2, -97.6], [-176.6, -94.5], [-176.7, -95]] as const) for (const aside of [0, .15, .4]) expect(runs(x, z, aside).y, `from ${x} ${z}, aslant ${aside}`).toBeGreaterThan(y - .1);
  for (const x of [-177.5, -178.2]) { const at = runs(x, -95.6, 0); expect(at.y, `past it at ${x}`).toBeGreaterThan(y - .1); expect(at.z, `past it at ${x}`).toBeGreaterThan(-91); }
}, 60_000);
