import { Euler, Matrix4, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { smooth } from '../core/rng';
import { turnCuff } from '../foes/clips/bail';
import type { Hero } from '../hero/hero';
import { basis, HAND } from '../hero/skeleton';
import { Doll } from '../town/jobs';

// He keeps trying to lift that brim off his right eye. It stays
// over his ear until Zhen puts it straight at the roof hatch.
const pose = [
  [.18, .45, .68, -.12, -.25],
  [.343, .328, .18, -.028, 0],
  [.37, .46, .35, -.005, 0],
  [.36, .65, .41, .024, .02],
  [.47, .9, .51, .031, .06],
];

/** One beat on the first line of the ride, after the normal
 * speaking pose and the other hand has taken the pail. */
export function crooked(body: Hero, hat: Object3D) {
  const { bones, rig, group } = body, { id, m } = rig;
  const cuff = turnCuff(body, 'R');
  const d = new Doll(rig), now = bones.map(b => b.quaternion);
  const finger = pose.flatMap(([base, middle, tip, spread, roll], f) =>
    [base, middle, tip].map((bend, k) => {
      const i = rig.finger('R', f, k);
      const q = new Quaternion().setFromEuler(new Euler(-bend, k ? 0 : roll, k ? 0 : spread, 'ZYX'));
      return { i, q: rig.localQ[i].clone().multiply(q) };
    }));
  const pad = new Vector3(0, (HAND.len[2][2] - .006) * m.hand / .189, 0);
  for (let k = 8; k >= 6; k--) {
    const { i, q } = finger[k];
    pad.applyQuaternion(q).add(rig.localPos[i]);
  }
  const palm = basis(new Vector3(.65, 1, -.19), new Vector3(-1, -.24, .30));
  const a = -.685, front = Math.cos(a);
  const touch = new Vector3(.137 * .93 * Math.sin(a), -.0165 - .004 * front ** 4,
    .137 * 1.1 * front + .023 * front ** 4).multiplyScalar(m.hk).sub(pad.applyQuaternion(palm));
  const wrist = new Vector3(), elbow = new Vector3(), under = new Quaternion();
  const rotation = new Quaternion(), relative = new Matrix4();
  const { x, z } = hat.rotation;
  let up = 0, lift = 0;
  return (dt: number, word: number | null) => {
    // A player who answers early still sees him drop his hand.
    if (word !== null) {
      up = smooth(.046, .21, word) * smooth(.575, .312, word);
      lift = smooth(.21, .29, word) * smooth(.71, .376, word);
    } else if (up || lift) {
      up = Math.max(0, up - dt * 3.5);
      lift = Math.max(0, lift - dt * 2.5);
    } else return 0;
    hat.rotation.set(x - .056 * lift, 0, z - .08 * lift);
    if (up > 0) {
      hat.updateWorldMatrix(true, false);
      relative.copy(group.matrixWorld).invert().multiply(hat.matrixWorld);
      rotation.setFromRotationMatrix(relative).multiply(palm);
      d.set(now, bones[id.hips].position); d.solve();
      wrist.copy(touch).applyMatrix4(relative).lerp(d.wp[id.handR], 1 - up);
      const arc = 4 * up * (1 - up);
      wrist.x -= .094 * arc;
      wrist.z += .133 * arc;
      elbow.set(0, -1, 0).applyQuaternion(rotation);
      elbow.x -= .42 * (1 - up); elbow.z += .24 * (1 - up);
      const flex = smooth(0, .81, up);
      under.copy(d.wq[id.handR]).slerp(rotation, up);
      d.reach('armR', 'foreR', 'handR', wrist, elbow);
      now[id.armR].slerp(d.q[id.armR], flex);
      now[id.foreR].slerp(d.q[id.foreR], flex);
      now[id.handR].slerp(rotation.copy(d.wq[id.foreR]).invert().multiply(under), flex);
      for (const { i, q } of finger) now[i].slerp(q, flex);
      cuff();
      bones[id.armR].updateMatrixWorld(true);
    }
    return lift;
  };
}
