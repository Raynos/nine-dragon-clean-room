// Ground that is put in is there for a query only after a step, and now and then not even after one of no length. Whoever felt his floors before that lacked it for good: a foe who touches down there counts as lost,
// and mission 18's duel stood empty (floor forty, 24 December 2026). So the grid feels anew where one can stand and it has nothing.
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { GridNav } from '../../src/foes/nav';

const BOX = { min: { x: -4, y: -1, z: -4 }, max: { x: 14, y: 3, z: 4 } }, FLOOR = { x: 0, y: -.1, z: 0, hx: 4.5, hy: .1, hz: 5 }, NEXT = { x: 10, y: -.1, z: 0, hx: 3, hy: .1, hz: 5 }, HERE = { x: 1, y: 0, z: 1 }, THERE = { x: 10, y: 0, z: 1 };
const world = async (first: readonly (typeof FLOOR)[], late: readonly (typeof FLOOR)[]): Promise<GridNav> => { const phys = await Physics.create(); if (first.length) { phys.addStatic(first); phys.step(); } if (late.length) phys.addStatic(late); const nav = new GridNav(phys, BOX); phys.step(); return nav; };
it('a grid felt before any ground was seen has it as soon as somebody asks', async () => {
  const nav = await world([], [FLOOR]); expect(nav.pos.length).toBe(0); expect(nav.nearest(HERE, .9)).not.toBeNull(); expect(nav.lineClear(HERE, { x: -2, y: 0, z: -2 })).toBe(true);
});
it('and one that lacks only the floor that came last, for a way as well', async () => {
  const nav = await world([FLOOR], [NEXT]), had = nav.pos.length; expect(had).toBeGreaterThan(50); expect(nav.path(THERE, { x: 11, y: 0, z: -2 })).not.toBeNull(); expect(nav.pos.length).toBeGreaterThan(had); expect(nav.nearest(HERE, .9)).not.toBeNull();
});
it('where nobody can stand it is not felt again', async () => {
  const nav = await world([FLOOR], []), had = nav.pos; expect(nav.nearest(THERE, .9)).toBeNull(); expect(nav.nearest({ x: 1, y: 2.5, z: 1 }, .9)).toBeNull(); expect(nav.pos).toBe(had); expect(nav.nearest({ x: 90, y: 0, z: 0 })).toBeNull();
});
