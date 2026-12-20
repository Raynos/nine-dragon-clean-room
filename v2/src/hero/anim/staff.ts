import { Vector3 } from 'three/webgpu';
import type { HeroState } from '../state';
import type { Pose, Solver } from './pose';

const d = new Vector3(),
  edge = new Vector3(),
  grip = new Vector3(),
  centre = new Vector3();
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Right hand near the head of the weapon, left hand under the pommel.
 * Both grip sockets follow one shaft. The weight transfers through the
 * hips first, then the shoulders follow through after the edge has passed. */
export function staff(p: Pose, solve: Solver, pole: NonNullable<HeroState['pole']>): void {
  const scale = solve.rig.m.H / 1.75;
  const { move, load, strike, weight } = pole;
  const k = ease(strike),
    thrust = move === 'thrust',
    sweep = move === 'sweep',
    block = move === 'guard';
  const radius = pole.arc === undefined ? 0 : (pole.arc * Math.PI) / 360;
  const yaw = mix(-0.58, block ? -1.4 : thrust ? -0.19 + 0.29 * k : (2 * k - 1) * radius, load);
  const incline = mix(0.754, block ? 0.2 : sweep ? 0.08 - 0.185 * k : thrust ? -0.025 : 0.57 - 0.968 * k, load);
  const lean = (thrust ? 0.23 * k : 0.073) * load;
  const sway = Math.sin(yaw) * load * weight;
  p.hips.x += sway * 0.049 * scale;
  p.hips.y -= (0.024 + load * (sweep ? 0.113 : block ? 0.087 : 0.061)) * weight * scale;
  p.hips.z += (thrust ? 0.066 * k : 0.034) * load * weight * scale;
  p.hipsRot.y += yaw * 0.18 * load * weight;
  p.spine.y += yaw * 0.29 * load * weight;
  p.chest.y += yaw * 0.21 * load * weight;
  p.spine.x += lean * weight;
  p.neck.y -= yaw * 0.44 * load * weight;
  p.neck.x -= lean * weight * 0.55;
  const draw = Math.sin(weight * Math.PI);
  const height = mix(1.224, block ? 1.478 : thrust ? 1.218 : sweep ? 1.208 - 0.078 * k : 1.384 - 0.196 * k, load);
  centre
    .set(
      -0.048 + Math.sin(yaw) * 0.113 * load - 0.176 * draw,
      height + 0.18 * draw,
      0.382 + (thrust ? 0.122 * k - 0.068 : -0.03) * load - 0.106 * draw
    )
    .multiplyScalar(scale);
  centre.y += p.hips.y;
  centre.x += sway * 0.037 * scale;
  d.set(Math.sin(yaw) * Math.cos(incline), Math.sin(incline), Math.cos(yaw) * Math.cos(incline));
  // The cutting edge is tangent to the sweep and rolls down in a chop.
  edge.set(Math.cos(yaw), sweep ? -0.15 : -0.67, -Math.sin(yaw)).normalize();
  const hold = (side: 'L' | 'R', sign: number) => {
    grip.copy(centre).addScaledVector(d, sign * 0.195 * scale);
    const hand = solve.hold(p, side, grip, d, edge);
    hand.pole.set(-sign, -0.73, -0.26);
    hand.curl = 0.94;
    hand.thumb = 0.87;
    hand.spread = 0.015;
  };
  hold('R', 1);
  edge.negate();
  edge.y -= 0.38;
  hold('L', -1);
}
