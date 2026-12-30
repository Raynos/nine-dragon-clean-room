// The glint over a find: as it was at hand, no star over the street from afar.
import { expect, it } from 'vitest';
import { finds } from '../../src/districts/dragon-gate/finds';
import { glintAt, unbegun } from '../../src/zone/open/explore';
import { NECK } from '../../src/districts/dragon-gate/plan';

it('puts the cane case against a rail, keeping Open and Get in out of each other’s reach', () => {
  const { at, facing } = finds.hidden.find((q) => q.id === 'lookout')!.on!;
  const x = at.x - Math.sin(facing) * .35, z = at.z - Math.cos(facing) * .35;
  expect(NECK.some(([l, r, f, b, y]) => Math.abs(y + .05 - at.y) < .01 &&
    x > l + .3 && x < r - .3 && z > f + .31 && z < b - .31)).toBe(true);
  expect(Math.hypot(at.x + 8.9, at.z - 74.7)).toBeGreaterThan(1.5 + 3.2);
  expect(Math.abs(x + 8.9)).toBeGreaterThan(1.7);
});

it('is a metre wide up to forty metres off, fades from there, and is gone at sixty', () => {
  for (const d of [3, 14, 25, 40]) expect(glintAt(d), `${d} m`).toEqual({ wide: 1, light: 1 });
  expect(glintAt(50).wide).toBeCloseTo(1.25); expect(glintAt(50).light).toBeCloseTo(0.5); expect(glintAt(60)).toEqual({ wide: 0, light: 0 });
});
it('over the view point beside a new player no light stands until he has begun mission 1, and with an older save it is there', () => {
  const quests = (at: string | null, done = false) => ({ done: () => done, step: () => (at ? { id: at } : null), book: { get: () => ({ steps: [{ id: 'first' }, { id: 'then' }] }) } });
  expect(unbegun(quests('first'), 'm1')).toBe(true); expect(unbegun(quests('then'), 'm1')).toBe(false); expect(unbegun(quests(null, true), 'm1')).toBe(false); expect(unbegun(quests(null), 'm1')).toBe(false);
  expect(finds.views.filter((v) => v.unlit).map((v) => v.id)).toEqual(['opening']);
});
