import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Pose } from '../core/rides';
import { smooth } from '../core/rng';
import type { Hero } from '../hero/hero';
import { basis } from '../hero/skeleton';
import { HATCH, HO_X, PICKS, ROUND, STRAW, T3 } from './scenes/c03';
import type { Touch } from './straighten';

const UP = new Vector3(0, 1, 0);
// Thumb opposes the index pad. Leave a 4 mm gap for the binding.
// Each finger flexes three joints then splays and rolls at its base.
const pinch = [
  [.4735, .3406, .20, .0642, .5258],
  [.7811, .93, .2076, -.134, 0],
  [1.0, 1.22, .52, 0, 0],
  [1.28, 1, .55, 0, 0],
  [1.31, 1.12, .53, 0, 0],
];
const hover = [
  [.36, .27, .14, -.08, .28],
  [.53, .7, .14, -.075, 0],
  [.74, 1, .47, -.04, 0],
  [.85, .96, .52, .01, 0],
  [1, 1.1, .51, .05, 0],
];
const palm = basis(new Vector3(.39, -1, -1.23), new Vector3(.22, .85, -1));
const held = basis(new Vector3(.82, .71, -.54), new Vector3(.78, .07, -.91));
// Rotate the curved, woven face between the fingertips. The split end
// sticks out past the hand rather than passing through the next finger.
const cane = basis(new Vector3(.09, -.94, .24), new Vector3(-1, 0, 0))
  .multiply(basis(new Vector3(.1, .87, .49), new Vector3(.18, -.48, .85)).invert());

/** Ho takes the piece of his hat. The wind has lifted one edge just
 * enough to get his gloved fingers under it. Both contacts are in the
 * moving car's frame until he lifts it, then in his left hand's. */
export class Keepsake {
  private readonly grip: Touch;
  private readonly pad: Vector3;
  private readonly cane: Vector3;
  private readonly fingers;
  private readonly base = new Vector3();
  private readonly facing = new Quaternion();
  private readonly axis = new Quaternion();
  private readonly motion = new Vector3();
  private readonly twist = new Quaternion();
  readonly centre = new Vector3();
  readonly turn = new Quaternion();

  constructor(private readonly body: Hero) {
    const rig = body.rig;
    const turns = (angles: number[][]) => angles.flatMap(([base, mid, end, spread, roll], f) =>
      [base, mid, end].map((angle, i) => {
        const joint = rig.finger('L', f, i);
        const local = new Quaternion().setFromEuler(new Euler(-angle, i ? 0 : roll, i ? 0 : spread, 'ZYX'));
        return { joint, q: rig.localQ[joint].clone().multiply(local) };
      }));
    this.pad = new Vector3(.036, .104, -.0595).multiplyScalar(rig.m.hand / .18144);
    this.cane = this.pad.clone().add(new Vector3(.011, .001, 0));
    this.fingers = { hover: turns(hover), pinch: turns(pinch) };
    this.grip = { left: new Vector3(), wrist: new Vector3(), palm: new Quaternion(), reach: 0, fingers: turns(hover) };
  }

  /** The actor is still planted at his mark as the roof rolls. */
  reach(t: number, feet: Vec, car: Pick<Pose, 'rot'>): Touch | undefined {
    if (t < T3.ho) return;
    const n = t - PICKS, g = this.grip;
    const { x, y, z, w } = car.rot;
    this.facing.set(x, y, z, w).multiply(this.axis.setFromAxisAngle(UP, ROUND));
    this.base.set(STRAW[0] - HO_X, .0146, STRAW[2] - HATCH).applyQuaternion(this.facing).add(feet);
    const lift = smooth(.03, .61, n), roll = smooth(.01, .72, n), arc = Math.sin(lift * Math.PI);
    g.reach = smooth(-.83, -.11, n);
    const pinch = smooth(-.21, -.02, n);
    g.loose = 1 - pinch + smooth(.075, .175, n);
    // Reach outside the kneecap, then draw the elbow down as the
    // fingers come up. This leaves room for the wrist to rotate.
    g.left!.set(.31, -.18, .88).lerp(this.motion.set(.95, -.58, -.19), smooth(.095, .45, n));
    for (const [i, finger] of g.fingers.entries()) {
      finger.q.copy(this.fingers.hover[i].q).slerp(this.fingers.pinch[i].q, pinch);
    }
    g.palm.copy(palm).slerp(held, roll).premultiply(this.facing);
    const h = .075 * (1 - pinch) + .99 * lift;
    g.wrist.set(.05 * lift + .04 * arc, h, .23 * lift - .05 * arc).applyQuaternion(this.facing).add(this.base)
      .sub(this.motion.copy(this.pad).applyQuaternion(g.palm));
    return g;
  }

  /** World transform of the actual chip, after the skeleton has posed. */
  follow(t: number): void {
    const n = t - PICKS;
    if (n < 0) {
      const fly = smooth(-.65, -1.24, n), rock = Math.sin(fly * 12);
      this.turn.copy(this.facing).multiply(palm);
      this.centre.copy(this.cane).sub(this.pad).applyQuaternion(this.turn).add(this.base)
        .add(this.motion.set(.056 * fly * rock, .185 * fly, .148 * fly).applyQuaternion(this.facing));
      this.turn.multiply(cane).multiply(this.twist.setFromEuler(new Euler(fly * 3, rock * .71, fly * 5)));
      return;
    }
    const wrist = this.body.bones[this.body.rig.id.handL];
    wrist.localToWorld(this.centre.copy(this.cane));
    wrist.getWorldQuaternion(this.turn).multiply(cane);
  }
}
