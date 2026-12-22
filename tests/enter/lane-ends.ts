// The lane of tests/enter/lane.ts as something solid, with a turn at each end: that is where guards come from. As pages/ has it, but plain.
import type { BoxCol } from '../../src/core/physics';
import type { Vec } from '../../src/core/hook';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { dressRoom } from '../../src/look/things/room';
import { ENDS, moved, PLOTS, THICK, WIDE } from './lane';

const HIGH = 7.5, TURN = 2.4;
/** round the corner at both ends, out of sight from the lane */
export const GUARD_POSTS: readonly Vec[] = ENDS.flatMap((x, i) => [-3, WIDE + 3].map((z) => ({ x: x + (i ? 1.2 : -1.2), y: 0, z })));
/** guards walk within this */
export const GUARD_BOX = { min: { x: ENDS[0] - TURN, y: -1, z: -6 }, max: { x: ENDS[1] + TURN, y: 3, z: 9.6 } };
export function laneWalls(): BoxCol[] {
  const all: [V3, V3][] = [[[-60, -1, -60], [60, 0, 60]]], [x0, x1] = ENDS;
  for (const q of PLOTS) for (const b of dressRoom(new Shape(), q.small.sheet, { windows: q.small.windows, high: q.small.high }).solids) all.push(moved(q.frame, b));
  for (const south of [false, true]) { const z = south ? WIDE : -THICK; let x = x0 as number; for (const q of PLOTS.filter((p) => p.door.south === south).sort((a, b) => a.door.x - b.door.x)) { all.push([[x, 0, z], [q.door.x - q.door.half, HIGH, z + THICK]]); x = q.door.x + q.door.half; } all.push([[x, 0, z], [x1, HIGH, z + THICK]]); }
  for (const [x, side] of [[x0, -1], [x1, 1]] as const) { all.push([[x + side * TURN - 0.2, 0, -4], [x + side * TURN + 0.2, HIGH, WIDE + 4]]); for (const z of [-4, WIDE + 4]) all.push([[x - TURN, 0, z - 0.2], [x + TURN, HIGH, z + 0.2]]); }
  return all.map(([a, b]) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: Math.max(0.01, (b[0] - a[0]) / 2), hy: Math.max(0.01, (b[1] - a[1]) / 2), hz: Math.max(0.01, (b[2] - a[2]) / 2) }));
}
