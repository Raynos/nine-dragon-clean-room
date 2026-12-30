// Zhen steadies the loose side with two fingers. Her thumb meets
// the rolled edge from outside. All three follow the moving brim
// until the weight of the hat has settled again.
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../core/rng';
import { lidOf } from '../foes/clips/crew';
import type { Hero } from '../hero/hero';
import { basis } from '../hero/skeleton';
import { STRAIGHT } from './scenes/c02';

const press = [
  [.197, .538, .639, -.234, -.132],
  [.064, .569, .234, -.086, .002],
  [.252, .311, .23, .008, -.003],
  [.65, .67, .43, .009, .02],
  [.77, .88, .54, .031, .04],
];

export interface Touch {
  wrist: Vector3;
  palm: Quaternion;
  fingers: { joint: number; q: Quaternion }[];
  reach: number;
}

/** Called after Ho has taken his pose and before Zhen takes hers. */
export function straighten(ho: Hero, zhen: Hero) {
  const hat = lidOf(ho)!;
  const palm = basis(new Vector3(-.615, .044, -1), new Vector3(-.196, -1, -.269));
  const fingers = press.flatMap(([base, mid, tip, spread, roll], f) =>
    [base, mid, tip].map((angle, i) => {
      const joint = zhen.rig.finger('R', f, i);
      const turn = new Quaternion().setFromEuler(new Euler(-angle, i ? 0 : roll, i ? 0 : spread, 'ZYX'));
      return { joint, q: zhen.rig.localQ[joint].clone().multiply(turn) };
    }));
  const hold: Touch = { wrist: new Vector3(), palm: new Quaternion(), fingers, reach: 0 };
  return (t: number): Touch | undefined => {
    const when = t - STRAIGHT;
    hold.reach = smooth(-.56, -.06, when) * smooth(1.01, .4, when);
    if (!hold.reach) return;
    hat.updateWorldMatrix(true, false);
    hold.palm.setFromRotationMatrix(hat.matrixWorld).multiply(palm);
    const arc = 4 * hold.reach * (1 - hold.reach);
    hold.wrist.set(-.0159, -.0495 - .077 * arc, .2671 + .15 * arc).applyMatrix4(hat.matrixWorld);
    return hold;
  };
}
