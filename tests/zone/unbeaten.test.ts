// The book of odds: which elites stand on the map for whoever has it.
import { expect, it } from 'vitest';
import { eliteOf, type Ground } from '../../src/zone/grounds';
import { unbeaten } from '../../src/zone/open/unbeaten';

const all = Object.values(import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../src/districts/*/zone.ts', { eager: true })).flatMap((m) => m.zone ?? m.zoneNow?.() ?? []);
it('marks each camp with an elite until he has beaten that elite, and no district he has not been told of', () => {
  const has = all.flatMap((g) => g.camps.filter((c) => c.bands.some((b) => b.some(eliteOf))).map((c) => c.id)), marks = unbeaten(all, {}, () => true); expect(has.length).toBeGreaterThan(5);
  expect(marks.map((m) => m.id.replace('/unbeaten', '')).sort()).toEqual([...has].sort());
  expect(unbeaten(all, { [`${has[0]}.strong`]: 1, [has[1]]: 9 }, () => true).length, 'emptying the camp is not enough').toBe(has.length - 1);
  expect(unbeaten(all, {}, () => false)).toEqual([]);
});
