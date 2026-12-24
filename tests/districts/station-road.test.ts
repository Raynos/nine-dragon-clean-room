// Station Road (D24): its street has no fault, lorries can pass, and the railing keeps its gaps.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/station-road/card';
import { GAPS, PIECES, solids as edges } from '../../src/districts/station-road/edge';
import { HOUSES, PLAN, RAILS, Y } from '../../src/districts/station-road/plan';
import { HALL, hall, inHall, RING } from '../../src/districts/station-road/hall';
import { Shape } from '../../src/look/parts/shape';
import { people } from '../../src/districts/station-road/people';
import { gather } from '../../src/zone/gather';
import { bays } from '../../src/districts/station-road/station';
import { LUGGAGE, luggageSolids } from '../../src/districts/station-road/luggage';
import { STALL } from '../../src/districts/station-road/stall';
import { LAMPS, LONG, LORRIES, on, stands } from '../../src/districts/station-road/things';
import { WALLS } from '../../src/districts/station-road/walls';
import { zone } from '../../src/districts/station-road/zone';
import { Edge } from '../../src/zone/city/edge';
import { QUIET } from '../../src/zone/grounds';
import { card as lift } from '../../src/districts/kite-lift/card';
import { OPENING } from '../../src/districts/kite-lift/where';
import { faults, onWay } from '../../src/look/street/plan';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('a lane 5 m wide stays free of everything that stands on the road, for a lorry', () => {
  for (const { name, at, half } of stands()) expect(onWay(PLAN.way, at[0], at[2]).off - half, name).toBeGreaterThan(2.2);
  expect(Math.max(...LAMPS)).toBeLessThan(LONG);
});
test('the railing stands at the drop on every metre', () => {
  const long = RAILS.reduce((n, [a, b, c, d]) => n + Math.hypot(c - a, d - b), 0), railed = PIECES.reduce((n, p) => n + p.wide, 0);
  /* (but for the landing of the lift to the Kite Roofs, once that is open) */ expect(GAPS).toEqual(lift.open ? [OPENING] : []); expect(long - railed).toBeLessThan(lift.open ? 2.5 : .1);
});
test('the plain paving is covered, and what lies under the road is not', () => {
  const [road] = card.covers!; expect(road!.max.y).toBeGreaterThan(Y); expect(road!.min.y).toBeGreaterThan(Y - 1.2);
  const [x, , z] = on(LONG / 2, 0).at; expect(x > road!.min.x && x < road!.max.x && z > road!.min.z && z < road!.max.z).toBe(true);
});
test('one can walk up the steps into the station: only its doorway is open', () => {
  const door = 12.05, shut = bays(); for (const b of shut) expect(Math.abs(b.z - door)).toBeGreaterThan(b.hz + .9);
  expect(shut).toHaveLength(4); for (const { name, at, half } of stands()) if (at[0] > 180 && at[0] < 190.3) expect(Math.abs(at[2] - door) - half, name).toBeGreaterThan(.9);
});
test('nothing stands inside the foot of a railway pier', () => { for (const { name, at } of stands()) for (const z of [6.9, -8.3]) expect(Math.max(Math.abs(at[0] - 186), Math.abs(at[2] - z)), name).toBeGreaterThan(3.3); });
test('the people in the middle distance stand in nothing, and walk through nothing', () => {
  const { stands: more, rounds } = gather(people as unknown as Parameters<typeof gather>[0], people.crowd), walks = people.rounds.filter((r) => r.crowd), at = [...more.filter((q) => !q.seat).map((q) => ({ id: q.id, p: q.at })), ...[...rounds, ...walks].flatMap((r) => r.along.flatMap((p, i) => { const b = r.along[i + 1] ?? p; return [0, .25, .5, .75].map((k) => ({ id: r.id, p: { x: p.x + (b.x - p.x) * k, y: p.y, z: p.z + (b.z - p.z) * k } })); }))];
  expect(more.length + rounds.length + walks.length).toBeGreaterThan(20); for (const { id, p } of at) { expect(Math.hypot(p.x - STALL.at[0], p.z - STALL.at[2]), `${id} and the stall`).toBeGreaterThan(1.75); expect(Math.hypot(p.x - LUGGAGE.at[0], p.z - LUGGAGE.at[2]), `${id} and the luggage counter`).toBeGreaterThan(1.75); for (const q of stands()) expect(Math.hypot(p.x - q.at[0], p.z - q.at[2]) - q.half, `${id} and ${q.name}`).toBeGreaterThan(.2); for (const a of LAMPS) { const [x, , z] = on(a, -3.62).at; expect(Math.hypot(p.x - x, p.z - z), `${id} and a lamp`).toBeGreaterThan(.5); } }
});
test('at left luggage he and the seller stand free, face each other, and the counter is between them', () => {
  const { trader, 'trader-keeper': keeper } = zone.spots!, a = trader!.at, b = keeper!.at; expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(1.95, 1); expect(Math.abs(Math.cos(trader!.facing) + Math.cos(keeper!.facing))).toBeLessThan(.01);
  for (const p of [a, b]) for (const q of luggageSolids()) { const t = 2 * Math.atan2(q.rot!.y, q.rot!.w), dx = p.x - q.x, dz = p.z - q.z, u = Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) - q.hx, v = Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) - q.hz; expect(Math.max(u, v)).toBeGreaterThan(.36); }
});
test('nobody stands within 5 m of where he comes up the road from the south', () => {
  const { x, z } = card.spots.road!.at, { stands: more } = gather(people as unknown as Parameters<typeof gather>[0], people.crowd); for (const q of [...people.stands, ...more]) expect(Math.hypot(q.at.x - x, q.at.z - z), q.id).toBeGreaterThan(5);
});
test('people have room: 0.7 m from one another, and nobody walks through what stands on the road', () => {
  const all = people.stands, there = (q: { hours?: readonly [number, number] | undefined }, h: number): boolean => !q.hours || (q.hours[0] < q.hours[1] ? h >= q.hours[0] && h < q.hours[1] : h >= q.hours[0] || h < q.hours[1]), meet = (a: (typeof all)[number], b: (typeof all)[number]): boolean => Array.from({ length: 48 }, (_, h) => h / 2).some((h) => there(a, h) && there(b, h));
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => meet(a, b) && expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id}`).toBeGreaterThan(.7)));
  for (const r of people.rounds) { for (const s of r.stops) expect(r.along[s.at], `${r.id} stops`).toBeDefined(); for (const p of r.along) for (const q of stands()) expect(Math.hypot(p.x - q.at[0], p.z - q.at[2]), `${r.id} and ${q.name}`).toBeGreaterThan(.95); }
});
test('whoever comes by train has 2 m of room, and so has the travel post at his right hand', () => {
  const { at, facing } = card.spots.travel!, post = { x: at.x - Math.cos(facing) * 1.2, z: at.z + Math.sin(facing) * 1.2 };
  for (const [p, room] of [[at, 2], [post, 1.5]] as const) {
    for (const q of people.stands) expect(Math.hypot(q.at.x - p.x, q.at.z - p.z), q.id).toBeGreaterThan(room);
    for (const q of stands()) expect(Math.hypot(q.at[0] - p.x, q.at[2] - p.z) - q.half, q.name).toBeGreaterThan(room - .5);
  }
  // and nobody stands in the picture of his arrival: the lens is 3.5 m behind him
  for (const q of people.stands) { const dx = q.at.x - at.x, dz = q.at.z - at.z, back = -(dx * Math.sin(facing) + dz * Math.cos(facing)), side = Math.abs(dx * Math.cos(facing) - dz * Math.sin(facing)); expect(back > 0 && back < 5 && side < 1.5, `${q.id} stands before the lens`).toBe(false); }
});
test("Tsang's marks lie where the ring and the hall are", () => {
  const near = (name: string, x: number, y: number, z: number): void => { const a = card.spots[name]!.at, b = inHall(x, y, z); expect(Math.hypot(a.x - b.x, a.y - b.y - .05, a.z - b.z), name).toBeLessThan(.02); };
  near('tsang', RING.x, RING.up, RING.z); near('tsang-in', -4.4, 0, -1.9); near('tsang-rope', RING.x - RING.half + .54, RING.up, RING.z - RING.half + .5); near('tsang-brother', -1.2, 0, HALL.z0 + .45);
});
test('the gangs stand on free ground in their own camps, away from the hall, and nobody strolls through them', () => {
  const door = card.spots.travel!.at;
  for (const c of zone.camps) {
    expect(Math.hypot(c.mark.x - door.x, c.mark.z - door.z), c.name).toBeGreaterThan(20); const inside = (p: { x: number; z: number }): boolean => p.x > c.box.min.x && p.x < c.box.max.x && p.z > c.box.min.z && p.z < c.box.max.z;
    for (const p of [...people.stands.map((q) => q.at), ...people.rounds.flatMap((q) => q.along)]) expect(inside(p), `${c.name} ${p.x} ${p.z}`).toBe(false);
    for (const b of c.bands) { expect(b.length).toBeGreaterThanOrEqual(3); for (const { at } of b) {
      expect(inside(at)).toBe(true); for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1); for (const q of stands()) expect(Math.hypot(at.x - q.at[0], at.z - q.at[2]) - q.half, `${c.name} and ${q.name}`).toBeGreaterThan(.6);
      for (const z of [6.9, -8.3]) expect(Math.max(Math.abs(at.x - 186), Math.abs(at.z - z)), c.name).toBeGreaterThan(3.8); for (const q of LORRIES) expect(Math.hypot(at.x - on(q.along, q.across).at[0], at.z - on(q.along, q.across).at[2]), `${c.name} and a lorry`).toBeGreaterThan(1.7);
    } }
  }
  for (const j of zone.jobs.filter((x) => !x.work)) expect(zone.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
});
test("the slot of the hall's stair: solid steps from the road to its floor, a solid rail round three sides, and open where one goes down", () => {
  const { x0, x1, end, z0, z1, top } = HALL.stair, mid = (z0 + z1) / 2, treads = hall(new Shape()), rails = edges();
  const holds = (all: readonly { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { y: number; w: number } }[], p: { x: number; z: number }, grown = 0) => all.filter((q) => { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = p.x - q.x, dz = p.z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) <= q.hx + grown && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) <= q.hz + grown; });
  let was = 0; for (let x = x0 + .1; x < x1 + .1; x += (x1 - x0) / 38) for (const z of [z0 + .1, mid, z1 - .1]) { const on = holds(treads, inHall(x, 0, z)); expect(on.length, `a step at ${x.toFixed(2)}`).toBeGreaterThan(0); const y = Math.max(...on.map((q) => q.y + q.hy)) - HALL.at[1]; expect(y - was).toBeLessThan(.2); expect(y).toBeGreaterThan(was - .01); was = y; }
  expect(Math.abs(HALL.at[1] + was - (Y + .1)), 'the last step is level with the verge').toBeLessThan(.06);
  const railed = (x: number, z: number): boolean => holds(rails, inHall(x, 0, z), .03).some((q) => q.y - q.hy < HALL.at[1] + top + .1 && q.y + q.hy > HALL.at[1] + top + 1);
  for (let x = end; x < x1 - .25; x += .1) for (const z of [z0 - .14, z1 + .14]) expect(railed(x, z), `the long side at ${x.toFixed(2)}`).toBe(true); for (let z = z0; z <= z1; z += .1) expect(railed(end - .14, z), 'behind the landing').toBe(true);
  for (let z = z0 + .15; z < z1 - .1; z += .1) expect(railed(x1 + .1, z), 'the way in').toBe(false);
});
test('beside the shutters at both ends no ground is open: the walls begin at the shutter, and reach the last house', () => {
  const ends = (to: string): [number, number][] => { const w = card.ways!.find((q) => q.to === to)!, c = Math.cos(w.facing) * w.wide / 2, s = Math.sin(w.facing) * w.wide / 2; return [[w.at.x + c, w.at.z - s], [w.at.x - c, w.at.z + s]]; };
  for (const [i, to] of ['station-road-north', 'station-road-south'].entries()) {
    const { from, to: end } = WALLS[i]!, far = Math.min(...ends(to).map(([x, z]) => Math.hypot(from[0] - x, from[1] - z))); expect(far, to).toBeLessThan(.45);
    const corner = HOUSES.flatMap((h) => [h.left, h.right]).reduce((n, [x, z]) => Math.min(n, Math.hypot(end[0] - x, end[1] - z)), 99); expect(corner, `${to}, at the house`).toBeLessThan(1.1);
    const other = ends(to).map(([x, z]) => Math.min(...PIECES.map((q) => Math.hypot(q.at[0] - x, q.at[2] - z)))); expect(Math.min(...other), `${to}, at the railing`).toBeLessThan(1.4);
  }
});
test('whoever falls off the road is set back, and whoever walks down to the hall is not', () => {
  const edge = new Edge([{ ...card, open: true }]);
  for (const [x, y, z] of [[178, 242, 37], [171, 242, 31], [135, 246.8, -43]] as const) expect(edge.inside({ x, y, z }), `${x}`).toBe(false);
  const { x0, x1, z0, z1, top } = HALL.stair; for (let k = 0; k <= 1; k += .05) expect(edge.inside(inHall(x0 + (x1 - x0) * k, top * k, (z0 + z1) / 2)), `${k}`).toBe(true);
  for (const { at } of Object.values(card.spots)) expect(edge.inside(at)).toBe(true);
});
test('where he gets up there is room round him and his lens, and no gang near', () => {
  const { x, z } = card.spots.rise!.at; for (const { name, at, half } of stands()) expect(Math.hypot(at[0] - x, at[2] - z) - half, name).toBeGreaterThan(3);
  for (const { mark, name } of zone.camps) expect(Math.hypot(mark.x - x, mark.z - z), name).toBeGreaterThan(25);
});
test('nobody follows him to the station or to the noodle cart, and every gang, the patrol\'s way and Tsang\'s ring lie outside that quiet ground', () => {
  const quiet = zone.quiet!; expect(quiet).toHaveLength(2); expect(quiet[0]).toBe(card.spots.travel!.at); expect(quiet[1]).toBe(zone.spots!.noodles!.at);
  for (const q of quiet) {
    for (const c of zone.camps) { const { min, max } = c.box!, off = (['x', 'z'] as const).map((k) => Math.max(min[k] - q[k], 0, q[k] - max[k])); expect(Math.hypot(...off), c.id).toBeGreaterThan(QUIET); }
    const t = card.spots.tsang!.at; expect(Math.hypot(t.x - q.x, t.y - q.y, t.z - q.z)).toBeGreaterThan(QUIET);
  }
});

test('the railing between the hall\'s landing and the tea counter is out of the way, whole', () => {
  // (a piece goes only when the circle round it lies in a `gone` box: src/zone/city/undress.ts)
  for (const z of [11.5, 12.3]) { const r = Math.hypot(.78, .1) / 2; expect((card.gone ?? []).some(({ min, max }) => 200.67 - r >= min.x && 200.67 + r <= max.x && 251.4 >= min.y && 252.5 <= max.y && z - r >= min.z && z + r <= max.z), `the rail at ${z}`).toBe(true); }
});
test('from the travel stop one comes past the noodle stall to the tea counter: nothing stands in the passage', () => {
  // (the ticket office stood so near the stall that nobody came through)
  // (from the stop, and from the road round the stall's other side: between the board and the stall nobody fits)
  const all = stands(); for (const way of [[[186, 12.9], [187, 16.9], [188.6, 18.7], [189.6, 19.9], [194, 20.2]], [[184.1, 19], [184.5, 20], [186.4, 20.6], [187.7, 20.84], [188.7, 20.05], [189.6, 19.9]]] as const)
  way.slice(1).forEach(([bx, bz], i) => { const [ax, az] = way[i]!; for (let k = 0; k <= 1; k += .1) { const x = ax + (bx - ax) * k, z = az + (bz - az) * k; for (const q of all) expect(Math.hypot(q.at[0] - x, q.at[2] - z) - q.half, `${q.name} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.4);
    const t = STALL.turn * Math.PI / 180, dx = x - STALL.at[0], dz = z - STALL.at[2], u = Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) - STALL.half[0], v = Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) - STALL.half[2]; expect(Math.max(u, v), `the stall at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.4); } });
});
test('three have a day of their own: morning, noon, evening and night, never twice at once, on free ground, and whom the contract asks is always there', () => {
  const named = people.stands.filter((q) => q.name), names = [...new Set(named.map((q) => q.name))]; expect(names).toEqual(expect.arrayContaining(['Porter', 'Clock winder', 'Passenger'])); expect(names.length).toBe(3);
  for (const n of names) { const own = named.filter((q) => q.name === n), at = (h: number): number => own.filter(({ hours: [a, b] = [0, 24] }) => (a < b ? h >= a && h < b : h >= a || h < b)).length; for (const h of [8, 13, 17, 20, 23]) expect(at(h), `${n} at ${h}`).toBe(1); for (let h = 0; h < 24; h += .5) expect(at(h), `${n} at ${h}`).toBeLessThan(2); expect(new Set(own.map((q) => q.voice)).size).toBe(1); }
  for (const p of named.filter((q) => !q.seat)) for (const q of stands()) expect(Math.hypot(p.at.x - q.at[0], p.at.z - q.at[2]) - q.half, `${p.id} and ${q.name}`).toBeGreaterThan(.2);
  for (const id of ['tickets-1', 'waits-1', 'looks-out', 'tally-1']) { const q = people.stands.find((p) => p.id === id); expect(q, id).toBeDefined(); expect(q!.hours, id).toBeUndefined(); }
});
