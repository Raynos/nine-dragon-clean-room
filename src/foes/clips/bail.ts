import { Euler, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { smooth } from '../../core/rng';
import type { Hero } from '../../hero/hero';
import { basis } from '../../hero/skeleton';

// The little finger is shorter, the index takes the pressure nearer
// the end of the grip. Curl each around the 16 mm shaft. The thumb
// folds across the first two fingers.
const BEND = [
  [.32, .63, .93, .1, .32],
  [1.7, 1.22, .98, .01, -.008],
  [1.74, 1.24, .91, .01, -.007],
  [1.74, 1.21, .93, -.002, .001],
  [1.68, .97, .99, -.024, .019],
];

/** Ho presents the opening to the passenger. As his arm drops he
 * turns the wire sideways, so the load can swing beside his leg. */
export function carryPail(body: Hero, bucket: Object3D): (dt: number) => void {
  const { rig, bones, group } = body, { id } = rig;
  const grip = body.sockets.gripL, hand = bones[id.handL], fore = bones[id.foreL];
  const socket = basis(new Vector3(1, .1, 0), new Vector3(0, 1, 0));
  grip.position.set(.004, .072, -.024).multiplyScalar(rig.m.hand / .189);
  grip.quaternion.copy(socket);
  const palm = socket.invert(), held = BEND.flatMap(([base, middle, tip, across, roll], i) =>
    [base, middle, tip].map((a, k) => {
      const joint = rig.finger('L', i, k);
      const bend = new Quaternion().setFromEuler(new Euler(-a, k ? 0 : roll, k ? 0 : across, 'ZYX'));
      return { bone: bones[joint], pose: rig.localQ[joint].clone().multiply(bend) };
    }));
  const parent = new Quaternion(), actor = new Quaternion(), turn = new Quaternion();
  const tangent = new Vector3(), along = new Vector3(), up = new Vector3(0, 1, 0);
  const level = bucket.userData.level as (dt: number) => void;
  return dt => {
    fore.getWorldQuaternion(parent);
    group.getWorldQuaternion(actor);
    along.copy(hand.position).normalize().applyQuaternion(parent);
    const angle = -.46 + 1.46 * smooth(.21, .9, -along.y);
    tangent.set(-Math.cos(angle), 0, Math.sin(angle)).applyQuaternion(actor);
    tangent.y = 0; tangent.normalize();
    basis(tangent, along, turn).multiply(palm);
    hand.quaternion.copy(parent.invert()).multiply(turn);
    for (const { bone, pose } of held) bone.quaternion.copy(pose);
    group.updateMatrixWorld(true);
    level(dt);
    // The existing pendulum supplies pitch and roll. Its upright axis
    // is free to turn with the hand, without twisting the cable car.
    bucket.quaternion.multiply(turn.setFromAxisAngle(up, Math.atan2(tangent.z, -tangent.x)));
  };
}
