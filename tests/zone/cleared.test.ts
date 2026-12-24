// Pieces of the city go out of it while he plays (cleared.ts): what lies wholly in the boxes, in every cell that comes in, and all of it comes back but what others took out.
import { expect, it } from 'vitest';
import { Physics, type BoxCol } from '../../src/core/physics';
import type { CellId } from '../../src/core/space';
import { Cleared } from '../../src/zone/city/cleared';

const CELL = '0,0,0' as CellId, box = (x: number, hx: number): BoxCol => ({ x, y: 1, z: 0, hx, hy: 1, hz: 1 });
it('takes out what lies wholly in the boxes, in a cell that came again too, and gives back only its own', async () => {
  const phys = await Physics.create(), geo = { boxes: [box(0, 1), box(5, 1), box(12, 4)] }, on = (): boolean[] => { const all: { x: number; on: boolean }[] = []; for (const h of phys.bodiesOf(CELL)) { const b = phys.world.getRigidBody(h); for (let i = 0; i < b.numColliders(); i++) { const c = b.collider(i); all.push({ x: c.translation().x, on: c.isEnabled() }); } } return all.sort((a, b) => a.x - b.x).map((c) => c.on); };
  const cleared = new Cleared(phys, (boxes) => (boxes.length ? [CELL] : [])), around = [{ min: { x: -2, y: -1, z: -2 }, max: { x: 9, y: 3, z: 2 } }];
  phys.addCell(CELL, geo); expect(on()).toEqual([true, true, true]); cleared.set('a', around); /* (the third reaches out of it) */ expect(on()).toEqual([false, false, true]);
  phys.removeCell(CELL); cleared.tick(); phys.addCell(CELL, geo); expect(on()).toEqual([true, true, true]); cleared.tick(); expect(on()).toEqual([false, false, true]);
  cleared.set('b', around); cleared.set('a', null); expect(on(), 'the other still has them out').toEqual([false, false, true]); cleared.set('b', null); expect(on()).toEqual([true, true, true]);
  const third = phys.world.getRigidBody(phys.bodiesOf(CELL)[0]!).collider(1); third.setEnabled(false); cleared.set('a', around); cleared.set('a', null); expect(on(), 'taken out by somebody else').toEqual([true, false, true]);
});
