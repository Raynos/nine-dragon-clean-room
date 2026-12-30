import { Euler, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { clamp, smooth } from '../../core/rng';
import type { Hero } from '../../hero/hero';
import { basis } from '../../hero/skeleton';

// The little finger is shorter, the index takes the pressure nearer
// the end of the grip. Curl each around the 16 mm shaft. The thumb
// folds across the first two fingers.
export const WRAP_GRIP = [
  [.33, .79, 1.09, .09, .31],
  [1.7, 1.22, .98, .01, -.008],
  [1.74, 1.24, .91, .01, -.007],
  [1.74, 1.21, .93, -.002, .001],
  [1.68, .97, .99, -.024, .019],
];

// On the roof the four fingers share two bends, and the thumb
// has only two joints. Seat the wire slightly nearer the palm.
const MITT = [
  [.363, 1.022, 0, .091, .354],
  [1.7, 1.484, 0, -.044, .017],
];

/** Follow a hand corrected after the speaking pose. The normal pose
 * solver shares half the roll with the sleeve. Preserve that share
 * without taking the pail's swing or the helmet's pitch into the cuff. */
export function turnCuff({ bones, rig }: Hero, side: 'L' | 'R') {
  const hand = rig.id['hand' + side], twist = bones[rig.id['twist' + side]];
  const undo = rig.localQ[hand].clone().invert(), delta = new Quaternion();
  return () => {
    delta.multiplyQuaternions(bones[hand].quaternion, undo);
    const roll = Math.atan2(delta.y, delta.w);
    twist.rotation.y = Math.atan2(Math.sin(2 * roll), Math.cos(2 * roll)) * .5;
  };
}

/** Ho presents the opening to the passenger. As his arm drops he
 * turns the wire sideways, so the load can swing beside his leg. */
export function carryPail(body: Hero, bucket: Object3D): (dt: number) => void {
  const { rig, bones, group } = body, { id } = rig;
  const cuff = turnCuff(body, 'L');
  const grip = body.sockets.gripL, hand = bones[id.handL], fore = bones[id.foreL];
  const socket = basis(new Vector3(1, .1, 0), new Vector3(0, 1, 0));
  const full = rig.fullFingers;
  if (full) grip.position.set(.004, .072, -.024);
  else grip.position.set(.0068, .0711, -.0204);
  grip.position.multiplyScalar(rig.m.hand / .189);
  grip.quaternion.copy(socket);
  const palm = socket.invert(), held = (full ? WRAP_GRIP : MITT).flatMap(([base, middle, tip, across, roll], i) =>
    (full ? [base, middle, tip] : [base, middle]).map((a, k) => {
      const joint = rig.finger('L', full ? i : i * 2, k);
      const bend = new Quaternion().setFromEuler(new Euler(-a, k ? 0 : roll, k ? 0 : across, 'ZYX'));
      return { bone: bones[joint], pose: rig.localQ[joint].clone().multiply(bend) };
    }));
  const parent = new Quaternion(), actor = new Quaternion(), turn = new Quaternion();
  const tangent = new Vector3(), along = new Vector3(), up = new Vector3(0, 1, 0);
  const move = bucket.userData.rattle as (pail: Object3D, dt: number) => number;
  const level = bucket.userData.level as (dt: number) => void;
  let angle: number | undefined;
  return dt => {
    fore.getWorldQuaternion(parent);
    group.getWorldQuaternion(actor);
    along.copy(hand.position).normalize().applyQuaternion(parent);
    const want = -.46 + 1.46 * smooth(.21, .9, -along.y);
    if (angle === undefined || dt > .18) angle = want;
    else angle += clamp((want - angle) * (1 - Math.exp(-12 * dt)), -4 * dt, 4 * dt);
    tangent.set(-Math.cos(angle), 0, Math.sin(angle)).applyQuaternion(actor);
    tangent.y = 0; tangent.normalize();
    basis(tangent, along, turn).multiply(palm);
    hand.quaternion.copy(parent.invert()).multiply(turn);
    for (const { bone, pose } of held) bone.quaternion.copy(pose);
    level(dt);
    // Turn around the pendulum axis. In the hand's frame the wire is
    // now slightly tilted. Let the wrist take the tilt, exactly undoing
    // that rotation on the load so it keeps its angle in the world.
    bucket.quaternion.multiply(turn.setFromAxisAngle(up, Math.atan2(tangent.z, -tangent.x)));
    turn.setFromUnitVectors(up, tangent.set(-1, 0, 0).applyQuaternion(bucket.quaternion));
    hand.quaternion.multiply(grip.quaternion).multiply(turn).multiply(palm);
    bucket.quaternion.premultiply(turn.invert());
    cuff();
    group.updateMatrixWorld(true);
    bucket.userData.strike = move(bucket, dt);
  };
}
