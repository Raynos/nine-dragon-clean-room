// The arrow in the picture goes when he is at the thing itself. A corner of the way there is no such thing: beside one, whoever stood still had no arrow at all.
import { expect, it } from 'vitest';
import { Mmo, SHOWN } from '../../src/mmo/state';

const V = (x: number, y: number, z: number) => ({ x, y, z }), goal = V(100, 0, 0), gap = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const shown = (at: { x: number; y: number; z: number }, from: { x: number; y: number; z: number }) => { const m = new Mmo(); m.roads = [{ goal, at, long: 200 }]; return m.shows(goal, from)!; };
it('stands three metres off where a near corner lies, and at the corner itself when that is further', () => {
  for (const at of [V(1, 0, 0), V(0, 1, -2), V(-0.6, -1, 0.8)]) { const s = shown(at, V(0, 0, 0)); expect(gap(s, V(0, 0, 0))).toBeCloseTo(SHOWN, 5); expect(Math.atan2(s.x, s.z)).toBeCloseTo(Math.atan2(at.x, at.z), 5); expect(s.y).toBe(at.y); }
  expect(shown(V(0, 0, 8), V(0, 0, 0))).toEqual(V(0, 0, 8));
});
it('lets the thing itself be where it is, however near, also at the end of a way', () => {
  expect(shown({ ...goal }, V(99, 0, 0))).toEqual(goal); expect(new Mmo().shows(goal, V(99, 0, 0))).toEqual(goal); expect(new Mmo().shows(null, V(0, 0, 0))).toBeNull();
});
