import { expect, test } from 'vitest';
import { FLOORS, SILL, STOREY, TOWER } from '../../src/districts/new-tower/plan';
import { ofTower, thrown, wakes } from '../../src/fronts/plain';

const some = [...Array(3)].flatMap((_, no) => [...Array(50)].flatMap((_, k) => [...Array(16)].map((_, own) => ({ no, storey: 87 + k, own: own * 16 + 3 })))), y = (s: number): number => s * 3;
test('on the New Tower whoever has a light on from afar has it on near by, and over four windows in ten are lit', () => {
  let lit = 0; for (const { no, storey, own } of some) { const t = thrown(no, storey, own, y(storey)), q = wakes(t, 99, .3, storey, true); if (t.behind.lit) { expect(q.lit).toBeGreaterThan(0); expect(q.hue).toEqual(t.behind.hue); } if (q.lit) lit++; }
  expect(lit / some.length).toBeGreaterThan(.4); expect(lit / some.length).toBeLessThan(.55);
});
test('that rule is the tower\'s homes\' alone, all the way round and up', () => {
  for (let n = 0; n < TOWER.slices; n++) for (const f of [1, FLOORS - 1]) { const a = n / TOWER.slices * 2 * Math.PI; expect(ofTower(TOWER.x + Math.cos(a) * 40, SILL[1] + f * STOREY, TOWER.z + Math.sin(a) * 40)).toBe(true); }
  expect(ofTower(TOWER.x + 40, 252, TOWER.z)).toBe(false); expect(ofTower(63, 270, 140)).toBe(false); expect(ofTower(170, 220, 40)).toBe(false);
});
