import { expect, it } from 'vitest';
import { newGear, wornOf } from '../../src/game/items';

it('keeps the coat and all other gear while Runner gives up half its added health', () => {
  const gear = newGear();
  gear.worn.coat = { id: gear.next++, base: 'plate-coat', grade: 1, level: 4 };
  gear.worn.bow = { id: gear.next++, base: 'crossbow-string', grade: 2, level: 7 };
  const kept = structuredClone(gear), ordinary = wornOf(gear, 4);
  expect(ordinary.health).toBeGreaterThan(1);
  expect(ordinary.fit).toBeUndefined();
  expect(wornOf(gear, 4, 'runner')).toEqual({ ...ordinary, fit: 'runner', health: Math.floor(ordinary.health / 2) });
  for (const fit of ['guard', 'arc'] as const) expect(wornOf(gear, 4, fit)).toEqual({ ...ordinary, fit });
  expect(gear).toEqual(kept);
});
