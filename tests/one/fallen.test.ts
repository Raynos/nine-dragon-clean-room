// The stair street after mission 6: the hill where the theatre stood is as high as in that mission's last picture, he walks up it and stands on it, and all
// that is to be found has a place there too.
import { beforeAll, expect, test } from 'vitest';
import type { PlaceParts } from '../../pages/one/types';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { DUG, HEAP, heapAt } from '../../src/one/m3/fallen';
import { fallen } from '../../src/one/m3/ground';
import { roofsFallen } from '../../src/one/m3/roofs';
import { RUBBLE } from '../../src/one/m6/ground';
import { Hands } from '../move/hands';

let parts: PlaceParts, place: Place;
beforeAll(async () => { parts = await roofsFallen({} as never); const { ground } = parts; place = new Place(await Physics.create(), { solids: ground.solids, anchors: ground.anchors ?? [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 16 } }); });

test('it is as high at the wall as the heap he saw', () => { expect(HEAP.wall).toBe(RUBBLE.wall); expect(heapAt(0)).toBeCloseTo(RUBBLE.wall, 5); expect(heapAt(HEAP.end)).toBe(HEAP.top); });
test('what is to be found has its mark there, and nobody falls from it', () => {
  const { views, hidden } = fallen.ground.finds!, names = [...views.map((v) => `view ${v.id}`), ...hidden.map((h) => `find ${h.id}`)];
  for (const n of names) { const { at, facing } = parts.marks[n]!, h = new Hands(place, at, parts.ground.catches, facing); h.run(0.8); const p = h.hero.pos; expect([n, h.hero.grounded, Math.hypot(p.x - at.x, p.z - at.z) < 0.15, Math.abs(p.y - at.y) < 0.15]).toEqual([n, true, true, true]); h.remove(); }
});
test('he walks up from the landing to the top without a jump, and no further than the hill goes', () => {
  for (const x of [-2.5, 0, 3.2]) {
    const { at } = fallen.mark, h = new Hands(place, { ...at, x }, parts.ground.catches); h.run(16, () => { h.stick(0, -1); return h.hero.pos.z < HEAP.back - 2; }); expect([x, h.hero.pos.z < HEAP.back - 1, Math.abs(h.hero.pos.y - HEAP.top) < 0.3]).toEqual([x, true, true]);
    h.run(3, () => { h.stick(0, -1); return false; }); expect(h.hero.pos.z).toBeGreaterThan(HEAP.end - 0.1); h.remove();
  }
});
test('he walks from the landing to the Night Market\'s door and back, down in the way they dug, and nothing lies on the door', () => {
  const door = fallen.ground.ways!.find((w) => w.to === 'night-market')!.from as { x: number; y: number; z: number }; expect(door.x > DUG.x0 + 0.5 && door.x < DUG.x1 - 0.5).toBe(true);
  for (const x of [1.4, 1.9, 2.4]) {
    const h = new Hands(place, { ...fallen.mark.at, x }, parts.ground.catches); h.run(12, () => { h.stick(0, -1); return h.hero.pos.z < 0.9; }); expect([x, h.hero.pos.z < 0.95, Math.abs(h.hero.pos.y) < 0.1, Math.hypot(h.hero.pos.x - door.x, h.hero.pos.z - door.z) < 1.2]).toEqual([x, true, true, true]);
    h.run(12, () => { h.stick(0, 1); return h.hero.pos.z > 15.5; }); expect([x, h.hero.pos.z > 15.4]).toEqual([x, true]); h.remove();
  }
});
test('nobody who fights stands where he comes in, and no contract asks for a gang that is gone', () => {
  const { camps, jobs, rares, spots, missions } = fallen.ground, z = [...Object.values(spots!).map((s) => s.at.z), missions!.z];
  for (const v of z) { expect(camps.filter((c) => v > c.box.min.z - 1 && v < c.box.max.z + 1).map((c) => c.id), `${v}`).toEqual([]); for (const r of rares) for (const s of Object.values(r.spots)) expect(Math.abs(s.z - v), r.id).toBeGreaterThan(5.5); }
  expect(camps.length).toBeGreaterThan(1); expect(JSON.stringify(jobs)).not.toContain('stair-street.landing');
});
test('whoever still lives there stands and walks below the hill, and the race and the way to the terrace are gone with the theatre', () => {
  const { people, ways } = fallen.ground, at = [...people!.stands.map((s) => s.at), ...people!.rounds!.flatMap((r) => r.along)]; expect(people!.stands.length).toBeGreaterThan(6); for (const p of at) expect(p.z).toBeGreaterThan(HEAP.out + 1);
  expect('races' in fallen.ground).toBe(false); expect(ways!.map((w) => w.to)).toEqual(['night-market', 'room-on-the-stair']);
});
