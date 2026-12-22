// Station Road (D24): its street has no fault, lorries can pass, and the railing keeps its gaps.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/station-road/card';
import { GAPS, PIECES } from '../../src/districts/station-road/edge';
import { PLAN, RAILS, Y } from '../../src/districts/station-road/plan';
import { HALL, inHall, RING } from '../../src/districts/station-road/hall';
import { people } from '../../src/districts/station-road/people';
import { bays } from '../../src/districts/station-road/station';
import { LAMPS, LONG, LORRIES, on, stands } from '../../src/districts/station-road/things';
import { zone } from '../../src/districts/station-road/zone';
import { faults, onWay } from '../../src/look/street/plan';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('a lane 5 m wide stays free of everything that stands on the road, for a lorry', () => {
  for (const { name, at, half } of stands()) expect(onWay(PLAN.way, at[0], at[2]).off - half, name).toBeGreaterThan(2.2);
  expect(Math.max(...LAMPS)).toBeLessThan(LONG);
});
test('the railing stands at the drop on every metre but the gaps', () => {
  const long = RAILS.reduce((n, [a, b, c, d]) => n + Math.hypot(c - a, d - b), 0), railed = PIECES.reduce((n, p) => n + p.wide, 0);
  expect(railed).toBeGreaterThan(long - GAPS.length * 7); expect(railed).toBeLessThan(long - GAPS.length * 2);
  for (const [z] of GAPS) expect(PIECES.every((p) => Math.abs(p.at[2] - z) > 1.5)).toBe(true);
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
test('people have room: 0.7 m from one another, and nobody walks through what stands on the road', () => {
  const all = people.stands; all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.id} and ${b.id}`).toBeGreaterThan(.7)));
  for (const r of people.rounds) { for (const s of r.stops) expect(r.along[s.at], `${r.id} stops`).toBeDefined(); for (const p of r.along) for (const q of stands()) expect(Math.hypot(p.x - q.at[0], p.z - q.at[2]), `${r.id} and ${q.name}`).toBeGreaterThan(.95); }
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
  for (const j of zone.jobs) expect(zone.camps.some((c) => j.counts({ den: c.id } as never)), j.name).toBe(true);
});
