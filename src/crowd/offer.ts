import { Quaternion, Vector3 } from 'three/webgpu';
import type { Doll } from '../town/jobs';

/** Shared by the face and the hand. Sellers keep different rhythms. */
export const offerTime = (t: number, habit: number): number => t / (6.5 + 2.8 * habit) % 1;

/** The heel of the fingers carries the weight. Local +Z is the back
 * of the hand and the fingers point towards +Y. */
export function inPalm(d: Doll, point: Vector3): Vector3 {
  const i = d.rig.id.handR;
  return point.set(-.0067, .093, -.0445).multiplyScalar(d.rig.m.hand / .189).applyQuaternion(d.wq[i]).add(d.wp[i]);
}

const fruit = new Vector3(), ray = new Vector3(), goal = new Quaternion(), inverse = new Quaternion();
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), tilt = new Quaternion();

/** The left eye needs more turn at arm's length. Look back up before
 * showing it. A visitor already in conversation still gets priority
 * in the customer's eye pass at the end of the pose. */
export function inspect(d: Doll, amount: number): void {
  if (amount <= 0) return;
  const { id } = d.rig;
  d.solve();
  inPalm(d, fruit);
  inverse.copy(d.wq[id.head]).invert();
  for (const eye of [id.eyeL, id.eyeR]) {
    ray.copy(fruit).sub(d.wp[eye]).applyQuaternion(inverse);
    const yaw = Math.max(-.47, Math.min(.47, Math.atan2(ray.x, ray.z)));
    const pitch = Math.min(.47, -Math.atan2(ray.y, Math.hypot(ray.x, ray.z)));
    goal.setFromAxisAngle(Y, yaw).multiply(tilt.setFromAxisAngle(X, pitch));
    d.q[eye].slerp(goal, amount);
  }
}

