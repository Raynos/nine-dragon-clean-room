import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import { smooth } from '../core/rng';
import { WRAP_GRIP } from '../foes/clips/bail';
import { collar } from '../foes/clips/collar';
import type { Hero } from '../hero/hero';
import { basis } from '../hero/skeleton';
import { AT_HATCH, TAKES } from './scenes/c02';
import type { Touch } from './straighten';

/** The officer reaches over the plate and takes the leather roll at
 * the nape. Her fingers close before the folded web takes the load.
 * The grip stays put in the roll as her arm turns beneath it. */
export function takeWeight(ho: Hero, zhen: Hero) {
  const loop = collar(ho), bone = ho.bones[ho.rig.id.chest];
  const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
  const gauge = new Vector3(-.004, .072, -.024).multiplyScalar(zhen.rig.m.hand / .189);
  const toPalm = basis(new Vector3(-1, .1, 0), up).invert();
  const fingers = WRAP_GRIP.flatMap(([base, middle, tip, across, roll], f) =>
    [base, middle, tip].map((a, i) => {
      const joint = zhen.rig.finger('R', f, i), rest = zhen.rig.localQ[joint];
      const closed = rest.clone().multiply(new Quaternion().setFromEuler(new Euler(-a, i ? 0 : -roll, i ? 0 : -across, 'ZYX')));
      return { joint, rest, closed, q: new Quaternion() };
    }));
  const hold: Touch = { wrist: new Vector3(), palm: new Quaternion(), fingers, reach: 0 };
  const orientation = new Quaternion();
  return (t: number): Touch | undefined => {
    if (t >= AT_HATCH) { loop.pull(0); return; }
    const time = t - TAKES;
    loop.pull(smooth(.04, .24, time));
    hold.reach = smooth(-.18, 0, time);
    if (!hold.reach) return;
    const rise = smooth(.15, 1.77, time), close = smooth(-.025, .06, time);
    basis(right, up.set(0, 1 - .5 * rise, -.09 + 1.1 * rise), orientation).multiply(toPalm);
    bone.updateWorldMatrix(true, false);
    hold.palm.setFromRotationMatrix(bone.matrixWorld).multiply(orientation);
    hold.wrist.copy(gauge).applyQuaternion(orientation).negate().add(loop.centre).applyMatrix4(bone.matrixWorld);
    for (const { q, rest, closed } of fingers) q.slerpQuaternions(rest, closed, close);
    return hold;
  };
}
