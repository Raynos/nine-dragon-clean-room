// Zhen steadies the loose side with two fingers. Her thumb meets
// the rolled edge from outside. All three follow the moving brim
// until the weight of the hat has settled again.
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../core/rng';
import { lidOf } from '../foes/clips/crew';
import type { Hero } from '../hero/hero';
import { basis } from '../hero/skeleton';
import { AT_HATCH, STRAIGHT } from './scenes/c02';

const press = [
  [.197, .538, .639, -.234, -.132],
  [.064, .569, .234, -.086, .002],
  [.252, .311, .23, .008, -.003],
  [.65, .67, .43, .009, .02],
  [.77, .88, .54, .031, .04],
];

// The thumb lands on the chest plate. The other pads brace against
// the shoulder webbing, clear of the chin when he buckles.
const brace = [
  [.8064, .3026, .4448, .0118, -.0761],
  [.7784, .1813, .1311, -.0859, -.113],
  [1.0388, .4434, .266, -.004, -.0104],
  [.8363, .8222, .4125, .0125, -.0914],
  [.9834, .2234, .1545, -.0023, -.1593],
];

export interface Touch {
  /** A pole in body space for Ho's left elbow. Otherwise use the officer's right hand. */
  left?: Vector3;
  wrist: Vector3;
  palm: Quaternion;
  fingers: { joint: number; q: Quaternion }[];
  reach: number;
  /** Outside of the elbow clears the brim. The hand can relax as it comes back. */
  low?: number;
  loose?: number;
}

/** Called after Ho has taken his pose and before Zhen takes hers. */
export function straighten(ho: Hero, zhen: Hero) {
  const hat = lidOf(ho)!;
  const palm = basis(new Vector3(-.615, .044, -1), new Vector3(-.196, -1, -.269));
  const fingers = (pose: number[][]) => pose.flatMap(([base, mid, tip, spread, roll], f) =>
    [base, mid, tip].map((angle, i) => {
      const joint = zhen.rig.finger('R', f, i);
      const turn = new Quaternion().setFromEuler(new Euler(-angle, i ? 0 : roll, i ? 0 : spread, 'ZYX'));
      return { joint, q: zhen.rig.localQ[joint].clone().multiply(turn) };
    }));
  const hold: Touch = { wrist: new Vector3(), palm: new Quaternion(), fingers: fingers(press), reach: 0 };
  const chest = ho.bones[ho.rig.id.chest], support = fingers(brace);
  const grip = basis(new Vector3(-.089, .45, -1), new Vector3(.28, 1, 0));
  const lift: Touch = { wrist: new Vector3(), palm: new Quaternion(), fingers: fingers(brace), reach: 1 };
  return (t: number): Touch | undefined => {
    const when = t - STRAIGHT;
    if (t < AT_HATCH || when >= 1.01) return;
    const k = smooth(-.56, -.06, when);
    hold.low = lift.low = smooth(-.6, -.035, when) * smooth(.9, .33, when);
    // While her fingers travel between contacts, let her palm trail
    // the forearm. Both fitted grips retain their full orientation.
    lift.loose = smooth(-.56, -.37, when) * smooth(-.06, -.2, when);
    hold.loose = smooth(.4, .54, when) * smooth(.99, .79, when);
    if (k) {
      hold.reach = smooth(1.01, .4, when);
      hat.updateWorldMatrix(true, false);
      hold.palm.setFromRotationMatrix(hat.matrixWorld).multiply(palm);
      const arc = 4 * hold.reach * (1 - hold.reach);
      hold.wrist.set(-.0159, -.0495 - .077 * arc, .2671 + .15 * arc).applyMatrix4(hat.matrixWorld);
      if (k === 1) return hold;
    }
    // Let go once he takes his own weight. Lift in an arc in front
    // of his nose, blending each finger from the strap to the brim.
    chest.updateWorldMatrix(true, false);
    lift.palm.setFromRotationMatrix(chest.matrixWorld).multiply(grip).slerp(hold.palm, k);
    lift.wrist.set(.1015, .183, .2431 + .21 * k).applyMatrix4(chest.matrixWorld).lerp(hold.wrist, k);
    for (let i = 0; i < lift.fingers.length; i++) {
      lift.fingers[i].q.slerpQuaternions(support[i].q, hold.fingers[i].q, k);
    }
    return lift;
  };
}
