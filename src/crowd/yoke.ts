// Two baskets on split bamboo. The arm and the bend in the wood share a
// shoulder frame. A porter steadies the pole with the heel of the palm.
import { Euler, Quaternion, Vector3 } from 'three/webgpu';
import type { Doll } from '../town/jobs';

const angle = new Euler(), pole = new Quaternion(), palm = new Quaternion();
const shoulder = new Vector3(), wrist = new Vector3(), elbow = new Vector3(-1, .45, -.14);
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const rest = new Quaternion().setFromAxisAngle(Y, .62)
  .multiply(new Quaternion().setFromAxisAngle(Z, Math.PI))
  .multiply(new Quaternion().setFromAxisAngle(X, Math.PI / 2 - .23));
const curls = [[0, 0, .42], [0, 1, .36], [2, 0, .74], [2, 1, .58]] as const;

/** Depth below the shoulder along the bowed stave, in metres. */
export const bow = (z: number): number => .036 * (z / .78) ** 2;

/** The pitch follows the loaded foot. A shorter step rocks the baskets less. */
export function yoke(d: Doll, at: Vector3, q: Quaternion): void {
  const { id } = d.rig, l = d.wp[id.footL], r = d.wp[id.footR];
  const stride = Math.max(-.7, Math.min(.7, l.z - r.z));
  at.copy(d.wp[id.armR]); at.x += .025; at.y += .075;
  q.setFromEuler(angle.set(-.026 + .038 * stride, .05 + .14 * (l.y - r.y), 0));
}

/** The fingers fall over the inner edge with the thumb behind them. */
export function steadyPole(d: Doll): void {
  const { id, localPos, localQ } = d.rig;
  yoke(d, shoulder, pole);
  const z = .85 * (localPos[id.foreR].length() + localPos[id.handR].length());
  wrist.set(-.023, .037 - bow(z), z).applyQuaternion(pole).add(shoulder);
  d.reach('armR', 'foreR', 'handR', wrist, elbow);
  palm.copy(pole).multiply(rest);
  d.q[id.handR].copy(d.wq[id.foreR]).invert().multiply(palm);
  for (const [f, k, curl] of curls) {
    const i = d.rig.finger('R', f, k);
    d.q[i].copy(localQ[i]).multiply(palm.setFromAxisAngle(X, -curl));
  }
}
