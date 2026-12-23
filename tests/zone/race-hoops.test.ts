// What a race shows of itself (src/zone/open/races.ts): how wide its hoops are, and the line before the start.
import { expect, it } from 'vitest';
import { RACE } from '../../src/districts/kite-roofs/race';
import { PORTERS } from '../../src/districts/west-market/porters';
import { before, hoopsOf } from '../../src/zone/open/races';

it('a race that says nothing of its hoops keeps them as they were: 1.35 m, and 1.755 m where he flies', () => {
  for (const r of [RACE, PORTERS]) {
    const all = hoopsOf(r); expect(all.length).toBe(r.course.gates.length);
    for (const [i, g] of r.course.gates.entries()) expect(all[i]).toEqual(g.flown ? { at: g.at, yaw: g.yaw, wide: 1.35 * 1.3, wire: 4.6 } : { at: g.at, yaw: g.yaw, wide: 1.35, foot: g.at.y - r.stands });
  }
});
it('a gate in a narrow place has a hoop of its own size, and what counts stays as near', () => {
  const at = { x: 0, y: 1.1, z: 0 }, course = { ...RACE.course, gates: [{ at, r: 1, yaw: 0, wide: .8 }, { at, r: 3, yaw: 0, flown: true as const, wide: 1.2 }] };
  expect(hoopsOf({ course, stands: 1.1 })).toEqual([{ at, yaw: 0, wide: .8, foot: 0 }, { at, yaw: 0, wide: 1.2, wire: 4.6 }]);
});
it('only a race with a post speaks of the hook before the start', () => {
  expect(before(RACE, 'desktop')).toBe('The clock starts when you move'); expect(before(PORTERS, 'desktop')).toBe('There and back. Go easy round the turns');
  const posts = [{ id: 'a', at: { x: 0, y: 0, z: 0 }, arm: [1, 0] as const, land: { x: 0, y: 0, z: 0 } }];
  expect(before({ posts }, 'touch')).toContain('hook button'); expect(before({ posts }, 'desktop')).toMatch(/^Hook up to the green lantern: ./);
});
