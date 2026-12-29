import type { Vec } from '../../core/hook';
import type { Shape, V3 } from '../../look/parts/shape';
import { BRASS, can, wire } from '../../look/things/make';
import { catchAt, dorm, felt, kitchen, SAG } from '../../zone/neighbourhood/meal-rail/line';
import { FLAME, Frame, IRON, JADE, MILK, PLANK, SILK, WOOD } from './kit';
import { HIGH } from './site';
import { china } from './kitchen';

const point = (p: Vec): V3 => [p.x, p.y, p.z];
export const cable = (s: Shape, end: Vec): void => wire(s, point(catchAt), point(end), SAG, .029, IRON, 18);

export function line(f: Frame): void {
  const { s } = f;
  // The right return changes with the decision. Both sets of cleats are always visible.
  cable(s, kitchen);
  for (const [point, z] of [[kitchen, -2.754], [dorm, -3.395], [felt, -3.395]] as const) {
    const { x, y } = point;
    s.box([x - .091, y - .063, z], [x + .091, y + .062, point.z + .176], JADE);
    s.tube([[x, y + .025, point.z], [x, y + .47, z]], .042, BRASS, 6);
    s.box([x - .087, 214.187, z - .121], [x + .087, y + .522, z + .107], IRON);
    s.tube([[x - .11, y, point.z], [x + .11, y, point.z]], .115, BRASS, 8, true);
  }
  s.box([81.958, 214.365, 1.963], [82.29, 215.17, 2.123], FLAME);
  s.box([81.937, 215.075, 1.95], [82.319, 215.147, 2.15], BRASS);

  // Plumb line and two high contrast stops visible at the foot of the brake.
  s.box([78.348, HIGH + 1.78, 2.55], [79.62, HIGH + 1.905, 2.666], JADE);
  for (const x of [78.42, 79.53]) s.box([x - .038, HIGH + .878, 2.552], [x + .038, HIGH + 1.807, 2.662], IRON);
  for (const x of [78.915, 79.085]) s.box([x - .026, HIGH + 1.695, 2.504], [x + .026, HIGH + 1.938, 2.552], MILK);
  s.tube([[79, HIGH + 1.448, 2.645], [79, HIGH + 1.448, 2.045]], .038, BRASS, 7, true);
  // Battered chair with the chip rubbing on its seat and spares tied to the outer rail.
  f.block([66.82, HIGH + .34, 2.177], [67.48, HIGH + .446, 2.817], WOOD);
  for (const x of [66.894, 67.405]) {
    for (const z of [2.268, 2.737]) s.box([x - .041, HIGH, z - .041], [x + .041, HIGH + (z > 2.7 ? 1.08 : .365), z + .041], JADE);
  }
  s.box([66.814, HIGH + .804, 2.672], [67.489, HIGH + 1.086, 2.734], PLANK);
  s.box([66.905, HIGH + .447, 2.178], [67.253, HIGH + .458, 2.726], MILK);
  china(s, [67.207, HIGH + .458, 2.49], false, 10);
  for (const x of [65.44, 65.78, 66.104]) can(s, [x, HIGH + .018, 2.738], .146, .8 + (x - 65.44) * .47, WOOD, 7, SILK);
}
