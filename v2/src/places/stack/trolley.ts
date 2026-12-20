import type { Anchor, Vec } from '../../core/hook';
import { G_WORLD, turn, type Physics } from '../../core/physics';
import { world } from '../../ground/atlas';
import { vec } from '../../ground/city';

export type TrolleyBranch = 'low' | 'high';
export interface TrolleyPose extends Vec { yaw: number; pitch: number }
export const TROLLEY = {
  start: -80, finish: 56.4, shield: 49.5, switch: [-23, -19] as const,
  release: vec(world([-80, 0, 81.4])),
  trial: vec(world([-80, 0, 76.6])),
  practice: vec(world([-82.35, 0, 76.8])),
  brake: vec(world([56, -20, 72.4])),
  safeFoot: vec(world([52, -20, 75.5])),
  safeHead: vec(world([-81, 0, 75.8])),
  /** Foot position over the nominal stair line. Wheels clear the risers below this. */
  deck: 0.49,
} as const;

const grade = [[-80, 0], [-66, 0], [-50, -4.5], [-42, -4.5], [-26, -10],
  [4, -10], [20, -14.5], [28, -14.5], [44, -20], [56.4, -20]] as const;
const approach = [[-80, 79], [-35, 79], [-29, 76], [-23, 76]] as const;
const route = {
  low: [...approach, [-18, 70.1], [-12, 68.5], [-6, 68.5], [1, 69], [56.4, 69]],
  high: [...approach, [-18, 75.6], [-11, 75.6], [-5, 72.6], [1, 69], [56.4, 69]],
} as const;
function sample(points: readonly (readonly [number, number])[], x: number): number {
  const i = points.findIndex((p) => p[0] > x), a = points[Math.max(0, i - 1)], b = points[i];
  if (i === 0) return b[1];
  if (i < 0) return points[points.length - 1][1];
  return a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0]));
}
export function trolleyPose(x: number, branch: TrolleyBranch, offset = 0): TrolleyPose {
  const path = route[branch], near = Math.max(TROLLEY.start, x - .6), far = Math.min(TROLLEY.finish, x + .6);
  const dz = sample(path, far) - sample(path, near), dy = sample(grade, far) - sample(grade, near);
  return { ...vec(world([x, sample(grade, x), sample(path, x) + offset])),
    yaw: Math.atan2(far - near, dz), pitch: Math.atan2(dy, Math.hypot(far - near, dz)) };
}
export const DELIVERY_RINGS = [
  { x: -57, offset: -.83 }, { x: -40, offset: .81 }, { x: -15, offset: -.7 },
  { x: 12, offset: -.74 }, { x: 33, offset: .78 }, { x: 43, offset: -.7 },
] as const;
export const TROLLEY_HOOKS: readonly Anchor[] = [
  { id: 'trolley-upper-landing', ...vec(world([-48, -3.4, 74.8])), land: vec(world([-48, -4.5, 75.9])) },
  { id: 'trolley-lower-landing', ...vec(world([26, -13.35, 64.9])), land: vec(world([26, -14.5, 66])) },
];

export class TrolleyBody {
  private readonly body;
  constructor(private readonly phys: Physics) {
    this.body = phys.platform([{ x: 0, y: TROLLEY.deck - .08, z: 0, hx: .58, hy: .08, hz: .87 }]);
  }
  place(p: TrolleyPose): void { this.phys.movePlatform(this.body, p.x, p.y, p.z, turn('y', p.yaw)); }
  blocked(from: TrolleyPose, to: TrolleyPose, rider: boolean): boolean {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, gap = Math.hypot(dx, dy, dz);
    if (gap < 1e-5) return false;
    const front = Math.sign(dx) * .64, left = Math.cos(from.yaw), back = -Math.sin(from.yaw);
    const leading = { x: from.x + Math.sin(from.yaw) * front, y: from.y + Math.sin(from.pitch) * front, z: from.z + Math.cos(from.yaw) * front };
    for (const side of [-.43, .43]) {
      if (this.phys.sweepBall(.25, leading.x + left * side, leading.y + .56, leading.z + back * side,
        dx / gap, dy / gap, dz / gap, gap + .04, G_WORLD) < gap) return true;
    }
    return rider && this.phys.sweepBall(.3, from.x, from.y + 2.08, from.z, dx / gap, dy / gap, dz / gap, gap + .04, G_WORLD) < gap;
  }
}
