// Extra ironwork at the open bays and below engine five. Each high timber, post and crossbar has its own body.
// The opening under the high crossbar is the view out, including for the camera and the hook.
import type { Solid } from '../../core/place';
import { bar } from '../../zone/city/railing';
import type { Paint, Shape } from '../../look/parts/shape';
import { IRON, OCHRE, RED, WOOD } from './engine';
import type { Flat } from './shapes';
import { LIP, ROAD, STAIR, STRING, type V2 } from './where';

type Bay = readonly [V2, V2];
/** A length of the existing handrail. */
function span(line: number, i: number, z0: number, z1: number): Bay {
  const [x, z] = LIP[line]![i]!, [to, end] = LIP[line]![i + 1]!;
  const at = (d: number): V2 => [x + (to - x) * (d - z) / (end - z), d];
  return [at(z0), at(z1)];
}
// Close the exposed ends, leaving the public way along the west side of
// STRING and across the 1.50 m slab (26774) to the first descending flight.
// Cap both impact lines with the same open timber stays as the next two bays.
const METER: Bay = [[-224.59, STRING[0][1]], STRING[0]];
const TURN: Bay = [[-223.4, -164.08], [-219.98, -164.08]];
const BAYS: readonly Bay[] = [
  METER, STRING, TURN,
  span(0, 1, -148, -142.5), span(0, 0, -161, -155),
  [LIP[4]![1]!, LIP[4]![2]!], [LIP[2]![0]!, LIP[2]![1]!],
  // Across the wind reader's door, above the lamp, with a post either side of the hut.
  [[-230.7, -217.2], [-228.25, -210.6]],
];

export function stays(s?: Shape): Flat[] {
  const out: Flat[] = [];
  for (const [[ax, az], [bx, bz]] of BAYS) {
    const length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(az - bz, bx - ax);
    const c = Math.cos(yaw), d = Math.sin(yaw);
    // u runs along the railing. Positive v is towards the street.
    function beam(u: number, up: number, v: number, hx: number, hy: number, hz: number, paint: Paint): void {
      const x = ax + c * u + d * v, y = ROAD + up, z = az - d * u + c * v;
      out.push({ x, y, z, hx, hy, hz, yaw });
      s?.at([x, y, z], yaw * 180 / Math.PI, () => s.box([-hx, -hy, -hz], [hx, hy, hz], paint, { bevel: .01 }));
    }
    const h = 3.56, half = length / 2;
    beam(half, 2.36, 0, half, .06, .06, IRON);
    // The cap projects 35 cm over the iron. The runner's head meets its underside on the street side.
    beam(half, h, .175, half + .05, .06, .235, WOOD);
    beam(half, h, .414, half + .05, .055, .014, RED);
    for (const u of [0, length]) {
      beam(u, h / 2, 0, .05, h / 2, .05, IRON);
      beam(u, h - .12, .155, .065, .06, .22, OCHRE);
    }
  }
  return out;
}

// The public stair has a metre of wall here, flush with the road on the far side of a shallow dip.
// Further south, pick up the landing rail again below engine five and at the foot of its flight.
const LANDINGS: readonly (readonly [number, readonly V2[]])[] = [
  [ROAD, METER],
  [ROAD, [LIP[0]![0]!, ...TURN, [-219.98, -165.49], [-221.18, -165.49]]],
  // The uphill side of the open gorge entrance. Keep its centre clear
  // all the way to the first wall of the public stair.
  [ROAD, [[STAIR.x, STAIR.north], [-220.56, -187.57]]],
  [ROAD, [[-224.86, -176.34], [-218.85, -176.67]]],
  [441.62, [[-218.99, -107.84], [-219.35, -106.4]]],
  [438.88, [[-219.42, -102.1], [-219.85, -96.25], [-219.96, -93], [-221.8, -93.07]]],
];
export function landingRails(s?: Shape): Solid[] {
  return LANDINGS.flatMap(([y, line]) => line.slice(1).map(([x1, z1], i) => {
    const [x, z] = line[i]!, length = Math.hypot(x1 - x, z1 - z), posts = Math.ceil(length / 1.45);
    s?.at([x, y, z], Math.atan2(z - z1, x1 - x) * 180 / Math.PI, () => {
      s.box([0, .04, -.035], [length, .2, .035], WOOD);
      s.box([0, .49, -.04], [length, .57, .04], IRON);
      s.box([0, 1, -.05], [length, 1.1, .05], RED, { bevel: .01 });
      for (let k = i ? 1 : 0; k <= posts; k++) {
        const u = k / posts * length;
        s.box([u - .04, 0, -.04], [u + .04, 1, .04], IRON);
      }
    });
    return bar([x, y, z], [x1, y, z1], 1.1, .05);
  }));
}
