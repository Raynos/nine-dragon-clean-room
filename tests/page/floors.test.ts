import { beforeAll, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { drawnOf } from '../../src/page/drawn';
import { buildFloors, KINDS, stripAt } from '../../src/page/grounds/floors';
import { solidsOf, type CityPiece } from '../../src/page/pieces';

let phys: Physics; beforeAll(async () => { phys = await Physics.create(); });
const under = (p: Physics, x: number, y: number, z: number): string | null => { const h = p.below(x, y + 0.3, z, 1); return h && (h.floor ?? 'stone'); };

it('says what the floor under his feet is made of, on each of the six', async () => {
  const p = await Physics.create(); new Place(p, buildFloors().geo);
  expect(KINDS.map((_, i) => { const a = stripAt(i); return under(p, a.x, a.y, a.z); })).toEqual([...KINDS]);
  // (on the line between two strips it is one of the two, never nothing)
  for (let i = 1; i < KINDS.length; i++) { const a = stripAt(i), b = stripAt(i - 1); expect([KINDS[i], KINDS[i - 1]]).toContain(under(p, (a.x + b.x) / 2, a.y, 0)); }
});
it('still knows it when other solids have come and gone, and forgets it with the solid itself', () => {
  const box = (x: number, floor?: 'wood' | 'metal') => ({ x, y: 9, z: 0, hx: 1, hy: 1, hz: 1, ...(floor ? { floor } : {}) });
  phys.addCell('0,0,0', { boxes: [box(0, 'wood'), box(4), box(8, 'metal')], tris: { verts: [20, 10, -2, 20, 10, 2, 24, 10, 0], idx: [0, 1, 2], floor: 'dirt' } }); phys.refreshQueries();
  const all = (): (string | null)[] => [0, 4, 8, 21].map((x) => under(phys, x, 10, 0)); expect(all()).toEqual(['wood', 'stone', 'metal', 'dirt']);
  for (let i = 0; i < 5; i++) { phys.addCell('0,0,1', { boxes: Array.from({ length: 50 }, (_, k) => box(40 + k * 3, 'metal')) }); phys.world.step(); phys.removeCell('0,0,1'); phys.world.step(); } expect(all()).toEqual(['wood', 'stone', 'metal', 'dirt']);
  // the places of the old ones in Rapier's lists are free now: a stone box that takes one is stone
  phys.removeCell('0,0,0'); phys.addCell('0,0,2', { boxes: [box(0), box(4), box(8)] }); phys.refreshQueries(); expect(all()).toEqual(['stone', 'stone', 'stone', null]);
});
it('takes it from what a city piece shows, or else from what it is made of; and from what is painted on it', () => {
  const kind = (mat: string | null, surface?: number): string => solidsOf({ id: 'a', kind: 'slab', g: 'g', dist: 0, shape: 'box', c: [0, 60, 0], size: [4, 1, 4], yaw: 0, mat, ...(surface === undefined ? {} : { look: { surface } }) } satisfies CityPiece, 0)[0].floor ?? 'stone';
  expect([kind('rc', 0), kind('steel', 3), kind('timber', 11), kind('lattice'), kind('timber'), kind(null)]).toEqual(['stone', 'metal', 'wood', 'metal', 'wood', 'stone']);
  // paving on a steel deck; a house front (1) says nothing about the floor
  expect([kind('steel', 2), kind('steel', 1)]).toEqual(['stone', 'metal']);
  const { solids } = drawnOf({ city: 'a', counts: { rows: 3, bars: 0 }, rows: [3, 11, 14].map((s) => [0, 60, 0, 1, 1, 1, 0, 0, s, 1]), bars: [] }); expect(solids.map((s) => s.floor ?? 'stone')).toEqual(['metal', 'wood', 'stone']);
});
