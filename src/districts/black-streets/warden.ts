// Fok on his round, in the bay after the eighth arch. The street leads to him from both of its ends, down its middle from arch to arch; whoever is in the
// street above comes along it to the well at the eighth arch, and down its two flights.
import type { Warden } from '../../zone/wardens';
import { FLOOR, UPPER, spot } from './where';

const lane = (...arches: readonly number[]) => arches.map((n) => spot(n, 0, 0).at), HE = spot(8, 3.6, -0.3).at;
const at = (x: number, up: number, z: number) => ({ x, y: FLOOR + up + 0.05, z }), above = (...all: readonly (readonly [x: number, z: number])[]) => all.map(([x, z]) => at(x, UPPER.up, z));
const DOWN = [...above([-52.2, 108.2], [-54.6, 108.4], [-56, 108.8]), at(-56, 4, 115.7), at(-54.55, 4, 115.7), at(-54.55, 0.25, 109), at(-54.6, 0, 108.4), at(-52.2, 0, 108.2), HE];
export const warden: Warden = {
  id: 'fok', name: 'Fok', levels: [12, 14],
  ways: [
    [...lane(12, 11, 10, 9), HE], [...lane(5, 6, 7, 8), HE],
    [...above([-58, 143.3], [-55.2, 138.6], [-52, 131.5], [-51, 122], [-51, 112.5]), ...DOWN], [...above([-58, 87.5], [-55.5, 95], [-52.5, 103.5]), ...DOWN],
  ],
};
