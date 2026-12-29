// Z13c, Under the Last Roof (level 20): a dungeon inside the city, behind an open door. The tower behind the last street carries the highest roof, and in it stand the machines that make wind into light.
// (The ten lines of the district are in ../engine-row.) What is true only here: every floor has something that moves, and one gets up by it; the way out is over the edge of the roof.
import type { Mark } from '../../../pages/one/types';
import type { Card } from '../../zone/city/district';
import { CARVED, DOOR, FLOORS, GAP, LIFTS, ROOF, SHAFT, X0, WIDE, Z0, DEEP, x, z } from './where';

const mark = (i: number, a: number, c: number, facing: number): Mark => ({ at: { x: x(a), y: FLOORS[i]! + .05, z: z(c) }, facing: facing * Math.PI / 180 });
const W = [-216.1, -182.9, -156.5, -131.9] as const, TOP = FLOORS[ROOF];
// The public stair doubles back on the south face. Its inward flights already run beside
// the tower. The four outward returns are on a second stringer, centred on z = −126.322.
// Follow the slope between the two 2.5 m turns, leaving the fittings on the landings alone.
const outside = [1, 3, 5, 7].flatMap(i => Array.from({ length: 5 }, (_, j) => {
  const x = -209.52 + j * 4, rise = (FLOORS[i + 1]! - FLOORS[i]!) / 25;
  const y = FLOORS[i]! + (2.5 + j * 4) * rise;
  return { min: { x, y: y - .17, z: -127.922 }, max: { x: x + 4, y: y + 4 * rise + .17, z: -124.722 } };
}));
// These two boards can be called from either landing. At the top he
// waits outside the gate, which only opens once the board is flush.
// The other four move across the gap. He has to jump those himself.
export const landings = LIFTS.map(l => [
  { x: x(l.a), y: l.low + .06, z: z(l.c) },
  { x: x(l.a + l.off * (SHAFT + .65)), y: l.high + .05, z: z(l.c) },
] as const);
const indoor = (p: { x: number; z: number }) => p.x > X0 && p.x < X0 + WIDE && p.z > Z0 && p.z < Z0 + DEEP;
export const card: Card = {
  id: 'last-roof', partOf: 'engine-row', number: 23, name: 'Engine Row', open: true, stops: {},
  box: { min: { x: W[0], y: 399, z: W[2] - .2 }, max: { x: W[1], y: TOP + 9, z: W[3] } },
  floor: [[W[0], W[2] - .2], [W[1], W[2] - .2], [W[1], W[3]], [W[0], W[3]]],
  walk: [{ min: { x: W[0], y: 399, z: W[2] - 2 }, max: { x: W[1], y: TOP + 9, z: W[3] } }, { min: { x: -203.4, y: 399, z: -161.4 }, max: { x: -197.6, y: 404, z: W[2] } }, /* the plank */ { min: { x: -207.6, y: TOP - 1, z: -159.4 }, max: { x: -205.2, y: TOP + 5, z: -156 } }, ...outside],
  joins: [{ at: { x: (GAP.from[0] + GAP.to[0]) / 2, y: FLOORS[0], z: -160 }, to: 'last-stair' }], leaps: [{ min: { x: -209, y: TOP - 1, z: -160 }, max: { x: -204, y: TOP + 4, z: -155.5 } }],
  carved: CARVED,
  rides: landings,
  // The exterior stair passes both shafts. Never call an interior board
  // through the tower wall, or send someone up to the far board first.
  board(p, to) {
    if (!indoor(p) || !indoor(to)) return to;
    const order = p.y < to.y ? landings : [...landings].reverse();
    for (const [low, high] of order) {
      const middle = (low.y + high.y) / 2;
      if (p.y < middle && to.y > middle) return low;
      if (p.y > middle && to.y < middle) return high;
    }
    return to;
  },
  // (a post of the city's that comes down through the roof into the hall)
  gone: [{ min: { x: -192.7, y: 488.5, z: -137.7 }, max: { x: -191.9, y: 490.7, z: -136.9 } }],
  spots: {
    /** where he gets up after he was beaten: outside, before the door */ rise: { at: { x: -200.2, y: FLOORS[0] + .05, z: -162.6 }, facing: 0 }, /** and from the Governor's hall, beside the stove */ 'rise 2': mark(7, 20, 9.25, -90), door: mark(0, (DOOR.a0 + DOOR.a1) / 2, 1.4, 0), stores: mark(1, 24.6, 15, -90), belts: mark(2, 15.6, 4.4, -90), bunks: mark(3, 5, 9.25, 90), plates: mark(4, 9, 15.6, -90), gallery: { at: { x: x(2.6), y: 446.55, z: z(9.25) }, facing: Math.PI / 2 },
    lockers: mark(5, 10, 15.6, -90), rams: mark(6, 10.6, 4.4, 90), stove: mark(7, 20, 9.25, -90), hall: mark(8, 3.4, 15.6, 45), roof: mark(9, 6.8, 2.4, 180), view: { at: { x: -203.4, y: TOP + .05, z: -155.4 }, facing: Math.PI },
    'find 1': mark(1, 2, 10, 0), 'find 2': mark(3, 9.4, 15.4, 180), 'find 3': mark(5, 1.6, 9, 90), 'find 4': mark(8, 25.4, 13.6, 90), 'find 5': mark(9, 10.4, 5.4, 90), 'find 6': mark(9, 11.6, 5.4, 90),
  },
};
